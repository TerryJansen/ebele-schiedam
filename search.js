/* Ebele Schiedam — productzoeker (demo)
   - Zet een brede zoekbalk in de header (na het logo), op elke pagina.
   - Vult elk element met [data-es-hero] met een grote zoekbalk (homepage-banner).
   - Onder het actieve zoekveld klapt een paneel open: links de categorieën,
     met de muis erover verschijnen rechts de types; typen zoekt in alle producten.
   Data: search-index.json (gemaakt met tools/build-search-index.py). */
(function () {
  if (window.__ebeleSearch) return;
  window.__ebeleSearch = true;

  var css = [
    /* zoekveld (header en banner) */
    ".es-field{position:relative;display:flex;align-items:center;height:46px;background:#f6f7fa;border:1.5px solid #d3d8e2;border-radius:8px;transition:border-color .18s ease,background-color .18s ease,box-shadow .18s ease;min-width:0}",
    ".es-field:hover{border-color:#b9c0cf}",
    ".es-field:focus-within{border-color:#0057da;background:#fff;box-shadow:0 0 0 3px rgba(0,87,218,.12)}",
    ".es-field>svg{position:absolute;left:14px;width:18px;height:18px;stroke:#04052f;pointer-events:none}",
    ".es-field input{flex:1;min-width:0;height:100%;border:none!important;outline:none!important;box-shadow:none!important;background:transparent!important;padding:0 8px 0 42px!important;margin:0;font:500 15px Montserrat,system-ui,sans-serif;color:#04052f;border-radius:0!important}",
    ".es-field input::placeholder{color:#7d829c}",
    ".es-field input::-webkit-search-cancel-button{display:none}",
    ".es-go{flex:none;height:calc(100% - 8px);margin-right:4px;padding:0 16px;border:none;border-radius:6px;background:#0057da;color:#fff;font:600 .85rem Montserrat,system-ui,sans-serif;cursor:pointer;transition:background-color .18s ease}",
    ".es-go:hover{background:#0047b3}",
    /* header-variant */
    ".nav .es-field{flex:1 1 auto;max-width:640px;margin:0 28px 0 32px}",
    /* banner-variant */
    ".es-hero{max-width:560px;margin:0 0 22px}",
    ".es-hero .es-field{height:58px;background:#fff;border-color:#fff;box-shadow:0 10px 30px rgba(0,0,0,.25)}",
    ".es-hero .es-field:focus-within{border-color:#00b2ef;box-shadow:0 0 0 4px rgba(0,178,239,.3),0 10px 30px rgba(0,0,0,.25)}",
    ".es-hero .es-field input{font-size:16px;padding-left:48px!important}",
    ".es-hero .es-field>svg{left:18px;width:20px;height:20px}",
    ".es-hero .es-go{padding:0 22px;font-size:.92rem}",
    ".es-hero small{display:block;margin-top:10px;color:#a8aed2;font-size:.82rem}",
    ".es-hero small button{background:none;border:none;padding:0;margin:0 0 0 2px;color:#fff;font:600 .82rem Montserrat,sans-serif;text-decoration:underline;text-underline-offset:3px;cursor:pointer}",
    "@media(max-width:820px){.es-hero{margin-left:auto;margin-right:auto}}",

    /* paneel onder het zoekveld */
    ".es-ov{position:fixed;inset:0;z-index:1000;pointer-events:none;visibility:hidden;font-family:Montserrat,system-ui,sans-serif}",
    ".es-ov.open{visibility:visible}",
    ".es-ov:not(.open){transition:visibility 0s linear .45s}",
    ".es-box{position:fixed;pointer-events:auto;background:#fff;border:1px solid #d5d9e3;border-radius:8px;box-shadow:0 2px 6px rgba(4,5,47,.08),0 18px 44px rgba(4,5,47,.2);overflow:hidden;display:flex;flex-direction:column;opacity:0;transform:translateY(-6px) scale(.99);transform-origin:top left;transition:opacity .2s ease,transform .2s cubic-bezier(.16,1,.3,1),height .2s cubic-bezier(.16,1,.3,1);will-change:opacity,transform}",
    ".es-ov:not(.open) .es-box{transition:opacity .42s cubic-bezier(.4,0,.2,1),transform .45s cubic-bezier(.4,0,.2,1);pointer-events:none}",
    ".es-ov.open .es-box{opacity:1;transform:none}",

    /* menu: categorieën + types */
    ".es-menu{display:grid;grid-template-columns:210px 1fr;min-height:0;flex:1}",
    ".es-cats{list-style:none;margin:0;padding:6px 0;border-right:1px solid #e3e6ee;background:#fafbfc;overflow-y:auto}",
    ".es-cat{display:flex;align-items:center;gap:10px;width:100%;padding:7px 14px;border:none;background:transparent;text-align:left;cursor:pointer;font:600 .86rem Montserrat,sans-serif;color:#04052f;position:relative;transition:background-color .18s ease,color .18s ease}",
    ".es-cat img{width:28px;height:28px;border-radius:5px;object-fit:cover;flex:none;border:1px solid #e3e6ee}",
    ".es-cat span{flex:1}",
    ".es-cat i{font-style:normal;color:#5a5f7d;font-weight:500;font-size:.75rem}",
    ".es-cat::before{content:'';position:absolute;left:0;top:6px;bottom:6px;width:3px;background:#0057da;border-radius:0 2px 2px 0;transform:scaleY(0);transition:transform .22s cubic-bezier(.2,.8,.2,1)}",
    ".es-cat:hover:not(.on){background:#f1f3f7}",
    ".es-cat.on{background:#eaf1fd;color:#0057da}",
    ".es-cat.on::before{transform:scaleY(1)}",
    ".es-types{padding:10px 12px 12px;overflow-y:auto}",
    ".es-th{display:flex;align-items:baseline;justify-content:space-between;margin:2px 4px 8px}",
    ".es-th b{font-size:.78rem;font-weight:700;color:#04052f}",
    ".es-th a{font-size:.75rem;font-weight:600;color:#0057da;text-decoration:none}",
    ".es-th a:hover{text-decoration:underline}",
    ".es-back{display:none}",
    ".es-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px}",
    ".es-pane{display:none}.es-pane.on{display:grid;animation:esFade .1s ease-out}",
    "@keyframes esFade{from{opacity:.35}to{opacity:1}}",

    /* productregel */
    ".es-r{display:flex;align-items:center;gap:10px;padding:6px 8px;border-radius:7px;text-decoration:none;color:#04052f;border:1px solid transparent;min-width:0;transition:background-color .18s ease,border-color .18s ease}",
    ".es-r img{width:36px;height:36px;border-radius:5px;background:#fff;object-fit:cover;flex:none;border:1px solid #e3e6ee;transition:transform .15s ease}",
    ".es-r:hover img{transform:scale(1.06)}",
    ".es-r .es-nm{flex:1;min-width:0;display:flex;flex-direction:column;line-height:1.25}",
    ".es-r .es-nm .es-dim{font:inherit;color:inherit;white-space:nowrap}",
    ".es-r b{font-size:.86rem;font-weight:600;overflow-wrap:break-word;hyphens:auto}",
    ".es-r small{font-size:.72rem;color:#5a5f7d;font-weight:500}",
    ".es-r.es-all b{color:#0057da}.es-r.es-all{background:#f3f7ff}",
    ".es-ex{display:flex;flex-wrap:wrap;align-items:center;gap:6px;padding:9px 14px;border-bottom:1px solid #e6e9f0;background:#f8f9fc;font-size:.78rem;color:#5a6075}",
    ".es-ex span{margin-right:4px;font-weight:600}",
    ".es-ex button{font:600 .78rem Montserrat,sans-serif;color:#04052f;background:#fff;border:1px solid #d3d8e2;border-radius:999px;padding:3px 10px;cursor:pointer;transition:border-color .15s,color .15s}",
    ".es-ex button:hover{border-color:#0057da;color:#0057da}",
    ".es-box.q .es-ex{display:none}",
    ".es-ser{display:flex;flex-wrap:wrap;gap:6px;margin:0 6px 8px}",
    ".es-ser button{font:700 .8rem Montserrat,sans-serif;color:#04052f;background:#f3f5f9;border:1px solid #d3d8e2;border-radius:999px;padding:4px 11px;cursor:pointer}",
    ".es-ser button small{font-weight:600;color:#6b7287;margin-left:2px}",
    ".es-ser button:hover{border-color:#0057da;color:#0057da}",
    ".es-r em{font-style:normal;align-self:flex-start;margin-top:3px;display:inline-flex;align-items:center;gap:5px;font-size:.68rem;font-weight:600;color:#0a7a3d;background:#e7f6ec;padding:1px 7px;border-radius:4px;white-space:nowrap}",
    ".es-r em::before{content:\"\";width:7px;height:7px;border-radius:50%;background:#16a34a;flex:none}",
    ".es-r:hover,.es-r.act,.es-r:focus-visible{background:#f2f6fd;border-color:#0057da;outline:none}",
    ".es-cat:focus-visible{outline:2px solid #0057da;outline-offset:-2px}",
    ".es-r:hover em,.es-r.act em{background:#d5f0de}",
    ".es-r mark{background:none;color:#0057da;padding:0}",

    /* zoekresultaten */
    ".es-res{display:none;padding:6px;overflow-y:auto}",
    ".es-box.q .es-menu{display:none}.es-box.q .es-res{display:block}",
    ".es-res .es-r{padding:7px 10px}",
    ".es-hint{padding:6px 10px 4px;font-size:.75rem;font-weight:600;color:#5a5f7d}",
    ".es-msg{padding:16px 12px;color:#3d4263;font-size:.86rem;line-height:1.6}",
    ".es-msg a{color:#0057da;font-weight:600}",

    /* animaties */
    "@keyframes esIn{from{opacity:0;transform:translateY(3px)}to{opacity:1;transform:none}}",
    "@keyframes esSide{from{opacity:0;transform:translateX(14px)}to{opacity:1;transform:none}}",
    ".es-anim .es-r{animation:esIn .14s ease-out both;animation-delay:calc(min(var(--i,0),10) * 5ms)}",
    ".es-anim .es-th{animation:esIn .12s ease both}",
    ".es-box.q .es-res,.es-box:not(.q) .es-menu{animation:esIn .12s ease both}",
    "@media(prefers-reduced-motion:reduce){.es-ov *,.es-ov,.es-field{animation:none!important;transition:none!important}}",

    /* telefoon */
    "@media(max-width:600px){",
    ".es-menu{grid-template-columns:1fr}",
    ".es-cats{border-right:none;background:#fff}",
    ".es-cat{padding:10px 14px}",
    ".es-types{display:none}",
    ".es-menu.sub .es-cats{display:none}.es-menu.sub .es-types{display:block;animation:esSide .26s cubic-bezier(.2,.8,.2,1) both}",
    ".es-menu:not(.sub) .es-cats{animation:esIn .22s ease both}",
    ".es-back{display:inline-flex;align-items:center;gap:4px;border:none;background:none;font:600 .8rem Montserrat,sans-serif;color:#0057da;padding:2px 0 8px 4px;cursor:pointer}",
    ".es-grid{grid-template-columns:1fr}",
    ".es-go{display:none}",
    ".es-field input{font-size:16px;padding-left:38px!important}",
    ".es-field>svg{left:12px;width:16px;height:16px}",
    ".es-hero{display:none}", /* op de telefoon staat de zoekbalk al direct in de header */
    ".es-hero .es-field{height:48px}",
    ".es-hero .es-field>svg{left:14px;width:18px;height:18px}",
    ".es-hero .es-field input{padding-left:42px!important}",
    ".es-hero small{font-size:.78rem}",
    ".es-cat{padding:8px 12px;font-size:.84rem}",
    ".es-cat img{width:24px;height:24px}",
    ".es-r{padding:5px 6px;gap:8px}",
    ".es-r img{width:30px;height:30px}",
    ".es-r b{font-size:.84rem}",
    "}"
  ].join("");

  var st = document.createElement("style");
  st.textContent = css;
  document.head.appendChild(st);

  var I_SEARCH = '<svg viewBox="0 0 24 24" fill="none" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';

  var me = document.currentScript && document.currentScript.src;
  var base = me ? me.replace(/search\.js(\?.*)?$/, "") : "/";
  /* taal: Engelse pagina's (en/) hebben <html lang="en"> */
  var EN = (document.documentElement.lang || "").slice(0, 2) === "en";
  function T(nl, en) { return EN ? en : nl; }
  /* link naar een pagina: in het Engels naar en/..., behalve pagina's die alleen in het Nederlands bestaan */
  function pageUrl(u) { return base + (EN && !/^(aandrijftechniek\/|https?:)/.test(u) ? "en/" : "") + u; }

  /* ---------- zoekvelden ---------- */
  function makeField(placeholder, goLabel) {
    var f = document.createElement("div");
    f.className = "es-field";
    f.setAttribute("role", "search");
    f.innerHTML = I_SEARCH +
      '<input type="search" maxlength="60" placeholder="' + placeholder + '" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" aria-label="' + T("Product of artikelnummer", "Product or part number") + '" aria-controls="es-panel">' +
      (goLabel ? '<button type="button" class="es-go">' + goLabel + '</button>' : '');
    return f;
  }

  var fields = [];
  var navIn = document.querySelector(".nav-in");
  if (navIn) {
    var hf = makeField(T("Zoek op product of artikelnummer, bijv. kogellager of 6202", "Search by product or part number, e.g. ball bearing or 6202"), T("Zoeken", "Search"));
    var logo = navIn.querySelector(".logo");
    if (logo && logo.nextSibling) navIn.insertBefore(hf, logo.nextSibling); else navIn.appendChild(hf);
    fields.push(hf);
  }
  document.querySelectorAll("[data-es-hero]").forEach(function (slot) {
    slot.classList.add("es-hero");
    var f = makeField(T("Zoek een product, bijv. O-ring of V-snaar", "Search for a product, e.g. O-ring or V-belt"), T("Zoeken", "Search"));
    slot.appendChild(f);
    var tip = document.createElement("small");
    tip.innerHTML = T("Veel gezocht: ", "Popular: ") + (EN ? ["Ball bearings", "O-rings", "V-belts"] : ["Kogellagers", "O-ringen", "V-snaren"]).map(function (t) {
      return '<button type="button">' + t + "</button>";
    }).join(", ");
    slot.appendChild(tip);
    tip.querySelectorAll("button").forEach(function (b) {
      b.addEventListener("click", function () {
        var inp = f.querySelector("input");
        inp.value = b.textContent;
        inp.focus();
        open(f);
        run();
      });
    });
    fields.push(f);
  });
  if (!fields.length) return;

  // Korte tekst in het zoekveld op smalle schermen
  var narrow = window.matchMedia("(max-width:600px)");
  function setPlaceholders() {
    fields.forEach(function (f) {
      var inp = f.querySelector("input");
      if (!inp.dataset.long) inp.dataset.long = inp.placeholder;
      inp.placeholder = narrow.matches ? T("Product of artikelnummer", "Product or part number") : inp.dataset.long;
    });
  }
  setPlaceholders();
  if (narrow.addEventListener) narrow.addEventListener("change", setPlaceholders);

  /* ---------- paneel ---------- */
  var ov = document.createElement("div");
  ov.className = "es-ov";
  ov.innerHTML =
    '<div class="es-box" id="es-panel" role="dialog" aria-label="' + T("Producten", "Products") + '">' +
      '<div class="es-ex"><span>' + T("Zoek ook op artikelnummer, letters of cijfers:", "Also search by part number, letters or digits:") + '</span>' +
        ["6202", "222", "NJ", "UCF", "SPZ", "SPA", "W30-55-10"].map(function (x) { return '<button type="button">' + x + '</button>'; }).join("") + '</div>' +
      '<div class="es-menu"><ul class="es-cats"></ul><div class="es-types"></div></div>' +
      '<div class="es-res" role="listbox"></div>' +
    '</div>';
  document.body.appendChild(ov);

  var box = ov.querySelector(".es-box");
  var menu = ov.querySelector(".es-menu");
  var catsEl = ov.querySelector(".es-cats");
  var typesEl = ov.querySelector(".es-types");
  ov.querySelectorAll(".es-ex button").forEach(function (b) {
    b.addEventListener("mousedown", function (e) { e.preventDefault(); });
    b.addEventListener("click", function () {
      if (!input) return;
      input.value = b.textContent;
      input.focus();
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
  });
  var res = ov.querySelector(".es-res");
  res.addEventListener("mousedown", function (e) { if (e.target.closest && e.target.closest(".es-ser button")) e.preventDefault(); });
  res.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".es-ser button");
    if (!b || !input) return;
    input.value = b.firstChild.textContent.trim();
    input.focus();
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });

  var data = null, loading = null, active = -1, curCat = -1;
  var curField = null, input = null, lastKey = null;

  function norm(s) {
    return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
  }
  function stem(w) { return w.length > 4 ? w.replace(/(tjes|jes|en|s)$/, "") : w; }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function isMobile() { return window.matchMedia("(max-width:600px)").matches; }
  function isOpen() { return ov.classList.contains("open"); }


  // Alle artikelen uit de voorraadlijst (artikelen.json): pas laden als de zoeker opent
  function loadBig(d) {
    if (d._big) return; d._big = 1;
    Promise.all([
      fetch(base + "artikelen.json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }),
      fetch(base + "impa-lagers.json").then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; })
    ]).then(function (both) {
      var J = both[0];
      var L = EN ? 1 : 0, have = {}, arts = d.arts || (d.arts = []);
      arts.forEach(function (p) { var m = /#(?:lager|art)=([^&]+)/.exec(p.u || ""); if (m) have[m[1]] = 1; });
      var f = function (x) { return EN ? String(x) : String(x).replace(".", ","); };
      J.R.forEach(function (r) {
        if (have[r[0]]) return;
        var t = J.T[r[3]];
        var vs = J.G[t[2]] && J.G[t[2]][0] === "V-snaren";
        var p = { n: r[1], m: J.M[r[2]], t: t[L], u: (vs ? "v-snaren-zoeken.html#art=" : "lagers-zoeken.html#lager=") + r[0], i: "img/zoek/" + t[3] + ".webp", art: 1 };
        if (r[4] && r[5] && r[6]) p.s = f(r[4]) + "x" + f(r[5]) + "x" + f(r[6]);
        p._c = norm(p.n).replace(/ /g, ""); p._h = norm(p.n + " " + p.m + " " + p.t);
        arts.push(p);
      });
      // IMPA-nummers van lagers: [code, type, soort, [artikel-id's]]
      var byId = {};
      arts.forEach(function (p) { var m = /#lager=([^&]+)/.exec(p.u || ""); if (m) byId[m[1]] = p; });
      d.impa = both[1].map(function (a) {
        var t = J.T[a[2]], ps = a[3].map(function (id) { return byId[id]; }).filter(Boolean);
        ps.forEach(function (p) { p.im = a[0]; });
        // geen artikel met dit nummer: toon het type met een link naar het offerteformulier
        if (!ps.length) ps = [{ n: a[1], m: T("Op aanvraag", "On request"), t: t[L], im: a[0], art: 1, i: "img/zoek/" + t[3] + ".webp", u: "offerte.html?product=" + encodeURIComponent(a[1] + " (IMPA " + a[0] + ")") }];
        return { c: a[0], ps: ps };
      });
      lastKey = null;
      if (input && input.value.trim()) run();
    }).catch(function () { d._big = 0; });
  }
  function load() {
    if (data) return Promise.resolve(data);
    if (loading) return loading;
    loading = fetch(base + (EN ? "search-index.en.json" : "search-index.json")).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (d) {
      d.items.forEach(function (p) { p._n = norm(p.n); p._k = norm(p.k + " " + p.c); });
      (d.arts || []).forEach(function (p) { p.art = 1; p._c = norm(p.n).replace(/ /g, ""); p._h = norm(p.n + " " + p.m + " " + p.t); if (p.impa) p._h += " impa " + p.impa + " " + p._c + " " + norm(p.d); });
      data = d;
      buildCats();
      loadBig(d);
      return d;
    }).catch(function (e) {
      loading = null; // bij de volgende keer openen opnieuw proberen
      catsEl.innerHTML = "";
      typesEl.innerHTML = (EN ? '<div class="es-msg">The product finder is not available right now. ' +
        'Feel free to call us on <a href="tel:+31104264354">+31 10 426 43 54</a> or <a href="' + pageUrl("offerte.html") + '">request a quote</a>.</div>'
        : '<div class="es-msg">De productzoeker is op dit moment niet beschikbaar. ' +
        'Bel ons gerust op <a href="tel:+31104264354">010 426 43 54</a> of <a href="' + base + 'offerte.html">vraag een offerte aan</a>.</div>');
      res.innerHTML = typesEl.innerHTML;
      throw e;
    });
    return loading;
  }

  // Laat het paneel vloeiend meegroeien/krimpen als de inhoud verandert
  var hTimer = null;
  function smoothHeight(change) {
    if (!isOpen() || window.matchMedia("(prefers-reduced-motion:reduce)").matches) { change(); return; }
    var from = box.offsetHeight;
    box.style.height = from + "px";
    change();
    box.style.height = "auto";
    var to = box.offsetHeight;
    box.style.height = from + "px";
    void box.offsetHeight;
    box.style.height = to + "px";
    clearTimeout(hTimer);
    hTimer = setTimeout(function () { box.style.height = ""; }, 200);
  }

  function replay(el) {
    el.classList.remove("es-anim");
    void el.offsetWidth;
    el.classList.add("es-anim");
  }

  // Lineaire lagers (geleiderails, -wagens, lineaire kogellagers): geen eigen foto, toon "geen afbeelding"
  function imgSrc(p) {
    if (/lineaire-lagers\.webp$/.test(p.i || "") && p.art) {
      var t = EN ? "No image" : "Geen afbeelding";
      return "data:image/svg+xml;charset=utf-8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" rx="8" fill="#eef0f5"/><g fill="none" stroke="#a3a8c0" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="22" y="22" width="36" height="28" rx="3"/><circle cx="32" cy="31" r="3"/><path d="m24 47 10-9 7 6 6-5 9 8"/></g><text x="40" y="66" text-anchor="middle" font-family="Montserrat,Arial,sans-serif" font-size="8" font-weight="600" fill="#7d829c">' + t + '</text></svg>');
    }
    return base + p.i;
  }

  function row(p, terms, showCat, idx) {
    var name = esc(p.n);
    (terms || []).forEach(function (t) {
      if (t.length < 2) return;
      name = name.replace(new RegExp("(" + t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi"), "<mark>$1</mark>");
    });
    return '<a class="es-r" style="--i:' + (idx || 0) + '" href="' + esc(pageUrl(p.u)) + '">' +
      '<img src="' + esc(imgSrc(p)) + '" alt="" decoding="async">' +
      '<span class="es-nm"><b>' + name + (p.art && p.s ? ' <span class="es-dim">' + esc(String(p.s).replace(/\s*\u00d7\s*/g, "x").replace(/\s*mm$/, "")) + '</span>' : '') + '</b>' + (p.art ? '<small>' + esc(p.impa ? "IMPA " + p.impa + " · " + p.t : (p.im ? "IMPA " + p.im + " · " : "") + p.t + " · " + p.m) + '</small>' : (showCat ? '<small>' + esc(p.c) + '</small>' : '')) +
      (p.art || p.ns ? '' : '<em>' + T("Op voorraad", "In stock") + '</em>') + '</span>' +
      '</a>';
  }

  function buildCats() {
    catsEl.innerHTML = data.cats.map(function (c, i) {
      var n = data.items.filter(function (p) { return p.c === c.n; }).length;
      return '<li><button type="button" class="es-cat" data-i="' + i + '">' +
        '<img src="' + esc(base + c.i) + '" alt=""><span>' + esc(c.n) + '</span></button></li>';
    }).join("");

    // Alle categorieën één keer opbouwen; wisselen = alleen tonen/verbergen
    typesEl.innerHTML =
      '<button type="button" class="es-back">' + T("‹ Alle categorieën", "‹ All categories") + '</button>' +
      '<div class="es-th"><b></b><a href="#">' + T("Bekijk alles ›", "View all ›") + '</a></div>' +
      data.cats.map(function (c, i) {
        var items = data.items.filter(function (p) { return p.c === c.n; });
        return '<div class="es-grid es-pane" data-i="' + i + '">' +
          items.map(function (p, j) { return row(p, null, false, j); }).join("") + '</div>';
      }).join("");
    typesEl.querySelector(".es-back").onclick = function () { smoothHeight(function () { menu.classList.remove("sub"); }); };

    catBtns = Array.prototype.slice.call(catsEl.querySelectorAll(".es-cat"));
    panes = Array.prototype.slice.call(typesEl.querySelectorAll(".es-pane"));
    thTitle = typesEl.querySelector(".es-th b");
    thLink = typesEl.querySelector(".es-th a");

    catBtns.forEach(function (b, i) {
      // Desktop: direct wisselen zodra de muis een categorie raakt. Telefoon: tikken.
      b.addEventListener("mouseenter", function () { if (!isMobile()) showCat(i); });
      b.addEventListener("focus", function () { if (!isMobile()) showCat(i); });
      b.addEventListener("click", function () {
        showCat(i);
        if (isMobile()) smoothHeight(function () { menu.classList.add("sub"); });
        else window.location.href = pageUrl(data.cats[i].u);
      });
    });
    showCat(0);
  }

  var catBtns = [], panes = [], thTitle = null, thLink = null, fixedH = 0;

  function showCat(i) {
    if (i === curCat) return;
    var prev = curCat;
    curCat = i;
    if (prev > -1) { catBtns[prev].classList.remove("on"); panes[prev].classList.remove("on"); }
    catBtns[i].classList.add("on");
    panes[i].classList.add("on");
    thTitle.textContent = data.cats[i].n;
    thLink.href = pageUrl(data.cats[i].u);
    typesEl.scrollTop = 0;
  }

  // Desktop: vaste hoogte (hoogste categorie), zodat het paneel niet verspringt bij wisselen
  function fixMenuHeight() {
    if (isMobile() || !panes.length) { typesEl.style.minHeight = ""; return; }
    if (!fixedH) {
      var cur = curCat;
      panes.forEach(function (p) { p.classList.add("on"); p.style.animation = "none"; });
      var max = 0;
      panes.forEach(function (p) {
        panes.forEach(function (q) { q.style.display = q === p ? "grid" : "none"; });
        max = Math.max(max, typesEl.scrollHeight);
      });
      panes.forEach(function (p, j) { p.style.display = ""; p.style.animation = ""; p.classList.toggle("on", j === cur); });
      fixedH = max;
    }
    typesEl.style.minHeight = fixedH + "px";
  }

  function score(p, terms, phrase) {
    var total = 0;
    if (phrase && p._n.indexOf(phrase) > -1) total += 15;
    if (phrase && (" " + p._n).indexOf(" " + phrase) > -1) total += 6;
    for (var i = 0; i < terms.length; i++) {
      var t = terms[i], s = 0;
      if (p._n.indexOf(t) > -1) s += 10;
      if ((" " + p._n).indexOf(" " + t) > -1) s += 4;
      if (p._k.indexOf(t) > -1) s += 5;
      if (!s) return 0;
      total += s;
    }
    return total;
  }

  // Zoeken op artikel-/serienummer, met cijfers en/of letters (bijv. 6202, SPZ, UCFL, W30-55-10, skf 22210)
  function artHits(arts, q, terms) {
    var qc = norm(q).replace(/ /g, "");
    if (qc.length < 2) return { list: [], total: 0 };
    var digit = /\d/.test(qc);
    var all = arts.map(function (p) {
      var s = 0;
      if (p._c === qc) s = 100;
      else if (p._c.indexOf(qc) === 0) s = 60;
      else if ((digit || qc.length >= 3) && p._c.indexOf(qc) > -1) s = 30;
      else if (terms.length > 1 && terms.some(function (t) { return /\d/.test(t) || p._c.indexOf(t) === 0; }) &&
        terms.every(function (t) { return p._h.indexOf(t) > -1 || p._c.indexOf(t) > -1; })) s = 20;
      return { p: p, s: s };
    }).filter(function (h) { return h.s > 0; })
      .sort(function (a, b) { return b.s - a.s || a.p.n.localeCompare(b.p.n, undefined, { numeric: true }); });
    // vervolgreeksen (bij "sp": SPA, SPB, SPC, SPZ) en afwisselend tonen, zodat je alle soorten ziet
    var ser = {}, order = [];
    all.forEach(function (h) {
      if (h.s !== 60 && h.s !== 100) return;
      var k = h.p._c.slice(0, qc.length + 1);
      if (!/[a-z]$/.test(k) && !/\d$/.test(k)) return;
      if (!ser[k]) { ser[k] = []; order.push(k); }
      ser[k].push(h);
    });
    var list = all.slice(0, 6);
    if (order.length > 1) {
      list = []; var round = 0, added = true;
      while (list.length < 6 && added) {
        added = false;
        order.forEach(function (k) { if (list.length < 6 && ser[k][round]) { list.push(ser[k][round]); added = true; } });
        round++;
      }
      all.forEach(function (h) { if (list.length < 6 && list.indexOf(h) < 0) list.push(h); });
      list.sort(function (a, b) { return a.p.n.localeCompare(b.p.n, undefined, { numeric: true }); });
    }
    var series = order.length > 1 && all.length > 6 ? order.map(function (k) { return { k: k.toUpperCase(), n: ser[k].length }; }) : [];
    return { list: list, total: all.length, all: all, series: series.slice(0, 8) };
  }
  // Lagers op IMPA-nummer: 770306, "impa 770306" of het begin ervan (vanaf 4 cijfers)
  function impaHits(d, q) {
    var m = /^(?:impa)?(77\d{2,4})$/.exec(norm(q).replace(/ /g, ""));
    if (!m || !d.impa) return null;
    var hits = d.impa.filter(function (x) { return x.c.indexOf(m[1]) === 0; }), all = [];
    if (!hits.length) return null;
    if (m[1].length === 6) all = hits[0].ps;
    else hits.slice(0, 6).forEach(function (x) { all.push(x.ps[0]); });
    all = all.map(function (p) { return { p: p, s: 100 }; });
    return { list: all.slice(0, 6), total: all.length, all: all, series: [] };
  }

  // Loctite: zoeken op IMPA-code, typenummer (243) of "loctite ..."; weak = alleen gevonden op omschrijving
  function loctiteHits(arts, q, terms) {
    var qc = norm(q).replace(/ /g, ""), words = norm(q).split(" "), strong = [], weak = [];
    if (qc.length < 2) return { strong: strong, weak: weak };
    arts.forEach(function (p) {
      var every = terms.every(function (t) { return p._h.indexOf(t) > -1; }), s = 0;
      if (p.impa === qc || "impa" + p.impa === qc || p.lt === qc) s = 100;
      else if (qc.length >= 4 && (p._c.indexOf(qc) === 0 || p.impa.indexOf(qc) === 0 || ("impa" + p.impa).indexOf(qc) === 0)) s = 60;
      else if (words.length > 1 && every && (words[0] === p.lt || words.indexOf("loctite") > -1 || words.indexOf("impa") > -1)) s = 40;
      if (s) strong.push({ p: p, s: s });
      else if (qc.length >= 5 && every && !/^[\d ]+$/.test(norm(q))) weak.push({ p: p, s: 20 });
    });
    strong.sort(function (a, b) { return b.s - a.s; });
    return { strong: strong, weak: weak };
  }

  // Rij "Bekijk alle ..." als er meer artikelen zijn dan we tonen
  function allRow(q, r, idx) {
    var pages = {};
    r.all.forEach(function (h) { var k = h.p.u.split("#")[0]; pages[k] = (pages[k] || 0) + 1; });
    // naar de zoekpagina waar de meeste treffers op staan (V-snaren -> V-snarenzoeker, lagers -> lagerzoeker)
    var page = Object.keys(pages).sort(function (a, b) { return pages[b] - pages[a]; })[0] || "lagers-zoeken.html";
    var types = {};
    r.all.forEach(function (h) { types[h.p.t] = (types[h.p.t] || 0) + 1; });
    var tl = Object.keys(types).sort(function (a, b) { return types[b] - types[a]; }).slice(0, 3)
      .map(function (t) { return t + " (" + types[t] + ")"; }).join(" · ");
    return '<a class="es-r es-all" style="--i:' + idx + '" href="' + esc(pageUrl(page + "?q=" + encodeURIComponent(q.trim()))) + '">' +
      '<img src="' + esc(imgSrc(r.all[0].p)) + '" alt="" decoding="async">' +
      '<span class="es-nm"><b>' + T("Bekijk alle " + r.total + " artikelen met \u201c", "View all " + r.total + " items with \u201c") + esc(q.trim().toUpperCase()) + '\u201d \u203a</b>' +
      '<small>' + esc(tl) + '</small></span></a>';
  }

  function run() {
    if (!input) return;
    var q = input.value.trim();
    if (!norm(q)) q = ""; // alleen leestekens/emoji: behandel als leeg
    if (!!q !== box.classList.contains("q")) {
      smoothHeight(function () { box.classList.toggle("q", !!q); });
      lastKey = null;
    }
    if (!q) { active = -1; return; }
    load().then(function (d) {
      if (input.value.trim() !== q) return;
      var phrase = stem(norm(q));
      var terms = norm(q).split(" ").filter(function (w) { return w.length > 1; }).map(stem);
      if (!terms.length) terms = [phrase];
      var hits = d.items.map(function (p) { return { p: p, s: score(p, terms, phrase) }; })
        .filter(function (h) { return h.s > 0; })
        .sort(function (a, b) { return b.s - a.s; })
        .slice(0, 8);
      var ar = artHits((d.arts || []).filter(function (p) { return !p.impa; }), q, terms), arts = ar.list;
      var more = ar.total > arts.length;
      var ih = impaHits(d, q);
      if (ih && (ih.all[0].p.im === q.replace(/\D/g, "") || !ar.total)) { ar = ih; arts = ar.list; more = ar.total > arts.length; }
      var lh = loctiteHits((d.arts || []).filter(function (p) { return p.impa; }), q, terms);
      var lo = lh.strong.length || hits.length ? lh.strong : lh.weak;
      if (lo.length && !ar.total) {
        ar = { list: lo.slice(0, 6), total: lo.length, all: lo, series: [] };
        arts = ar.list;
        more = ar.total > arts.length;
      } else if (lo.length) {
        // zowel lagers als Loctite: lagers die met het nummer beginnen eerst, anders Loctite eerst
        var two = lo.slice(0, 2), rest = arts.slice(0, 6 - two.length);
        more = ar.total > rest.length;
        arts = arts[0].s >= 60 ? rest.concat(two) : two.concat(rest);
      }
      if (arts.length) hits = hits.slice(0, /\d/.test(q) ? 3 : 4);
      var all = arts.concat(hits);
      var key = q.length > 1 ? (fuzzy ? "~" : "") + ar.total + "|" + all.map(function (h) { return h.p.u; }).join("|") : "";
      var same = key && key === lastKey;
      lastKey = key || null;
      if (same) {
        // zelfde producten: alleen markering bijwerken, geen nieuwe animatie
        res.querySelectorAll(".es-r").forEach(function (el, j) {
          var tmp = document.createElement("div");
          if (el.classList.contains("es-all")) { var t2 = document.createElement("div"); t2.innerHTML = allRow(q, ar, j); el.innerHTML = t2.firstChild.innerHTML; el.href = t2.firstChild.href; return; }
          var h = all[j > arts.length && more ? j - 1 : j];
          if (!h) return;
          tmp.innerHTML = row(h.p, terms, true, j);
          el.querySelector("b").innerHTML = tmp.querySelector("b").innerHTML;
        });
        return;
      }
      var fuzzy = false;
      if (!hits.length && !arts.length) {
        hits = fuzzyHits(d.items, terms);
        fuzzy = hits.length > 0;
      }
      if (!hits.length && !arts.length) {
        active = -1;
        smoothHeight(function () {
        res.innerHTML = EN ? '<div class="es-msg">No product found for <b>' + esc(q) + '</b>. ' +
          'We have much more in stock: call <a href="tel:+31104264354">+31 10 426 43 54</a> or ' +
          '<a href="' + pageUrl("offerte.html" + (/\d/.test(q) ? "?product=" + encodeURIComponent(q) : "")) + '">request a quote</a>.</div>'
          : '<div class="es-msg">Geen product gevonden voor <b>' + esc(q) + '</b>. ' +
          'Wij hebben veel meer op voorraad: bel <a href="tel:+31104264354">010 426 43 54</a> of ' +
          '<a href="' + base + 'offerte.html' + (/\d/.test(q) ? '?product=' + encodeURIComponent(q) : '') + '">vraag een offerte aan</a>.</div>';
        });
        return;
      }
      smoothHeight(function () {
        res.innerHTML = (arts.length ? '<div class="es-hint">' + T("Artikelnummers", "Part numbers") + '</div>' +
          (ar.series.length ? '<div class="es-ser">' + ar.series.map(function (x) { return '<button type="button">' + esc(x.k) + ' <small>' + x.n + '</small></button>'; }).join("") + '</div>' : "") +
          arts.map(function (h, j) { return row(h.p, terms, true, j); }).join("") +
          (more ? allRow(q, ar, arts.length) : "") +
          (hits.length ? '<div class="es-hint">' + T("Productgroepen", "Product groups") + '</div>' : "") : "") +
          (fuzzy ? '<div class="es-hint">' + T("Bedoelde u:", "Did you mean:") + '</div>' : "") +
          hits.map(function (h, j) { return row(h.p, fuzzy ? null : terms, true, j + arts.length + (more ? 1 : 0)); }).join("");
      });
      replay(res);
      setActive(0);
    });
  }

  // Tolerant voor typfouten: vergelijk elk zoekwoord met de woorden in naam en zoekwoorden
  function editDist(a, b) {
    // Levenshtein met verwisselde letters (kogellgaer ~ kogellager)
    if (Math.abs(a.length - b.length) > 2) return 9;
    var pp = null, prev = [], cur, i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (pp && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) cur[j] = Math.min(cur[j], pp[j - 2] + 1);
      }
      pp = prev; prev = cur;
    }
    return prev[b.length];
  }
  function fuzzyHits(items, terms) {
    var words = terms.filter(function (t) { return t.length >= 4; });
    if (!words.length) return [];
    return items.map(function (p) {
      var pool = (p._n + " " + p._k).split(" ").map(stem);
      var total = 0;
      for (var i = 0; i < words.length; i++) {
        var t = words[i], best = 9;
        pool.forEach(function (w) {
          best = Math.min(best, editDist(t, w), w.length > t.length ? editDist(t, w.slice(0, t.length)) + 0.5 : 9);
        });
        var allow = t.length >= 7 ? 2 : 1;
        if (best > allow) return { p: p, s: 0 };
        total += 3 - best;
      }
      return { p: p, s: total + (p._n.indexOf(words[0].slice(0, 3)) === 0 ? 1 : 0) };
    }).filter(function (h) { return h.s > 0; })
      .sort(function (a, b) { return b.s - a.s; })
      .slice(0, 6);
  }

  function setActive(n) {
    var items = res.querySelectorAll(".es-r");
    if (!items.length) return;
    active = (n + items.length) % items.length;
    items.forEach(function (el, i) { el.classList.toggle("act", i === active); });
    items[active].scrollIntoView({ block: "nearest" });
  }

  // Naar een product gaan; werkt ook als je al op die pagina staat (#lager-...)
  function go(href) {
    var url = new URL(href, location.href);
    if (url.pathname === location.pathname && url.hash) {
      close();
      if (input) input.blur();
      if (location.hash === url.hash) openFromHash(); else location.hash = url.hash;
      return;
    }
    location.href = url.href;
  }
  box.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a.es-r");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    go(a.href);
  });

  /* paneel netjes onder het actieve zoekveld plaatsen */
  function place() {
    if (!curField) return;
    var r = curField.getBoundingClientRect();
    var vw = document.documentElement.clientWidth, vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    var w = Math.min(800, vw - 16);
    var left = Math.max(8, Math.min(r.left, vw - w - 8));
    var top = r.bottom + 8;
    box.style.width = w + "px";
    box.style.left = left + "px";
    box.style.top = top + "px";
    box.style.maxHeight = Math.max(240, vh - top - 12) + "px";
  }

  function open(field) {
    if (curField !== field) {
      if (curField) curField.classList.remove("es-active");
      curField = field;
      input = field.querySelector("input");
    }
    field.classList.add("es-active");
    wasInside = false;
    clearTimeout(leaveTimer);
    menu.classList.remove("sub");
    place();
    if (!isOpen()) {
      ov.classList.add("open");
      load().then(fixMenuHeight, function () {});
    }
    run();
  }
  function close() {
    clearTimeout(leaveTimer);
    ov.classList.remove("open");
  }

  // Toetsenbord binnen het paneel: pijltjes door categorieën en producten
  box.addEventListener("keydown", function (e) {
    var t = e.target;
    if (e.key === "Escape") { e.preventDefault(); close(); if (input) input.focus(); return; }
    var ci = catBtns.indexOf(t);
    if (ci > -1) {
      if (e.key === "ArrowDown") { e.preventDefault(); catBtns[(ci + 1) % catBtns.length].focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (ci === 0) input.focus(); else catBtns[ci - 1].focus(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); var first = panes[ci].querySelector(".es-r"); if (first) first.focus(); }
      return;
    }
    if (t.classList && t.classList.contains("es-r") && t.closest(".es-pane")) {
      var list = Array.prototype.slice.call(t.closest(".es-pane").querySelectorAll(".es-r"));
      var k = list.indexOf(t);
      if (e.key === "ArrowDown") { e.preventDefault(); (list[k + 2] || list[k + 1] || t).focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); (list[k - 2] || t).focus(); }
      else if (e.key === "ArrowRight") { e.preventDefault(); (list[k + 1] || t).focus(); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); if (k % 2 === 1) list[k - 1].focus(); else catBtns[curCat].focus(); }
    }
  });
  box.addEventListener("focusin", function () { clearTimeout(leaveTimer); });
  box.addEventListener("focusout", function (e) {
    var to = e.relatedTarget;
    if (to && !box.contains(to) && !(curField && curField.contains(to))) close();
  });

  /* sluiten: Escape, klik ernaast, of (desktop) de muis verlaat het paneel */
  var leaveTimer = null, wasInside = false;
  var finePointer = window.matchMedia("(hover:hover) and (pointer:fine)");
  box.addEventListener("mouseenter", function () { wasInside = true; clearTimeout(leaveTimer); });
  box.addEventListener("mouseleave", function (e) {
    if (!finePointer.matches || !wasInside) return;
    if (curField && e.relatedTarget && curField.contains(e.relatedTarget)) return;
    clearTimeout(leaveTimer);
    leaveTimer = setTimeout(function () { if (isOpen()) { close(); if (input && !input.value.trim()) input.blur(); } }, 700);
  });
  /* lege (witte) plek in het paneel: muis erheen (desktop) of erop tikken sluit het paneel */
  var EMPTY_SKIP = "a,button,input,.es-th,.es-cat,.es-r,.es-msg,.es-back";
  function onEmpty(t) { return t && t.closest && !t.closest(EMPTY_SKIP); }
  var emptyTimer = null;
  box.addEventListener("mousemove", function (e) {
    if (!finePointer.matches) return;
    if (onEmpty(e.target)) {
      if (!emptyTimer) emptyTimer = setTimeout(function () {
        emptyTimer = null;
        if (isOpen()) { close(); if (input && !input.value.trim()) input.blur(); }
      }, 1200);
    } else { clearTimeout(emptyTimer); emptyTimer = null; }
  });
  box.addEventListener("mouseleave", function () { clearTimeout(emptyTimer); emptyTimer = null; });
  box.addEventListener("click", function (e) {
    if (finePointer.matches || !onEmpty(e.target)) return;
    close(); if (input) input.blur();
  });
  document.addEventListener("mousedown", function (e) {
    if (!isOpen()) return;
    if (box.contains(e.target) || (curField && curField.contains(e.target))) return;
    close();
  });
  window.addEventListener("pageshow", function (e) { if (e.persisted) close(); });
  if (window.visualViewport) window.visualViewport.addEventListener("resize", function () { if (isOpen()) place(); });
  var burgerBtn = document.querySelector(".burger");
  if (burgerBtn) burgerBtn.addEventListener("click", function () { if (isOpen()) close(); });
  window.addEventListener("resize", function () { fixedH = 0; if (isOpen()) { place(); fixMenuHeight(); } });
  window.addEventListener("scroll", function () { if (isOpen()) place(); }, { passive: true });

  fields.forEach(function (f) {
    var inp = f.querySelector("input");
    inp.addEventListener("focus", function () { open(f); });
    inp.addEventListener("click", function () { if (!isOpen()) open(f); });
    // Desktop: erover zweven opent het paneel al (korte pauze tegen per ongeluk langs bewegen)
    var hoverOpen = null;
    f.addEventListener("mouseenter", function () {
      if (curField === f) clearTimeout(leaveTimer);
      if (!finePointer.matches) return;
      clearTimeout(hoverOpen);
      hoverOpen = setTimeout(function () {
        if (isOpen() && curField === f) return;
        open(f);
        wasInside = true;
        // alleen focus pakken als de bezoeker niet ergens anders aan het typen is
        var ae = document.activeElement;
        var busy = ae && ae !== document.body && !f.contains(ae) &&
          (/^(input|textarea|select)$/i.test(ae.tagName) || ae.isContentEditable);
        if (!busy) { try { inp.focus({ preventScroll: true }); } catch (e) { inp.focus(); } }
      }, 25);
    });
    f.addEventListener("mouseleave", function (e) {
      clearTimeout(hoverOpen);
      if (!finePointer.matches || !isOpen() || curField !== f) return;
      if (e.relatedTarget && box.contains(e.relatedTarget)) return;
      if (inp.value.trim()) return; // er wordt gezocht: niet zomaar sluiten
      clearTimeout(leaveTimer);
      leaveTimer = setTimeout(function () { if (isOpen()) { close(); inp.blur(); } }, 700);
    });
    inp.addEventListener("input", function () {
      if (!isOpen() || curField !== f) open(f);
      run();
    });
    inp.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" && !box.classList.contains("q") && catBtns.length) {
        e.preventDefault();
        if (!isOpen()) open(f);
        catBtns[Math.max(curCat, 0)].focus();
        return;
      }
      if (e.key === "ArrowDown") { e.preventDefault(); setActive(active + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setActive(active - 1); }
      else if (e.key === "Enter") {
        var a = res.querySelectorAll(".es-r")[active];
        if (a && inp.value.trim()) { e.preventDefault(); go(a.href); }
      } else if (e.key === "Escape") { close(); inp.blur(); }
    });
    var goBtn = f.querySelector(".es-go");
    if (goBtn) goBtn.addEventListener("click", function () {
      var a = inp.value.trim() && res.querySelectorAll(".es-r")[active];
      if (a) go(a.href);
      else { inp.focus(); open(f); }
    });
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && isOpen()) close();
    var typing = /input|textarea|select/i.test(e.target.tagName || "") || e.target.isContentEditable;
    if (!typing && (e.key === "/" || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k"))) {
      e.preventDefault();
      fields[0].querySelector("input").focus();
    }
  });

  // Alles vooraf laden zodat het paneel direct klaarstaat
  function preload() {
    load().then(function (d) {
      d.cats.concat(d.items).forEach(function (p) { var im = new Image(); im.decoding = "async"; im.src = base + p.i; });
    }).catch(function () {});
  }
  if ("requestIdleCallback" in window) requestIdleCallback(preload, { timeout: 1500 });
  else setTimeout(preload, 600);

  // Link als product-lagers...html#lager-kogel opent direct het info-venster van dat lagertype
  function openFromHash() {
    var m = /^#lager-(\w+)$/.exec(location.hash);
    if (m && typeof window.openLagerInfo === "function") { try { window.openLagerInfo(m[1]); } catch (e) {} }
  }
  if (document.readyState === "complete") openFromHash(); else window.addEventListener("load", openFromHash);
  window.addEventListener("hashchange", openFromHash);
})();
