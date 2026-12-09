/* « Votre logement dans MyHostKit sous 24 h » (09/12/2026).
   Sur les pages d'arrivée (celles qui ont .hero-cta) : un lien sous le bouton
   d'essai, et un formulaire court (prénom, e-mail, lien d'annonce, nombre de
   logements) envoyé à website-lead avec le profil « Démo de mon logement ».
   La démo est fabriquée à partir de l'annonce publique (prospection/demos/
   demo-24h.sh) par la tâche planifiée « demos-24h », puis envoyée par mail. */
(function () {
  try {
    var ENDPOINT = 'https://illovwqvszjuasftwkxh.supabase.co/functions/v1/website-lead';
    var NB = ' ';
    var art = document.querySelector('article.art .wrap') || document.querySelector('article .wrap');
    var hero = document.querySelector('.hero-cta');
    // Page dédiée /demo-de-mon-logement (lien de l'accueil) : le formulaire va
    // dans #demo24-ici, sans le lien du haut ni le titre (la page a le sien).
    var ici = document.getElementById('demo24-ici');
    if (document.getElementById('demo-logement')) return;
    if (!ici && (!art || !hero)) return;

    var css = document.createElement('style');
    css.textContent =
      '.d24-lien{display:inline-block;margin-top:10px;font-size:15px;color:var(--gold,#C7A468);text-decoration:underline;text-underline-offset:5px;text-decoration-color:rgba(199,164,104,.45)}' +
      '.d24{border:1px solid rgba(199,164,104,.4);background:linear-gradient(120deg,rgba(199,164,104,.12),rgba(199,164,104,.03));padding:clamp(22px,4vw,34px);margin:48px 0;scroll-margin-top:90px}' +
      '.d24 h2{margin:0 0 12px!important}' +
      '.d24 .d24-sous{margin:0 0 20px}' +
      '.d24 form{display:grid;grid-template-columns:1fr 1fr;gap:14px 16px}' +
      '.d24 label{display:flex;flex-direction:column;gap:6px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--t3,rgba(242,237,225,.58))}' +
      '.d24 .d24-large{grid-column:1/-1}' +
      '.d24 input,.d24 select{font:inherit;font-size:16px;text-transform:none;letter-spacing:0;color:var(--t1,#F2EDE1);background:rgba(11,17,30,.55);border:1px solid rgba(242,237,225,.18);padding:13px 14px;border-radius:0;width:100%;-webkit-appearance:none;appearance:none}' +
      '.d24 select{background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%278%27%3E%3Cpath d=%27M1 1l5 5 5-5%27 stroke=%27%23C7A468%27 stroke-width=%271.5%27 fill=%27none%27/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 14px center;padding-right:38px}' +
      '.d24 input:focus,.d24 select:focus{outline:2px solid var(--gold,#C7A468);outline-offset:1px}' +
      '.d24 input[aria-invalid=true]{border-color:#E07A6A}' +
      '.d24 .d24-pot{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}' +
      '.d24 button{grid-column:1/-1;justify-self:start;background:var(--gold,#C7A468);color:#0B111E;border:1px solid var(--gold,#C7A468);font-family:inherit;font-size:13px;font-weight:400;text-transform:uppercase;letter-spacing:.14em;padding:17px 36px;cursor:pointer}' +
      '.d24 button[disabled]{opacity:.6;cursor:default}' +
      '.d24 .d24-note{grid-column:1/-1;font-size:13px!important;color:var(--t3,rgba(242,237,225,.58))!important;margin:0!important;max-width:70ch}' +
      '.d24 .d24-msg{grid-column:1/-1;font-size:15px;margin:0}' +
      '.d24 .d24-msg.ok{color:#9FD3A8}.d24 .d24-msg.ko{color:#E9A193}' +
      '.d24.d24-page{margin:28px 0 8px}.d24.d24-page h2,.d24.d24-page .d24-sous{display:none}' +
      '@media(max-width:640px){.d24 form{grid-template-columns:1fr}.d24 button{justify-self:stretch}}';
    document.head.appendChild(css);

    // 1) Lien sous le bouton d'essai du haut de page
    if (!ici) {
    var lien = document.createElement('a');
    lien.className = 'd24-lien';
    lien.href = '#demo-logement';
    lien.textContent = 'Pas encore prêt ? Recevez d’abord une démo avec votre propre logement →';
    hero.appendChild(lien);
    }

    // 2) Le bloc formulaire
    var sec = document.createElement('section');
    sec.className = 'd24';
    sec.id = 'demo-logement';
    sec.innerHTML =
      '<h2>Voyez d’abord votre logement dans MyHostKit</h2>' +
      '<p class="d24-sous">Pas encore prêt à créer un compte ? Envoyez-nous le lien de votre annonce. Sous 24 h, on vous envoie l’accès à une démo préparée avec <b>votre</b> logement : son nom, ses photos, et des réservations, des ménages et un livret d’accueil voyageur d’exemple. Vous voyez le logiciel comme si vous l’utilisiez déjà : l’espace hôte, le suivi du ménage et l’accueil des voyageurs. Gratuit, sans carte, sans engagement.</p>' +
      '<form novalidate>' +
      '<label>Prénom<input name="prenom" autocomplete="given-name" maxlength="60" required></label>' +
      '<label>E-mail<input name="email" type="email" autocomplete="email" maxlength="200" required></label>' +
      '<label class="d24-large">Lien de votre annonce (Airbnb, Booking ou Abritel)<input name="lien" type="url" inputmode="url" placeholder="https://www.airbnb.fr/rooms/…" maxlength="500" required></label>' +
      '<label class="d24-large">Combien de logements gérez-vous ?<select name="nb"><option value="">Choisir</option><option>1</option><option>2 à 5</option><option>6 à 15</option><option>16 et plus</option></select></label>' +
      '<div class="d24-pot" aria-hidden="true"><label>Site<input name="website" tabindex="-1" autocomplete="off"></label></div>' +
      '<button type="submit">Recevoir ma démo</button>' +
      '<p class="d24-msg" role="status" aria-live="polite"></p>' +
      '<p class="d24-note">On utilise seulement les informations publiques de votre annonce et votre e-mail, pour préparer la démo et vous l’envoyer. Aucune connexion à votre compte Airbnb, Booking ou Abritel. Si votre logement n\u2019est que sur Booking ou Abritel, on pourra vous demander quelques photos par e-mail. <a href="/privacy">Confidentialité</a>.</p>' +
      '</form>';

    if (ici) {
      sec.className += ' d24-page';
      ici.appendChild(sec);
    } else {
      // Assez haut pour être vu sans tout lire : avant le 2e intertitre de l'article.
      var h2s = art.querySelectorAll('h2');
      var avant = h2s.length > 1 ? h2s[1] : (art.querySelector('.cta') || null);
      if (avant && avant.parentNode) avant.parentNode.insertBefore(sec, avant); else art.appendChild(sec);
    }
    // Arrivée par un lien …#demo-logement : le bloc est ajouté après le
    // chargement, le navigateur n'a donc pas pu y descendre tout seul.
    if (location.hash === '#demo-logement') setTimeout(function () { sec.scrollIntoView(); }, 60);

    var form = sec.querySelector('form');
    var msg = sec.querySelector('.d24-msg');
    var btn = sec.querySelector('button');
    var TXT = btn.textContent;
    function dire(k, t) { msg.className = 'd24-msg ' + k; msg.textContent = t; }
    function erreur(champ, t) {
      dire('ko', t); champ.setAttribute('aria-invalid', 'true'); champ.focus();
      champ.addEventListener('input', function h() { champ.removeAttribute('aria-invalid'); champ.removeEventListener('input', h); });
    }
    // Lien d'annonce publique (09/12/2026, après relecture) : on vérifie le
    // domaine et la forme du chemin, et on repère les liens de l'espace hôte
    // (extranet Booking, tableau de bord Airbnb), inutilisables sans connexion.
    function lienAnnonce(brut) {
      var u;
      try { u = new URL(brut); } catch (x) { return 'non'; }
      var h = u.hostname.toLowerCase().replace(/^www\./, ''), ch = u.pathname;
      if (/(^|\.)airbnb\.[a-z.]+$/.test(h)) {
        if (/^\/(hosting|manage-your-space|multicalendar|users|account-settings|progress)/i.test(ch)) return 'hote';
        return /^\/(rooms\/(plus\/)?\d+|h\/[^\/]+|slink\/[^\/]+)/i.test(ch) ? 'ok' : 'non';
      }
      if (h === 'abnb.me') return ch.length > 1 ? 'ok' : 'non';
      if (/(^|\.)booking\.com$/.test(h)) {
        if (/^(admin|account|secure|partner|join)\./.test(h) || /extranet|hoteladmin/i.test(ch)) return 'hote';
        return /^\/(hotel\/[a-z]{2}\/[^\/]+|share-[^\/]+)/i.test(ch) ? 'ok' : 'non';
      }
      if (/(^|\.)(abritel\.fr|vrbo\.com|homeaway\.[a-z.]+)$/.test(h)) {
        if (/owner|dashboard|\/p\/|login|signin/i.test(ch) && !/\d{5,}/.test(ch)) return 'hote';
        return /\d{5,}/.test(ch) ? 'ok' : 'non';
      }
      return 'non';
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var f = form.elements;
      var prenom = f.prenom.value.trim(), email = f.email.value.trim(), url = f.lien.value.trim();
      if (prenom.length < 2) return erreur(f.prenom, 'Indiquez votre prénom.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return erreur(f.email, 'Indiquez une adresse e-mail valide.');
      if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
      var verdict = lienAnnonce(url);
      if (verdict === 'hote') return erreur(f.lien, 'Ce lien est celui de votre espace hôte. Ouvrez votre annonce comme un voyageur (bouton «\u00a0Partager\u00a0» ou page publique) et collez son adresse.');
      if (verdict !== 'ok') return erreur(f.lien, 'Collez le lien de l\u2019annonce publique sur Airbnb, Booking ou Abritel (la page que voient les voyageurs).');
      var inv = form.querySelectorAll('[aria-invalid]'); for (var k = 0; k < inv.length; k++) inv[k].removeAttribute('aria-invalid');
      btn.disabled = true; btn.textContent = 'Envoi en cours…'; dire('', '');
      fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origine: window.mhkOrigineTexte || '',
          name: prenom, email: email, phone: '',
          profile: 'Démo de mon logement',
          message: 'Demande' + NB + ': démo avec mon logement sous 24' + NB + 'h\nLogements gérés' + NB + ': ' + (f.nb.value || 'non précisé') + '\nPage' + NB + ': ' + location.pathname,
          links: url,
          website: f.website.value
        })
      }).then(function (r) {
        if (r.ok) {
          form.reset();
          dire('ok', 'C’est noté, ' + prenom + '. Vous recevrez l’accès à votre démo sous 24' + NB + 'h à ' + email + '. Pensez à regarder vos courriers indésirables.');
          btn.textContent = 'Demande envoyée';
          try { if (window.gtag) window.gtag('event', 'generate_lead', { method: 'demo_24h' }); } catch (x) {}
          try { if (window.mhkConversion) window.mhkConversion('demande'); } catch (x) {}
        } else if (r.status === 429) {
          dire('ko', 'Trop de demandes depuis cette connexion. Réessayez dans une heure ou écrivez à contact@myhostkit.com.');
          btn.disabled = false; btn.textContent = TXT;
        } else { throw new Error('http ' + r.status); }
      }).catch(function () {
        dire('ko', 'L’envoi a échoué. Écrivez-nous directement' + NB + ': contact@myhostkit.com, avec le lien de votre annonce.');
        btn.disabled = false; btn.textContent = TXT;
      });
    });
  } catch (e) {}
})();
