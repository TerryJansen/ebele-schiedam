/* Ebele Schiedam — "Laatst bekeken" / "Recently viewed"
   Onthoudt (alleen in de browser van de bezoeker) welke lagers iemand bekeek en welke producten
   hij eerder aanvroeg, zodat een herhaalofferte met één klik kan.
   - window.EbeleRecent.add({id,label,sub,img,offer})  (aangeroepen door de lagerzoeker)
   - toont een balk in elk element met [data-recent] */
(function () {
  var EN = /(^|\/)en\//.test(location.pathname) || document.documentElement.lang === "en";
  var P = EN ? "en/" : "";
  var KEY = "ebele-recent-v1", MAX = 8;
  function T(nl, en) { return EN ? en : nl; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function load() { try { var v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function store(v) { try { localStorage.setItem(KEY, JSON.stringify(v.slice(0, MAX))); } catch (e) {} }
  function add(it) {
    if (!it || !it.label) return;
    it.id = it.id || it.label; it.t = Date.now();
    var v = load().filter(function (x) { return x.id !== it.id; });
    v.unshift(it); store(v); renderAll();
  }
  function clear() { store([]); renderAll(); }

  var css = '.rc{margin:0 0 22px;padding:16px 18px;background:#f3f7fb;border:1px solid #dde6ef;border-radius:14px}' +
    '.rc-h{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:12px}' +
    '.rc-h b{font-size:1.05rem;color:var(--navy,#04052f);display:flex;align-items:center;gap:8px}' +
    '.rc-h button{background:none;border:0;color:#5b6475;font-size:.85rem;text-decoration:underline;cursor:pointer;padding:6px}' +
    '.rc-row{display:flex;gap:12px;overflow-x:auto;padding-bottom:4px;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch}' +
    '.rc-it{flex:0 0 230px;scroll-snap-align:start;background:#fff;border:1px solid #dde6ef;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:10px}' +
    '.rc-top{display:flex;gap:10px;align-items:center;min-width:0}' +
    '.rc-top img{width:48px;height:48px;object-fit:contain;flex:0 0 48px;border-radius:8px;background:#f6f8fa}' +
    '.rc-top div{min-width:0}.rc-top strong{display:block;font-size:.98rem;color:#04052f;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.rc-top small{display:block;color:#5b6475;font-size:.8rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
    '.rc-tag{display:inline-block;font-size:.7rem;font-weight:700;color:#13693a;background:#e3f7ec;border-radius:6px;padding:1px 6px;margin-top:3px}' +
    '.rc-btns{display:flex;gap:8px;margin-top:auto}' +
    '.rc-btns a,.rc-btns button{flex:1;text-align:center;font:inherit;font-size:.88rem;font-weight:700;border-radius:9px;padding:10px 8px;cursor:pointer;text-decoration:none;line-height:1.2}' +
    '.rc-off{background:var(--cyan,#00b7f3);color:#fff;border:0}.rc-view{background:#fff;color:#04052f;border:1.5px solid #c9d4e0}' +
    '.rc-done{background:#e3f7ec!important;color:#13693a!important}' +
    '@media(max-width:600px){.rc{padding:14px 12px}.rc-it{flex-basis:78%}}';
  var st = document.createElement("style"); st.textContent = css; document.head.appendChild(st);

  var clock = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>';

  function renderAll() {
    var v = load();
    document.querySelectorAll("[data-recent]").forEach(function (el) {
      var mode = el.getAttribute("data-recent"); // "offer" op de offertepagina
      if (!v.length) { el.innerHTML = ""; el.hidden = true; return; }
      el.hidden = false;
      el.innerHTML = '<div class="rc"><div class="rc-h"><b>' + clock + T("Laatst bekeken", "Recently viewed") + '</b>' +
        '<button type="button" class="rc-clear">' + T("Lijst wissen", "Clear list") + '</button></div><div class="rc-row">' +
        v.map(function (x, i) {
          var off = mode === "offer"
            ? '<button type="button" class="rc-off" data-add="' + i + '">+ ' + T("Toevoegen", "Add") + '</button>'
            : '<a class="rc-off" href="' + P + 'offerte.html?product=' + encodeURIComponent(x.offer || x.label) + '">' + T("Offerte", "Quote") + '</a>';
          var view = x.url ? '<a class="rc-view" href="' + esc(x.url) + '">' + T("Bekijk", "View") + '</a>' : "";
          return '<div class="rc-it"><div class="rc-top"><img src="' + esc(x.img || "img/zoek/cat-lagers.webp") + '" alt="" loading="lazy" onerror="this.src=\'img/zoek/cat-lagers.webp\'">' +
            '<div><strong>' + esc(x.label) + '</strong><small>' + esc(x.sub || "") + '</small>' +
            (x.req ? '<span class="rc-tag">' + T("Eerder aangevraagd", "Requested before") + '</span>' : "") + '</div></div>' +
            '<div class="rc-btns">' + view + off + '</div></div>';
        }).join("") + '</div></div>';
    });
  }

  document.addEventListener("click", function (e) {
    var c = e.target.closest(".rc-clear");
    if (c) { clear(); return; }
    var a = e.target.closest("[data-add]");
    if (a) {
      var x = load()[+a.getAttribute("data-add")];
      if (x && window.ebeleAddProduct) {
        window.ebeleAddProduct(x.offer || x.label);
        a.classList.add("rc-done"); a.textContent = "✓ " + T("Toegevoegd", "Added");
      } else if (x) { location.href = P + "offerte.html?product=" + encodeURIComponent(x.offer || x.label); }
    }
  });

  // Aangevraagde producten onthouden als "eerder aangevraagd" (offerteformulier)
  document.addEventListener("submit", function (e) {
    var f = e.target; if (!f || !f.querySelector("#ol-lines")) return;
    if (e.defaultPrevented) return;
    (function () {
      var v = load();
      f.querySelectorAll('input[name^="product_detail_"]').forEach(function (inp) {
        var lab = String(inp.value || "").trim(); if (!lab) return;
        var short = lab.split(" — ")[0].split(" - ")[0].slice(0, 80);
        v = v.filter(function (x) { return x.id !== short; });
        v.unshift({ id: short, label: short, sub: lab.length > short.length ? lab.slice(short.length).replace(/^\s*[—-]\s*/, "").slice(0, 80) : "", offer: short, req: 1, t: Date.now() });
      });
      store(v);
    })();
  });

  window.EbeleRecent = { add: add, clear: clear, render: renderAll };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", renderAll); else renderAll();
})();
