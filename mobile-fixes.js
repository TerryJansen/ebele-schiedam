(() => {
  /* Taal: Engelse pagina's staan in en/ en hebben <html lang="en"> */
  const EN = (document.documentElement.lang || '').slice(0, 2) === 'en';
  const T = (nl, en) => (EN ? en : nl);
  const ME = document.currentScript && document.currentScript.src;
  const BASE = ME ? ME.replace(/mobile-fixes\.js(\?.*)?$/, '') : '/';

  // Taalkeuze NL | EN: zelfde pagina in de andere taal
  function langLink(cls) {
    const path = location.pathname;
    let file = path.split('/').pop() || 'index.html';
    if (!/\.html$/.test(file)) file += '.html';
    const nlOnly = /\/aandrijftechniek\//.test(path);
    const href = EN ? BASE + file : BASE + 'en/' + (nlOnly ? 'index.html' : file);
    const a = document.createElement('a');
    a.className = cls;
    a.href = href + (nlOnly ? '' : location.hash);
    a.hreflang = EN ? 'nl' : 'en';
    a.lang = EN ? 'nl' : 'en';
    a.title = EN ? 'Nederlandse versie' : 'English version';
    a.setAttribute('aria-label', EN ? 'Nederlandse versie van deze pagina' : 'English version of this page');
    a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c2.6 2.7 3.9 5.9 3.9 9.5s-1.3 6.8-3.9 9.5c-2.6-2.7-3.9-5.9-3.9-9.5s1.3-6.8 3.9-9.5z"/></svg>' +
      '<span class="' + (EN ? '' : 'on') + '">NL</span><i aria-hidden="true">|</i><span class="' + (EN ? 'on' : '') + '">EN</span>';
    return a;
  }

  // Rustige kopbalk: smalle bovenregel (adres, openingstijden, telefoon, taal) op brede schermen;
  // op tablet en telefoon staat de taalkeuze naast het menu
  function initialiseLanguageSwitch() {
    const nav = document.querySelector('nav.nav');
    const navIn = nav && nav.querySelector('.nav-in');
    if (!navIn || navIn.querySelector('.lang-sw')) return;
    navIn.insertBefore(langLink('lang-sw'), navIn.querySelector('.nav-links') || null);
    if (document.querySelector('.topbar')) return;
    const ic = d => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
    const bar = document.createElement('div');
    bar.className = 'topbar';
    bar.innerHTML = '<div class="tb-in"><div class="tb-l">' +
      '<span>' + ic('<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>') + 'Minervaweg 27, Schiedam</span>' +
      '<span>' + ic('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 3"/>') + T('Ma t/m vr 08.00 – 17.00', 'Mon–Fri 08:00 – 17:00') + '</span>' +
      '</div><div class="tb-r"><a class="tb-tel" href="tel:+31104264354">' +
      ic('<path d="M22 16.9v3a2 2 0 0 1-2.2 2A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.8a2 2 0 0 1-.4 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.2a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.8.7a2 2 0 0 1 1.7 2z"/>') +
      T('010 426 43 54', '+31 10 426 43 54') + '</a></div></div>';
    bar.querySelector('.tb-r').appendChild(langLink('tb-lang'));
    nav.parentNode.insertBefore(bar, nav);
  }

  function initialiseMobileNavigation() {
    const navItem = document.querySelector('.nav-item-dd');
    const menu = navItem?.querySelector('.dd-menu');
    if (!navItem || !menu || navItem.querySelector('.dd-mobile-toggle')) return;

    if (!menu.id) menu.id = 'mobile-product-menu';
    menu.removeAttribute('role');

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'dd-mobile-toggle';
    toggle.setAttribute('aria-label', T('Productgroepen tonen', 'Show product groups'));
    toggle.setAttribute('aria-controls', menu.id);
    toggle.setAttribute('aria-expanded', 'false');
    toggle.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

    const setOpen = open => {
      navItem.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? T('Productgroepen verbergen', 'Hide product groups') : T('Productgroepen tonen', 'Show product groups'));
    };

    toggle.addEventListener('click', () => setOpen(!navItem.classList.contains('open')));

    navItem.insertBefore(toggle, menu);

    document.querySelector('.burger')?.addEventListener('click', () => {
      if (!document.querySelector('.nav-links')?.classList.contains('open')) {
        setOpen(false);
      }
    });

    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || !navItem.classList.contains('open')) return;
      setOpen(false);
      toggle.focus();
    });
  }

  // Header: knop "Offerte aanvragen" ook rechtsboven naast de zoekbalk (desktop)
  function initialiseHeaderCta() {
    const navIn = document.querySelector('.nav-in');
    const cta = navIn?.querySelector('.nav-links a.cta');
    if (!navIn || !cta || navIn.querySelector('.cta-top')) return;
    const top = cta.cloneNode(true);
    top.className = 'cta-top';
    const links = navIn.querySelector('.nav-links');
    navIn.insertBefore(top, links);

    // Telefoonnummer + openingstijden staan in de bovenregel (initialiseLanguageSwitch)
  }

  function initialisePopup({ id, delay, closeName }) {
    const popup = document.getElementById(id);
    if (!popup) return;

    const storageKey = `ebele-popup-seen:${id}`;
    let timer;
    let seen = false;
    try { seen = sessionStorage.getItem(storageKey) === '1'; } catch (_) {}

    const remember = () => {
      try { sessionStorage.setItem(storageKey, '1'); } catch (_) {}
    };
    const close = () => {
      clearTimeout(timer);
      popup.classList.remove('open');
      popup.setAttribute('aria-hidden', 'true');
      remember();
    };
    const open = () => {
      popup.classList.add('open');
      popup.setAttribute('aria-hidden', 'false');
      remember();
    };

    window[closeName] = close;
    popup.setAttribute('aria-hidden', 'true');
    if (!seen) timer = window.setTimeout(open, delay);

    document.addEventListener('pointerdown', event => {
      if (popup.classList.contains('open') && !popup.contains(event.target)) close();
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && popup.classList.contains('open')) close();
    });
  }

  function initialisePopups() {
    initialisePopup({ id: 'brochureOverlay', delay: 2500, closeName: 'closeBrochure' });
    initialisePopup({ id: 'afdichtingBrochureOverlay', delay: 2500, closeName: 'closeAfdichtingBrochure' });
    initialisePopup({ id: 'sdsHelpPopup', delay: 5000, closeName: 'closeSdsHelp' });
  }

  function initialise() {
    initialiseMobileNavigation();
    initialiseHeaderCta();
    initialiseLanguageSwitch();
    initialisePopups();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialise);
  } else {
    initialise();
  }
})();

/* Footer: ingesloten kaart vervangen door een duidelijk route-blok */
(function () {
  var EN = (document.documentElement.lang || '').slice(0, 2) === 'en';
  function routeBlok() {
    document.querySelectorAll('footer .foot-map').forEach(function (m) {
      m.innerHTML = '<a class="foot-route" href="https://www.google.com/maps/search/?api=1&query=Minervaweg+27,+3113+AP+Schiedam" target="_blank" rel="noopener">' +
        '<span class="fr-pin"><svg viewBox="0 0 24 24" fill="none" stroke-width="2" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/></svg></span>' +
        (EN ? '<span class="fr-txt"><b>Feel free to visit us in Schiedam</b><small>Minervaweg 27 · 3113 AP Schiedam · Mon–Fri 08:00–17:00</small></span>' +
        '<span class="fr-btn">Plan your route ›</span></a>'
        : '<span class="fr-txt"><b>Kom gerust langs in Schiedam</b><small>Minervaweg 27 · 3113 AP Schiedam · ma t/m vr 08.00–17.00</small></span>' +
        '<span class="fr-btn">Route plannen ›</span></a>');
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', routeBlok); else routeBlok();
})();
