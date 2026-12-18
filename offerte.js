/* Ebele Schiedam — productkiezer voor het offerteformulier
   - Per regel een product kiezen: zoeken op lagernummer, merk, type of maat (bijv. 6205, SKF, 25x52x15)
     of een catalogusproduct (bijv. O-ring). Vrije tekst mag ook.
   - Aantal met grote − / + knoppen, regels toevoegen en verwijderen.
   - De lijst blijft bewaard als de klant tussendoor de lagerzoeker opent.
   - offerte.html?product=6205-2RS%20SKF (knop in de lagerzoeker) voegt dat lager direct toe.
   - Bij verzenden worden de regels omgezet naar product_detail_N / aantal_N (velden die de server doorstuurt).
   Data: offerte-producten.json (gemaakt met tools/build-offerte-data.py). */
(function () {
  var EN = (document.documentElement.lang || "").slice(0, 2) === "en";
  function T(nl, en) { return EN ? en : nl; }
  var form = document.querySelector('form[aria-label="Offerteaanvraag"], form[aria-label="Quote request"]');
  var linesEl = document.getElementById("ol-lines");
  if (!form || !linesEl) return;

  var addBtn = document.getElementById("ol-add");
  var hidden = document.getElementById("ol-hidden");
  var errorEl = document.getElementById("ol-error");
  var msg = document.getElementById("o-msg");
  var brandSel = document.getElementById("o-merk");
  var KEY = "ebele-offerte-v1";
  var MAX_LINES = 25;

  var data = null;
  var impa = [];
  /* soort-nummers in impa-lagers.json (zelfde volgorde als T in artikelen.json) */
  var impaTypes = EN ? {"0": ["Deep groove ball bearing", "groefkogellagers", "Ball bearings"], "1": ["Self-aligning ball bearing", "kogellagers", "Ball bearings"], "2": ["Angular contact ball bearing", "hoekcontactlagers", "Ball bearings"], "5": ["Cylindrical roller bearing", "cilinderlagers", "Roller bearings"], "6": ["Spherical roller bearing", "tonlagers", "Roller bearings"], "8": ["Tapered roller bearing", "kegellagers", "Roller bearings"], "11": ["Needle roller bearing", "naaldlagers", "Needle roller bearings"], "18": ["Thrust ball bearing", "taatslagers", "Axial bearings"]} : {"0": ["Groefkogellager", "groefkogellagers", "Kogellagers"], "1": ["Zelfinstellend kogellager", "kogellagers", "Kogellagers"], "2": ["Hoekcontactlager", "hoekcontactlagers", "Kogellagers"], "5": ["Cilinderlager", "cilinderlagers", "Rollagers"], "6": ["Tonlager", "tonlagers", "Rollagers"], "8": ["Kegellager", "kegellagers", "Rollagers"], "11": ["Naaldlager", "naaldlagers", "Naaldlagers"], "18": ["Axiaal kogellager", "taatslagers", "Axiale lagers"]};
  var lines = [];

  /* ---------- hulpfuncties ---------- */
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function norm(s) {
    return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  }
  function compact(s) { return norm(s).replace(/[^a-z0-9]/g, ""); }
  function num(v) { return v == null ? "" : EN ? String(v) : String(v).replace(".", ","); }
  function dims(l) { return l[3] != null && l[4] != null ? num(l[3]) + " × " + num(l[4]) + (l[5] != null ? " × " + num(l[5]) : "") + " mm" : ""; }
  function thumb(slug) { return slug ? "img/zoek/" + slug + ".webp" : "img/zoek/cat-lagers.webp"; }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch (e) {}
  }
  function restore() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || "[]");
      if (Array.isArray(v)) return v.filter(function (x) { return x && typeof x.label === "string"; }).slice(0, MAX_LINES);
    } catch (e) {}
    return [];
  }

  function fromLager(l) {
    var sub = [l[1], l[2], dims(l)].filter(Boolean).join(" · ");
    return { label: l[0], sub: sub, desc: [l[0], l[1], l[2], dims(l)].filter(Boolean).join(" — "), img: thumb(l[6]), cat: l[7], qty: 1 };
  }
  function fromProduct(p) {
    return { label: p[0], sub: p[4] || p[1], desc: p[0] + " (" + (p[4] || p[1]) + ")", img: thumb(p[2]), cat: p[1], qty: 1 };
  }
  function fromText(t) {
    return { label: t, sub: T("Eigen omschrijving", "Own description"), desc: t, img: "", cat: "", qty: 1, free: true };
  }

  /* ---------- zoeken ---------- */
  function search(q) {
    if (!data) return [];
    var nq = norm(q).trim(), cq = compact(q);
    if (cq.length < 1) return [];
    var hits = [];
    // maatzoeken: "25x52", "25 52 15", "25*52*15"
    var dm = nq.match(/^(\d+(?:[.,]\d+)?)\s*[x×*\s]\s*(\d+(?:[.,]\d+)?)(?:\s*[x×*\s]\s*(\d+(?:[.,]\d+)?))?\s*(mm)?$/);
    if (dm) {
      var a = parseFloat(dm[1].replace(",", ".")), b = parseFloat(dm[2].replace(",", ".")), c = dm[3] ? parseFloat(dm[3].replace(",", ".")) : null;
      data.l.forEach(function (l) {
        if (l[3] === a && l[4] === b && (c == null || l[5] === c)) hits.push({ s: 100, it: fromLager(l) });
      });
      return hits.slice(0, 8);
    }
    // IMPA-nummer van een lager (bijv. 770306)
    var im = /^(?:impa)?(77\d{4})$/.exec(cq), ia = im && impa.filter(function (a) { return a[0] === im[1]; })[0];
    if (ia) {
      var ty = impaTypes[ia[2]];
      return [{ s: 100, it: { label: ia[1], sub: "IMPA " + ia[0] + (ty ? " · " + ty[0] : ""), desc: ia[1] + " (IMPA " + ia[0] + ")", img: thumb(ty && ty[1]), cat: ty ? ty[2] : "", qty: 1 } }];
    }
    var words = nq.split(/\s+/).filter(Boolean);
    data.l.forEach(function (l) {
      var cn = compact(l[0]), s = 0;
      if (cn === cq) s = 100;
      else if (cn.indexOf(cq) === 0) s = 80 - Math.min(20, cn.length - cq.length);
      else if (cq.length >= 3 && cn.indexOf(cq) > 0) s = 40;
      else {
        // woorden: merk / type / groep / nummer
        var hay = norm(l[0] + " " + l[1] + " " + l[2] + " " + l[7]);
        var all = words.every(function (w) { return hay.indexOf(w) > -1 || compact(l[0]).indexOf(compact(w)) === 0; });
        if (all) s = 30 + (norm(l[1]) === nq ? 5 : 0);
      }
      if (s) hits.push({ s: s, it: fromLager(l) });
    });
    data.p.forEach(function (p) {
      var hay = norm(p[0] + " " + p[1] + " " + p[3]);
      var cn = compact(p[0]), s = 0;
      if (cn.indexOf(cq) === 0) s = 70;
      else if (words.every(function (w) { return hay.indexOf(w) > -1; })) s = 50;
      if (s) hits.push({ s: s, it: fromProduct(p) });
    });
    hits.sort(function (x, y) { return y.s - x.s || x.it.label.length - y.it.label.length || x.it.label.localeCompare(y.it.label); });
    return hits.slice(0, 8);
  }

  /* ---------- regels tekenen ---------- */
  function render() {
    linesEl.innerHTML = lines.map(function (ln, i) {
      var picked = ln.label
        ? '<div class="ol-sel">' +
            (ln.img ? '<img src="' + esc(ln.img) + '" alt="">' : '<span class="ol-noimg" aria-hidden="true">✎</span>') +
            '<div class="ol-txt"><b>' + esc(ln.label) + '</b><small>' + esc(ln.sub) + '</small></div>' +
            '<button type="button" class="ol-change" data-i="' + i + '">Wijzigen</button>' +
          '</div>'
        : '<div class="ol-search">' +
            '<input type="text" class="ol-q" data-i="' + i + '" maxlength="120" autocomplete="off" autocapitalize="off" spellcheck="false" ' +
              'placeholder="' + T("Typ lagernummer, merk of product — bijv. 6205 of O-ring", "Type bearing number, brand or product — e.g. 6205 or O-ring") + '" aria-label="Product ' + (i + 1) + '" ' +
              'role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="ol-sug-' + i + '">' +
            '<div class="ol-sug" id="ol-sug-' + i + '" role="listbox" hidden></div>' +
          '</div>';
      return '<div class="ol-line" data-i="' + i + '">' +
        '<span class="ol-nr" aria-hidden="true">' + (i + 1) + '</span>' +
        '<div class="ol-pick">' + picked + '</div>' +
        '<div class="ol-qty" role="group" aria-label="' + T("Aantal product ", "Quantity product ") + (i + 1) + '">' +
          '<button type="button" class="ol-minus" data-i="' + i + '" aria-label="' + T("Eén minder", "One less") + '">−</button>' +
          '<input type="number" class="ol-n" data-i="' + i + '" min="1" max="99999" inputmode="numeric" value="' + (ln.qty || 1) + '" aria-label="' + T("Aantal", "Quantity") + '">' +
          '<button type="button" class="ol-plus" data-i="' + i + '" aria-label="' + T("Eén meer", "One more") + '">+</button>' +
        '</div>' +
        '<button type="button" class="ol-del" data-i="' + i + '" aria-label="' + T("Product " + (i + 1) + " verwijderen", "Remove product " + (i + 1)) + '" title="' + T("Verwijderen", "Remove") + '">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>' +
        '</button>' +
      '</div>';
    }).join("");
    addBtn.hidden = lines.length >= MAX_LINES;
    save();
  }

  function addLine(item, focus) {
    if (lines.length >= MAX_LINES) return;
    // laatste lege regel hergebruiken
    var last = lines[lines.length - 1];
    if (item && last && !last.label) lines[lines.length - 1] = item;
    else lines.push(item || { label: "", qty: 1 });
    render();
    if (focus) {
      var q = linesEl.querySelector('.ol-line:last-child .ol-q');
      if (q) q.focus();
    }
  }

  /* ---------- suggesties ---------- */
  var openSug = null, activeIdx = -1, sugItems = [];
  function showSug(input) {
    var i = +input.getAttribute("data-i");
    var box = document.getElementById("ol-sug-" + i);
    var q = input.value.trim();
    sugItems = search(q);
    activeIdx = sugItems.length ? 0 : -1;
    if (!q) { hideSug(); return; }
    var html = sugItems.map(function (h, k) {
      return '<button type="button" class="ol-opt' + (k === 0 ? " act" : "") + '" role="option" data-k="' + k + '">' +
        '<img src="' + esc(h.it.img) + '" alt="">' +
        '<span><b>' + esc(h.it.label) + '</b><small>' + esc(h.it.sub) + '</small></span></button>';
    }).join("");
    html += '<button type="button" class="ol-opt ol-free" role="option" data-k="free">' +
      '<span class="ol-noimg" aria-hidden="true">✎</span><span><b>' + T("“" + esc(q) + "” gebruiken", "Use “" + esc(q) + "”") + '</b>' +
      '<small>' + (sugItems.length ? T("Staat het er niet tussen? Gebruik uw eigen omschrijving", "Not in the list? Use your own description") : T("Niet gevonden — wij zoeken het voor u uit", "Not found — we will look it up for you")) + '</small></span></button>';
    box.innerHTML = html;
    box.hidden = false;
    input.setAttribute("aria-expanded", "true");
    openSug = { input: input, box: box, i: i };
  }
  function hideSug() {
    if (!openSug) return;
    openSug.box.hidden = true;
    openSug.input.setAttribute("aria-expanded", "false");
    openSug = null;
  }
  function choose(i, k, text) {
    var item = k === "free" ? fromText(text) : sugItems[k] && sugItems[k].it;
    if (!item) return;
    item.qty = lines[i].qty || 1;
    lines[i] = item;
    hideSug();
    render();
    errorEl.hidden = true;
    var n = linesEl.querySelector('.ol-n[data-i="' + i + '"]');
    if (n) n.focus();
  }
  function setActive(k) {
    if (!openSug) return;
    var opts = openSug.box.querySelectorAll(".ol-opt");
    if (!opts.length) return;
    activeIdx = (k + opts.length) % opts.length;
    opts.forEach(function (o, j) { o.classList.toggle("act", j === activeIdx); });
    opts[activeIdx].scrollIntoView({ block: "nearest" });
  }

  linesEl.addEventListener("input", function (e) {
    var t = e.target;
    if (t.classList.contains("ol-q")) showSug(t);
    if (t.classList.contains("ol-n")) {
      var i = +t.getAttribute("data-i");
      var v = parseInt(t.value, 10);
      if (v > 0) { lines[i].qty = Math.min(v, 99999); save(); }
    }
  });
  linesEl.addEventListener("focusin", function (e) {
    if (e.target.classList.contains("ol-q") && e.target.value.trim()) showSug(e.target);
  });
  linesEl.addEventListener("keydown", function (e) {
    var t = e.target;
    if (!t.classList.contains("ol-q")) return;
    if (e.key === "ArrowDown") { e.preventDefault(); if (!openSug) showSug(t); else setActive(activeIdx + 1); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive(activeIdx - 1); }
    else if (e.key === "Enter") {
      e.preventDefault(); // nooit het formulier versturen vanuit het zoekveld
      if (!t.value.trim()) return;
      var opts = openSug ? openSug.box.querySelectorAll(".ol-opt") : [];
      var o = opts[activeIdx];
      choose(+t.getAttribute("data-i"), o ? (o.getAttribute("data-k") === "free" ? "free" : +o.getAttribute("data-k")) : "free", t.value.trim());
    } else if (e.key === "Escape") hideSug();
  });
  linesEl.addEventListener("focusout", function (e) {
    var t = e.target;
    if (!t.classList.contains("ol-q")) return;
    // getypte tekst niet kwijtraken als er niet gekozen is
    setTimeout(function () {
      if (openSug && openSug.box.contains(document.activeElement)) return;
      var i = +t.getAttribute("data-i");
      if (lines[i] && !lines[i].label && t.value.trim() && document.body.contains(t)) {
        lines[i] = fromText(t.value.trim());
        lines[i].qty = 1;
        hideSug();
        render();
      } else hideSug();
    }, 180);
  });
  linesEl.addEventListener("mousedown", function (e) {
    if (e.target.closest(".ol-opt")) e.preventDefault(); // focus in het zoekveld houden
  });
  linesEl.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    var lineEl = b.closest(".ol-line");
    var i = lineEl ? +lineEl.getAttribute("data-i") : -1;
    if (b.classList.contains("ol-opt")) {
      var k = b.getAttribute("data-k");
      choose(openSug ? openSug.i : i, k === "free" ? "free" : +k, openSug ? openSug.input.value.trim() : "");
    } else if (b.classList.contains("ol-plus") || b.classList.contains("ol-minus")) {
      var q = (lines[i].qty || 1) + (b.classList.contains("ol-plus") ? 1 : -1);
      lines[i].qty = Math.max(1, Math.min(99999, q));
      var n = linesEl.querySelector('.ol-n[data-i="' + i + '"]');
      if (n) n.value = lines[i].qty;
      save();
    } else if (b.classList.contains("ol-del")) {
      lines.splice(i, 1);
      if (!lines.length) lines.push({ label: "", qty: 1 });
      render();
    } else if (b.classList.contains("ol-change")) {
      var old = lines[i].label;
      lines[i] = { label: "", qty: lines[i].qty || 1 };
      render();
      var inp = linesEl.querySelector('.ol-q[data-i="' + i + '"]');
      if (inp) { inp.value = old; inp.focus(); inp.select(); showSug(inp); }
    }
  });
  linesEl.addEventListener("change", function (e) {
    if (!e.target.classList.contains("ol-n")) return;
    var i = +e.target.getAttribute("data-i");
    var v = parseInt(e.target.value, 10);
    lines[i].qty = v > 0 ? Math.min(v, 99999) : 1;
    e.target.value = lines[i].qty;
    save();
  });
  addBtn.addEventListener("click", function () { addLine(null, true); });

  /* ---------- verzenden ---------- */
  form.addEventListener("submit", function (e) {
    // getypte, nog niet bevestigde tekst meenemen
    linesEl.querySelectorAll(".ol-q").forEach(function (q) {
      var i = +q.getAttribute("data-i");
      if (q.value.trim() && !lines[i].label) { lines[i] = fromText(q.value.trim()); lines[i].qty = lines[i].qty || 1; }
    });
    var filled = lines.filter(function (l) { return l.label; });
    if (!filled.length && !msg.value.trim()) {
      e.preventDefault();
      errorEl.hidden = false;
      var first = linesEl.querySelector(".ol-q") || msg;
      first.focus();
      errorEl.scrollIntoView({ block: "center", behavior: "smooth" });
      return;
    }
    var groups = [];
    hidden.innerHTML = filled.map(function (l, j) {
      if (l.cat && groups.indexOf(l.cat) < 0) groups.push(l.cat);
      return '<input type="hidden" name="product_detail_' + (j + 1) + '" value="' + esc(String(l.desc || l.label).slice(0, 240)) + '">' +
        '<input type="hidden" name="aantal_' + (j + 1) + '" value="' + esc(l.qty || 1) + '">';
    }).join("") + (groups.length ? '<input type="hidden" name="productgroepen" value="' + esc(groups.join(", ").slice(0, 1000)) + '">' : "");
    try { localStorage.removeItem(KEY); } catch (err) {}
  });

  /* product op naam toevoegen (lagerzoeker-link en "Laatst bekeken") */
  function addByName(p) {
    p = String(p || "").trim().slice(0, 120); if (!p) return;
    var hit = null;
    if (data) {
      var cp = compact(p);
      data.l.forEach(function (l) { if (!hit && compact(l[0] + l[1]) === cp) hit = l; });
      if (!hit) data.l.forEach(function (l) { if (!hit && compact(l[0]) === cp) hit = l; });
    }
    var prod = null;
    if (data && !hit) data.p.forEach(function (x) { if (!prod && compact(x[0]) === compact(p)) prod = x; });
    var item = hit ? fromLager(hit) : prod ? fromProduct(prod) : fromText(p);
    if (lines.some(function (l) { return l.desc === item.desc || l.label === item.label; })) return;
    var empty = lines.length === 1 && !lines[0].label;
    if (empty) lines = [];
    addLine(item);
  }
  window.ebeleAddProduct = addByName;

  /* ---------- starten ---------- */
  lines = restore();
  if (!lines.length) lines = [{ label: "", qty: 1 }];
  render();

  fetch(EN ? "offerte-producten.en.json" : "offerte-producten.json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
    data = d;
    if (brandSel && brandSel.options.length <= 1) {
      d.m.forEach(function (m) { var o = document.createElement("option"); o.value = o.textContent = m; brandSel.appendChild(o); });
    }
    // ?product=6205-2RS%20SKF uit de lagerzoeker
    var p = new URLSearchParams(location.search).get("product");
    if (p) {
      addByName(p);
      try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) {}
      var anchor = document.getElementById("ol-anchor");
      if (anchor) setTimeout(function () { anchor.scrollIntoView({ block: "start", behavior: "smooth" }); }, 150);
    }
    fetch("impa-lagers.json").then(function (r) { return r.ok ? r.json() : []; }).then(function (a) { impa = a; }).catch(function () {});
  }).catch(function () {
    // zonder productlijst werkt vrije tekst nog steeds
  });

  document.addEventListener("click", function (e) {
    if (openSug && !openSug.box.contains(e.target) && e.target !== openSug.input) hideSug();
  });
})();
