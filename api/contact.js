const RESEND_ENDPOINT = "https://api.resend.com/emails";
const TURNSTILE_VERIFY_ENDPOINT = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
import { isIP } from "node:net";

const SITE_URL = "https://ebele-schiedam-1j21.vercel.app";
const DESTINATION = "info@ebele-schiedam.nl";
const MAX_BODY_BYTES = 32 * 1024;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 5;
const RATE_LIMIT_MAX_KEYS = 1000;
const rateLimit = new Map();
const ALLOWED_FORM_TYPES = new Set(["contact", "vacancy-alert"]);
const FIELD_LIMITS = {
  naam: 120,
  email: 254,
  telefoon: 40,
  bedrijf: 160,
  postcode: 20,
  woonplaats: 120,
  aanvraag: 5000,
  productgroepen: 1000,
  merkvoorkeur: 80,
  levertijd: 80,
  levering: 120,
  taal: 20,
};
const DYNAMIC_FIELD_PATTERN = /^(aantal|product_detail)_([1-9][0-9]*)$/;

function getFieldLimit(field) {
  if (Object.prototype.hasOwnProperty.call(FIELD_LIMITS, field)) return FIELD_LIMITS[field];
  const dynamicField = DYNAMIC_FIELD_PATTERN.exec(field);
  if (!dynamicField) return null;
  return dynamicField[1] === "aantal" ? 80 : 240;
}

function isAllowedField(field) {
  return getFieldLimit(field) !== null;
}

const FIELD_LABELS = {
  naam: "Naam",
  email: "E-mailadres",
  telefoon: "Telefoonnummer",
  bedrijf: "Bedrijf",
  postcode: "Postcode",
  woonplaats: "Woonplaats",
  aanvraag: "Aanvraag / toelichting",
  productgroepen: "Productgroepen",
  merkvoorkeur: "Merkvoorkeur",
  levertijd: "Wanneer nodig",
  levering: "Ophalen of bezorgen",
  taal: "Taal van de website",
};

function getFieldLabel(field) {
  if (FIELD_LABELS[field]) return FIELD_LABELS[field];
  const dynamicField = DYNAMIC_FIELD_PATTERN.exec(field);
  if (!dynamicField) return field;
  return dynamicField[1] === "aantal"
    ? `Aantal product ${dynamicField[2]}`
    : `Product ${dynamicField[2]}`;
}

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function getFields(request) {
  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("application/json")) return request.json();
  return request.formData().then((form) => {
    const fields = Object.fromEntries(form.entries());
    const productGroups = form.getAll("productgroepen").map((value) => String(value).trim()).filter(Boolean);
    if (productGroups.length) fields.productgroepen = productGroups.join(", ");
    return fields;
  });
}

async function verifyTurnstile(token, request) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    console.error("Turnstile secret ontbreekt (TURNSTILE_SECRET_KEY)");
    return false;
  }
  if (!token) return false;

  const payload = new URLSearchParams({ secret, response: token });
  const ip = getClientIp(request);
  if (ip !== "unknown") payload.set("remoteip", ip);

  try {
    const verifyResponse = await fetch(TURNSTILE_VERIFY_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: payload,
    });
    if (!verifyResponse.ok) return false;
    const result = await verifyResponse.json();
    return result.success === true;
  } catch (error) {
    console.error("Turnstile verify error", error?.message || String(error));
    return false;
  }
}

function getClientIp(request) {
  const raw = request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for") || "";
  const candidate = raw.split(",")[0].trim();
  return isIP(candidate) ? candidate : "unknown";
}

function isRateLimited(request) {
  const now = Date.now();
  for (const [key, timestamps] of rateLimit) {
    const active = timestamps.filter((timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS);
    if (active.length) rateLimit.set(key, active);
    else rateLimit.delete(key);
  }
  const key = getClientIp(request);
  const recent = rateLimit.get(key) || [];
  if (!rateLimit.has(key) && rateLimit.size >= RATE_LIMIT_MAX_KEYS) {
    rateLimit.delete(rateLimit.keys().next().value);
  }
  if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
    rateLimit.set(key, recent);
    return true;
  }
  recent.push(now);
  rateLimit.set(key, recent);
  return false;
}

