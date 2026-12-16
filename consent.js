/* Bandeau cookies + pixels publicitaires (Meta, TikTok, LinkedIn, Google Ads).
 *
 * Règles CNIL respectées :
 *  - aucun traceur publicitaire n'est chargé avant le clic sur « Accepter » ;
 *  - « Refuser » est aussi visible et aussi simple que « Accepter » ;
 *  - le choix est gardé 6 mois, puis redemandé ;
 *  - un lien « Cookies » en bas de page permet de changer d'avis à tout moment.
 *
 * Tant qu'aucun identifiant n'est renseigné ci-dessous, le script ne fait rien
 * (pas de bandeau, pas de lien) : il n'y a alors aucun traceur à consentir.
 */
/* Origine d'un visiteur (01/12/2026) : le site d'où il arrive et la page par
 * laquelle il entre. Sert à savoir quelles pages et quelles sources amènent
 * des inscrits (jusqu'ici, rien ne le disait). Aucun identifiant, aucun envoi
 * à un tiers : deux mots gardés le temps de la visite (sessionStorage), posés
 * sur les liens vers l'application et joints aux formulaires du site.
 */
(function () {
  try {
    var q = new URLSearchParams(location.search);
    if (q.get('caution') || q.get('sejour')) return; // voyageurs : jamais suivis
    var o = null;
    try { o = JSON.parse(sessionStorage.getItem('mhk_origine') || 'null'); } catch (e) {}
    if (!o || !o.s) {
      var ref = document.referrer || '', hote = '';
      try { hote = ref ? new URL(ref).hostname.replace(/^www\./, '') : ''; } catch (e) {}
      if (/(^|\.)myhostkit\.com$/.test(hote)) hote = '';
      var utm = (q.get('utm_source') || '').replace(/[^a-zA-Z0-9._-]/g, '');
      // Clic sur une publicité Google (marquage automatique) : distinct de
      // « google.com » (le naturel). utm_source garde la priorité. La valeur
      // du gclid n'est jamais gardée (c'est un identifiant de clic).
      var pub = (q.get('gclid') || q.get('gbraid') || q.get('wbraid')) ? 'google-ads' : '';
      o = { s: (utm || pub || hote || 'direct').slice(0, 60), p: location.pathname.slice(0, 80) };
      try { sessionStorage.setItem('mhk_origine', JSON.stringify(o)); } catch (e) {}
    }
    window.mhkOrigine = o;
    window.mhkOrigineTexte = o.s + ' · arrivée ' + o.p;
    var poser = function () {
      var liens = document.querySelectorAll('a[href^="https://app.myhostkit.com"]');
      for (var i = 0; i < liens.length; i++) {
        try {
          var u = new URL(liens[i].href);
          if (u.searchParams.get('os')) continue;
          u.searchParams.set('os', o.s);
          u.searchParams.set('op', o.p);
          u.searchParams.set('oc', location.pathname.slice(0, 80));
          liens[i].href = u.toString();
        } catch (e) {}
      }
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', poser); else poser();
  } catch (e) {}
})();

(function () {
  var CFG = {
    metaPixel: '2604923466641921',        // ex. '123456789012345'  (Gestionnaire d'événements Meta)
    tiktokPixel: 'DB17IARC77UA626EE8O0',        // ex. 'CABCDEF1234567890' (TikTok Ads Manager > Événements)
    linkedinPartner: '9813610',    // ex. '1234567'          (LinkedIn Campaign Manager > Insight Tag)
    linkedinConversion: '', // ex. '12345678'         (conversion « essai démarré »)
    googleAds: 'AW-18612197830', // (Google Ads > Objectifs > Conversions > Configuration de la balise)
    googleAdsConversions: {
      inscription: 'AW-18612197830/cjVZCKPJ2cQdEMaz_qpF', // send_to complet : e-mail confirmé (page email-confirme, compte MyHostKit direct)
      clicEssai: 'AW-18612197830/o8KyCKbJ2cQdEMaz_qpF',   // send_to complet : clic vers app.myhostkit.com
      demande: 'AW-18612197830/1u9iCPzq6sgdEMaz_qpF'      // send_to complet : formulaire « démo de mon logement » envoyé (demo24.js)
    }
  };
  var KEY = 'mhk_consent_v1';
  var SIX_MOIS = 182 * 24 * 3600 * 1000;

  if (!CFG.metaPixel && !CFG.tiktokPixel && !CFG.linkedinPartner && !CFG.googleAds) return;

  // Les voyageurs qui règlent un séjour ou une caution passent par
  // activation-reussie.html : on ne les suit jamais.
  var q = new URLSearchParams(location.search);
  if (q.get('caution') || q.get('sejour')) return;

  function lire() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (c && Date.now() - c.t < SIX_MOIS) return c.ok;
    } catch (e) {}
    return null;
  }
  function ecrire(ok) {
    try { localStorage.setItem(KEY, JSON.stringify({ ok: ok, t: Date.now() })); } catch (e) {}
  }

  // Conversion : abonnement activé (1er mois offert) sur activation-reussie.html,
  // hors retours d'annulation.
  var estConversion = /activation-reussie/.test(location.pathname) && !q.get('statut');

  // Conversion Google Ads « inscription » : e-mail confirmé sur
  // email-confirme.html, compte MyHostKit direct seulement (jamais une marque
  // passée par ?t=). La page nettoie son adresse avant de charger ce script et
  // dit dans window.mhkConfirmation s'il y a un vrai signe de confirmation
  // d'inscription (sans indication, rien n'est compté).
  var marque = (q.get('t') || '').toLowerCase();
  var estInscription = /email-confirme/.test(location.pathname) &&
    (!marque || marque === 'myhostkit') &&
    !!(window.mhkConfirmation && window.mhkConfirmation.inscription === true);

  var charge = false;
  function chargerPixels() {
    if (charge) return; charge = true;
    if (CFG.metaPixel) {
      !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
      fbq('init', CFG.metaPixel);
      fbq('track', 'PageView');
      if (estConversion) fbq('track', 'StartTrial', { value: 0, currency: 'EUR' });
    }
    if (CFG.tiktokPixel) {
      !function (w, d, t) {
        w.TiktokAnalyticsObject = t; var ttq = w[t] = w[t] || [];
        ttq.methods = ['page','track','identify','instances','debug','on','off','once','ready','alias','group','enableCookie','disableCookie'];
        ttq.setAndDefer = function (t, e) { t[e] = function () { t.push([e].concat(Array.prototype.slice.call(arguments, 0))) } };
        for (var i = 0; i < ttq.methods.length; i++) ttq.setAndDefer(ttq, ttq.methods[i]);
        ttq.instance = function (t) { for (var e = ttq._i[t] || [], n = 0; n < ttq.methods.length; n++) ttq.setAndDefer(e, ttq.methods[n]); return e };
        ttq.load = function (e, n) { var i = 'https://analytics.tiktok.com/i18n/pixel/events.js'; ttq._i = ttq._i || {}; ttq._i[e] = []; ttq._i[e]._u = i; ttq._t = ttq._t || {}; ttq._t[e] = +new Date; ttq._o = ttq._o || {}; ttq._o[e] = n || {}; var o = d.createElement('script'); o.type = 'text/javascript'; o.async = !0; o.src = i + '?sdkid=' + e + '&lib=' + t; var a = d.getElementsByTagName('script')[0]; a.parentNode.insertBefore(o, a) };
        ttq.load(CFG.tiktokPixel); ttq.page();
        if (estConversion) ttq.track('CompleteRegistration');
      }(window, document, 'ttq');
    }
    if (CFG.linkedinPartner) {
      window._linkedin_partner_id = CFG.linkedinPartner;
      window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || [];
      window._linkedin_data_partner_ids.push(CFG.linkedinPartner);
      (function (l) {
        if (!l) { window.lintrk = function (a, b) { window.lintrk.q.push([a, b]) }; window.lintrk.q = []; }
        var s = document.getElementsByTagName('script')[0], b = document.createElement('script');
        b.type = 'text/javascript'; b.async = true; b.src = 'https://snap.licdn.com/li.lms-analytics/insight.min.js';
        s.parentNode.insertBefore(b, s);
      })(window.lintrk);
      if (estConversion && CFG.linkedinConversion) window.lintrk('track', { conversion_id: Number(CFG.linkedinConversion) });
    }
    if (CFG.googleAds) {
      // Mode de consentement v2 : tout refusé par défaut, puis accordé pour la
      // mesure publicitaire (on n'arrive ici qu'après « Accepter »). Pas de
      // reciblage (le bandeau ne l'annonce pas) : ad_personalization reste
      // refusé. Pas d'outil de statistiques Google sur le site :
      // analytics_storage reste refusé.
      window.dataLayer = window.dataLayer || [];
      window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
      gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' });
      gtag('consent', 'update', { ad_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'denied' });
      var g = document.createElement('script'); g.async = true;
      g.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(CFG.googleAds);
      document.head.appendChild(g);
      gtag('js', new Date());
      gtag('config', CFG.googleAds);
      var conv = CFG.googleAdsConversions || {};
      if (estInscription && conv.inscription) {
        // Une fois par onglet : un rechargement de la page ne recompte pas.
        var deja = false;
        try { deja = sessionStorage.getItem('mhk_gads_inscription') === '1'; } catch (e) {}
        if (!deja) {
          gtag('event', 'conversion', { send_to: conv.inscription });
          try { sessionStorage.setItem('mhk_gads_inscription', '1'); } catch (e) {}
        }
      }
      // Appelée par demo24.js quand une demande de démo est bien partie (seulement si les cookies sont acceptés).
      window.mhkConversion = function (cle) {
        // « beacon » : la page part souvent vers l'application juste après.
        if (conv[cle]) gtag('event', 'conversion', { send_to: conv[cle], transport_type: 'beacon' });
      };
      if (conv.clicEssai) {
        // Clic vers l'application : envoi en « beacon », la navigation n'attend pas.
        document.addEventListener('click', function (e) {
          var a = e.target && e.target.closest ? e.target.closest('a[href^="https://app.myhostkit.com"]') : null;
          if (a) gtag('event', 'conversion', { send_to: conv.clicEssai, transport_type: 'beacon' });
        }, true);
      }
    }
  }

  var css = '#mhk-cc{position:fixed;left:16px;right:16px;bottom:16px;z-index:9999;max-width:560px;margin:0 auto;background:#fff;color:#1A2233;border:1px solid #E6DFD2;box-shadow:0 12px 34px rgba(11,18,32,.14);border-radius:16px;padding:18px 20px;font:400 14px/1.55 "DM Sans","Helvetica Neue",sans-serif}' +
    '#mhk-cc b{font-weight:500}#mhk-cc a{color:#0B1220;font-weight:500}' +
    '#mhk-cc .r{display:flex;gap:10px;margin-top:14px}' +
    '#mhk-cc button{flex:1;padding:11px 14px;border-radius:999px;font:500 14px "DM Sans",sans-serif;cursor:pointer;border:2px solid #0B1220}' +
    '#mhk-cc .no{background:transparent;color:#0B1220}#mhk-cc .ok{background:#0B1220;color:#fff}' +
    // Petits écrans (09/12/2026) : bandeau compact. 12/12/2026 : en HAUT de l'écran sur téléphone ;
    // posé en bas, il recouvrait le bouton « Voir mon logement » de la page démo (Safari iPhone, Android).
    '@media(max-width:640px){#mhk-cc{left:8px;right:8px;top:calc(8px + env(safe-area-inset-top,0px));bottom:auto;padding:12px 14px;font-size:12.5px;line-height:1.45;border-radius:12px}#mhk-cc b,#mhk-cc b+br{display:none}#mhk-cc .r{margin-top:8px}#mhk-cc button{padding:8px 10px;font-size:13px}}' +
    // Écran large (16/12/2026) : bandeau compact en bas à DROITE ; centré sur 560 px, il recouvrait
    // le bouton « Voir mon logement » de la page démo sur un portable de moins de 800 px de haut
    // (le formulaire est aligné à gauche).
    '@media(min-width:641px){#mhk-cc{left:auto;right:16px;max-width:360px;margin:0;padding:14px 16px;font-size:13px;line-height:1.5}#mhk-cc .r{margin-top:10px}#mhk-cc button{padding:9px 12px;font-size:13.5px}}' +
    '#mhk-cc-link{position:fixed;left:12px;bottom:10px;z-index:9998;font:400 12px "DM Sans",sans-serif;color:#4A5263;background:rgba(255,255,255,.85);border:1px solid #E6DFD2;padding:4px 10px;border-radius:999px;text-decoration:none}' +
    // Pas de lien « Cookies » pendant que le bandeau est affiché (12/12/2026).
    'body:has(#mhk-cc) #mhk-cc-link{display:none}';

  // Style injecté une seule fois, pour le bandeau comme pour le lien « Cookies »
  // (avant le 10/12/2026, le lien restait sans style une fois le choix fait).
  function style() {
    if (document.getElementById('mhk-cc-style')) return;
    var st = document.createElement('style'); st.id = 'mhk-cc-style'; st.textContent = css; document.head.appendChild(st);
  }

  function bandeau() {
    if (document.getElementById('mhk-cc')) return;
    style();
    var d = document.createElement('div'); d.id = 'mhk-cc'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Cookies');
    // 12/12/2026 : texte court, comme partout ailleurs (demande de Rayane). La finalité et le refus
    // restent au 1er niveau ; les partenaires (Meta, TikTok, LinkedIn, Google) sont nommés dans
    // « En savoir plus » (/privacy.html#cookies).
    d.innerHTML = '<b>Cookies</b><br>Nous utilisons des cookies pour mesurer nos publicités. Vous pouvez les refuser, le site fonctionne pareil. <a href="/privacy.html#cookies">En savoir plus</a>' +
      '<div class="r"><button class="no" type="button">Refuser</button><button class="ok" type="button">Accepter</button></div>';
    document.body.appendChild(d);
    d.querySelector('.no').onclick = function () { ecrire(false); d.remove(); };
    d.querySelector('.ok').onclick = function () { ecrire(true); d.remove(); chargerPixels(); };
  }

  function lien() {
    if (document.getElementById('mhk-cc-link')) return;
    style();
    var a = document.createElement('a'); a.id = 'mhk-cc-link'; a.href = '#'; a.textContent = 'Cookies';
    a.onclick = function (e) {
      e.preventDefault();
      // Retirer un accord déjà donné : on efface le choix et on recharge,
      // pour que les pixels déjà chargés disparaissent de la page.
      if (lire() === true) { try { localStorage.removeItem(KEY); } catch (x) {} location.reload(); return; }
      bandeau();
    };
    document.body.appendChild(a);
  }

  function demarrer() {
    var c = lire();
    if (c === true) chargerPixels();
    else if (c === null) bandeau();
    lien();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', demarrer); else demarrer();
})();