async function processRequest(request) {
  if (request.method !== "POST") {
    return new Response("Methode niet toegestaan", {
      status: 405,
      headers: { Allow: "POST" },
    });
  }

  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_BODY_BYTES) {
    return new Response("Aanvraag is te groot", { status: 413 });
  }

  if (!process.env.RESEND_API_KEY) {
    return new Response("E-mailservice is niet geconfigureerd", { status: 500 });
  }

  try {
    const body = await request.clone().arrayBuffer();
    if (body.byteLength > MAX_BODY_BYTES) {
      return new Response("Aanvraag is te groot", { status: 413 });
    }

    const fields = await getFields(request);
    // Engelse site (en/) stuurt taal=Engels mee: bedankpagina en meldingen in het Engels
    const isEn = String(fields.taal || "").trim().toLowerCase() === "engels";
    const t = (nl, en) => (isEn ? en : nl);
    const lang = isEn ? "en/" : "";
    // Honeypot: echte bezoekers zien of vullen dit veld niet in.
    // Bots krijgen stilzwijgend dezelfde bedankredirect en proberen niet opnieuw te mailen.
    if (String(fields.website || "").trim()) {
      return Response.redirect(`${SITE_URL}/${lang}bedankt.html`, 303);
    }

    const turnstileToken = String(fields["cf-turnstile-response"] || "").trim();
    const turnstileOk = await verifyTurnstile(turnstileToken, request);
    if (!turnstileOk) {
      return new Response(t("Verificatie mislukt. Vink de beveiligingscheck aan en probeer opnieuw.", "Verification failed. Please tick the security check and try again."), { status: 403 });
    }

    const email = String(fields.email || "").trim();
    const name = String(fields.naam || "").trim();
    const formType = String(fields.form_type || "contact").trim().toLowerCase();
    const isVacancyAlert = formType === "vacancy-alert";

    if (!ALLOWED_FORM_TYPES.has(formType)) {
      return new Response("Onbekend formuliertype", { status: 400 });
    }

    for (const [field, limit] of Object.entries(FIELD_LIMITS)) {
      if (String(fields[field] || "").length > limit) {
        return new Response(`Veld ${field} is te lang`, { status: 400 });
      }
    }
    for (const [field, value] of Object.entries(fields)) {
      const limit = getFieldLimit(field);
      if (limit !== null && String(value || "").length > limit) {
        return new Response(`Veld ${field} is te lang`, { status: 400 });
      }
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return new Response(t("Een geldig e-mailadres is verplicht", "A valid email address is required"), { status: 400 });
    }
    if (!isVacancyAlert && !name) {
      return new Response(t("Naam is verplicht", "Name is required"), { status: 400 });
    }

    const rawSubject = String(fields._subject || "");
    if (/[\r\n]/.test(rawSubject) || rawSubject.length > 160) {
      return new Response("Ongeldig onderwerp", { status: 400 });
    }
    const subject = rawSubject.trim() || "Nieuwe aanvraag via Ebele Schiedam";

    if (isRateLimited(request)) {
      return new Response(t("Te veel aanvragen. Probeer het later opnieuw.", "Too many requests. Please try again later."), {
        status: 429,
        headers: { "Retry-After": "600" },
      });
    }

    const rows = Object.entries(fields)
      .filter(([key, value]) => value && isAllowedField(key))
      .map(([key, value]) => `<tr><th align="left">${escapeHtml(getFieldLabel(key))}</th><td>${escapeHtml(value)}</td></tr>`)
      .join("");
    const message = {
      from: "Ebele website <website@ebele-schiedam.nl>",
      to: [DESTINATION],
      reply_to: email,
      subject,
      html: `<h2>${escapeHtml(subject)}</h2><table cellpadding="8" cellspacing="0" border="1">${rows}</table>`,
    };

    let mailResponse;
    try {
      mailResponse = await fetch(RESEND_ENDPOINT, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(message),
      });
    } catch (error) {
      console.error("Resend transport error", error?.message || String(error));
      return new Response("E-mail kon niet worden verzonden", { status: 502 });
    }

    if (!mailResponse.ok) {
      console.error("Resend error", await mailResponse.text());
      return new Response("E-mail kon niet worden verzonden", { status: 502 });
    }

    return Response.redirect(`${SITE_URL}/${lang}${isVacancyAlert ? "vacature-bedankt.html" : "bedankt.html"}`, 303);
  } catch (error) {
    console.error("Form error", error);
    return new Response("Ongeldige aanvraag", { status: 400 });
  }
}

async function readNodeBody(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buffer.length;
    chunks.push(buffer);
    if (size > MAX_BODY_BYTES) break;
  }
  return Buffer.concat(chunks);
}

export default async function handler(request, response) {
  if (!response || typeof response.setHeader !== "function") {
    return processRequest(request);
  }

  try {
    const body = request.method === "GET" || request.method === "HEAD" ? undefined : await readNodeBody(request);
    const headers = Object.fromEntries(Object.entries(request.headers || {}).map(([key, value]) => [key, Array.isArray(value) ? value.join(", ") : String(value)]));
    const protocol = headers["x-forwarded-proto"] || "https";
    const host = headers.host || "localhost";
    const webRequest = new Request(`${protocol}://${host}${request.url || "/"}`, {
      method: request.method,
      headers,
      body,
      duplex: body ? "half" : undefined,
    });
    const webResponse = await processRequest(webRequest);
    response.statusCode = webResponse.status;
    webResponse.headers.forEach((value, key) => response.setHeader(key, value));
    response.end(await webResponse.text());
  } catch (error) {
    console.error("Node adapter error", error);
    response.statusCode = 500;
    response.end("Interne serverfout");
  }
}