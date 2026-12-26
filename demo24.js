/* « Votre logement dans MyHostKit, tout de suite » (09/12/2026).
   Sur les pages d'arrivée (celles qui ont .hero-cta) : un lien sous le bouton
   d'essai et le formulaire ; ailleurs, dans #demo24-ici.
   Le formulaire appelle la fonction demo-instantanee en deux étapes :
   1) « code » : annonce lue (Airbnb) ou décrite (Booking, Abritel : nom, ville,
      pays, photos, lien Airbnb facultatif), iCal vérifié, code à 6 chiffres
      envoyé par e-mail (preuve que l'adresse est la sienne) ;
   2) « creer » : code vérifié → compte d'essai (14 jours), logement, iCal, et
      jeton d'accès à usage unique, lié à ce navigateur (cookie mhk_demo_jeton
      sur .myhostkit.com, son empreinte est rangée dans le compte) : on envoie
      le visiteur sur app.myhostkit.com/?…#acces=…, déjà connecté.
   Si l'annonce ne se lit pas (ou en cas de panne à l'étape 1), repli sur la
   démo préparée sous 24 h : website-lead, profil « Démo de mon logement »,
   tâche planifiée « demos-24h ». Le mot de passe ne part JAMAIS dans ce repli. */
(function () {
  try {
    var FN = 'https://illovwqvszjuasftwkxh.supabase.co/functions/v1/';
    var ENDPOINT = FN + 'website-lead';
    var INSTANT = FN + 'demo-instantanee';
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
      '.d24-lien{display:inline-block;margin:10px 0 22px;font-size:15px;color:var(--gold,#8A6A2E);text-decoration:underline;text-underline-offset:5px;text-decoration-color:rgba(199,164,104,.45)}' +
      '.d24{border:1px solid #E6DFD2;border-radius:18px;background:#fff;box-shadow:0 10px 30px rgba(11,18,32,.06);padding:clamp(22px,4vw,34px);margin:48px 0;scroll-margin-top:90px}' +
      '.d24 h2{margin:0 0 12px!important}' +
      '.d24 .d24-sous{margin:0 0 20px}' +
      '.d24 form{display:grid;grid-template-columns:1fr 1fr;gap:14px 16px}' +
      '.d24 label{display:flex;flex-direction:column;gap:6px;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:var(--t3,#5D6475)}' +
      '.d24 .d24-large{grid-column:1/-1}' +
      '.d24 input,.d24 select{font:inherit;font-size:16px;text-transform:none;letter-spacing:0;color:var(--t1,#1A2233);background:#FAF7F1;border:1px solid #CFC6B5;padding:13px 14px;border-radius:10px;width:100%;-webkit-appearance:none;appearance:none}' +
      '.d24 select{background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2712%27 height=%278%27%3E%3Cpath d=%27M1 1l5 5 5-5%27 stroke=%27%23C7A468%27 stroke-width=%271.5%27 fill=%27none%27/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 14px center;padding-right:38px}' +
      '.d24 input:focus,.d24 select:focus{outline:3px solid #C7A468;outline-offset:1px;border-color:#0B1220}' +
      '.d24 input[aria-invalid=true]{border-color:#B3412E}' +
      '.d24 .d24-pot{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}' +
      '.d24 button{grid-column:1/-1;justify-self:start;background:#0B1220;color:#fff;border:2px solid #0B1220;border-radius:12px;font-family:inherit;font-size:17px;font-weight:600;text-transform:none;letter-spacing:0;padding:15px 30px;cursor:pointer}' +
      '.d24 button[disabled]{opacity:.6;cursor:default}' +
      '.d24 .d24-note{grid-column:1/-1;font-size:13px!important;color:var(--t3,#5D6475)!important;margin:0!important;max-width:70ch}' +
      '.d24 .d24-msg{grid-column:1/-1;font-size:15px;margin:0}' +
      '.d24 .d24-msg.ok{color:#2F6B45}.d24 .d24-msg.ko{color:#A2412F}' +
      '.d24.d24-page{margin:28px 0 8px}.d24.d24-page h2,.d24.d24-page .d24-sous{display:none}' +
      '.d24 .d24-aide{font-size:12.5px;text-transform:none;letter-spacing:0;color:var(--t3,#5D6475)}' +
      '.d24 .d24-sup{display:none;grid-column:1/-1;grid-template-columns:1fr 1fr;gap:14px 16px;border-left:2px solid rgba(199,164,104,.4);padding-left:14px}' +
      '.d24 .d24-sup.vu{display:grid}' +
      '.d24 .d24-code{display:none}.d24 .d24-code.vu{display:flex}' +
      '.d24 .d24-code input{font-size:22px;letter-spacing:.3em;max-width:12em}' +
      '.d24 .d24-sup p{grid-column:1/-1;margin:0;font-size:14px;color:var(--t2,#4A5263)}' +
      '.d24 input[type=file]{padding:10px;font-size:14px}' +
      '.d24 .d24-msg a{color:#0B1220;font-weight:600}' +
      '.d24 .d24-autres{grid-column:1/-1;display:flex;flex-direction:column;gap:14px}' +
      '.d24 .d24-autre{display:grid;grid-template-columns:1fr 1fr auto;gap:10px 14px;align-items:end;border-left:2px solid rgba(199,164,104,.4);padding-left:14px}' +
      '.d24 button.d24-plus,.d24 button.d24-retirer{grid-column:auto;background:none;border:0;color:#0B1220;font-weight:600;text-transform:none;letter-spacing:0;font-size:15px;padding:6px 0;text-decoration:underline;text-underline-offset:5px}' +
      '.d24 button.d24-plus{grid-column:1/-1;justify-self:start}' +
      '.d24 button.d24-retirer{padding:13px 0;font-size:14px}' +
      '.d24 form.d24-etape0 .d24-apres,.d24 form.d24-etape0 .d24-sup,.d24 form.d24-etape0 .d24-code{display:none!important}' +
      '.d24 input[name=lien]{scroll-margin-top:90px}' +
      // Seconde porte (16/12/2026) : sans lien d'annonce, l'essai direct ; seulement à l'étape 0.
      '.d24 .d24-sanslien{grid-column:1/-1;margin:-4px 0 0!important;font-size:14px!important;color:var(--t3,#5D6475)!important}.d24 .d24-sanslien a{color:#0B1220;font-weight:600}.d24 form:not(.d24-etape0) .d24-sanslien{display:none}' +
      '.d24 .d24-apercu{scroll-margin-top:90px;grid-column:1/-1;display:grid;grid-template-columns:150px 1fr;gap:16px;align-items:center;background:#FAF7F1;border:1px solid #E6DFD2;border-radius:14px;padding:12px}' +
      '.d24 .d24-apercu[hidden]{display:none}' +
      '.d24 .d24-apercu img{width:150px;height:110px;object-fit:cover;border-radius:10px;display:block;background:#EFE8DC}' +
      '.d24 .d24-apercu.sans-photo{grid-template-columns:1fr}' +
      '.d24 .d24-apercu b{display:block;font-size:17px;color:var(--t1,#1A2233);font-weight:600;margin:0 0 4px}' +
      '.d24 .d24-apercu span{display:block;font-size:14px;color:var(--t2,#4A5263)}' +
      '.d24 .d24-apercu p{margin:8px 0 0;font-size:14.5px;color:#2F6B45}' +
      '.d24 button.d24-lienmail{grid-column:auto;margin-top:14px}.d24 .d24-ouverture{padding:6px 0}.d24 .d24-ouv-t{margin:0 0 6px;font-size:18px;font-weight:600;color:var(--t1,#1A2233)}.d24 .d24-ouv-s{margin:0;font-size:14.5px;color:var(--t2,#4A5263)}' +
      '@media(max-width:640px){.d24 .d24-apercu{grid-template-columns:1fr}.d24 .d24-apercu img{width:100%;height:180px}' +
      '}' +
      '@media(max-width:640px){.d24 form,.d24 .d24-sup,.d24 .d24-autre{grid-template-columns:1fr}.d24 button{justify-self:stretch}.d24 button.d24-plus,.d24 button.d24-retirer{justify-self:start}}';
    document.head.appendChild(css);

    // 1) Lien sous le bouton d'essai du haut de page
    if (!ici) {
    var lien = document.createElement('a');
    lien.className = 'd24-lien';
    lien.href = '#demo-logement';
    lien.textContent = 'Pas encore prêt ? Voyez d’abord votre logement dedans, en une minute →';
    hero.appendChild(lien);
    }

    // 2) Le bloc formulaire
    var PAYS = [['FR', 'France'], ['RE', 'La Réunion'], ['GP', 'Guadeloupe'], ['MQ', 'Martinique'], ['GF', 'Guyane'], ['YT', 'Mayotte'], ['PF', 'Polynésie française'], ['BE', 'Belgique'], ['LU', 'Luxembourg'], ['CH', 'Suisse'], ['IT', 'Italie'], ['HR', 'Croatie'], ['CA', 'Canada (Québec)'], ['BR', 'Brésil'], ['MA', 'Maroc'], ['TN', 'Tunisie']];
    var sec = document.createElement('section');
    sec.className = 'd24';
    sec.id = 'demo-logement';
    sec.innerHTML =
      '<h2>Votre logement dans MyHostKit, tout de suite</h2>' +
      '<p class="d24-sous">Collez le lien de votre annonce&nbsp;: en une minute, votre logement est dans MyHostKit (avec son nom et ses photos depuis Airbnb&nbsp;; depuis Booking ou Abritel, vous tapez son nom et sa ville), et vous êtes dedans. Vous voyez l’espace hôte, le suivi du ménage et l’accueil des voyageurs avec <b>votre</b> logement. C’est votre essai gratuit de 14 jours, sans carte, sans engagement.</p>' +
      // Le lien d'annonce d'abord : c'est ce que promettent l'accueil et les annonces.
      '<form novalidate class="d24-etape0">' +
      '<label class="d24-large">Lien de votre annonce (Airbnb, Booking ou Abritel)<input name="lien" type="url" inputmode="url" placeholder="https://www.airbnb.fr/rooms/…" maxlength="500" required></label>' +
      '<div class="d24-apercu" hidden aria-live="polite"></div>' +
      '<div class="d24-sup">' +
        '<p>Booking et Abritel ne laissent pas lire leurs annonces automatiquement. Dites-nous en deux mots, ou collez le lien Airbnb du même logement s’il y est.</p>' +
        '<label>Nom du logement<input name="nom" maxlength="100"></label>' +
        '<label>Ville<input name="ville" autocomplete="address-level2" maxlength="80"></label>' +
        '<label>Pays<select name="pays">' + PAYS.map(function (p) { return '<option value="' + p[0] + '">' + p[1] + '</option>'; }).join('') + '</select></label>' +
        '<label>Photos (facultatif, jusqu’à 6)<input name="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple></label>' +
        '<label class="d24-large">Même logement sur Airbnb ? (facultatif)<input name="airbnb" type="url" inputmode="url" placeholder="https://www.airbnb.fr/rooms/…" maxlength="500"></label>' +
      '</div>' +
      '<label class="d24-apres">Prénom<input name="prenom" autocomplete="given-name" maxlength="60" required></label>' +
      '<label class="d24-apres">E-mail<input name="email" type="email" autocomplete="email" maxlength="200" required></label>' +
      '<label class="d24-apres">Mot de passe (8 caractères minimum)<input name="mdp" type="password" autocomplete="new-password" minlength="8" maxlength="72" required></label>' +
      '<label class="d24-apres">Combien de logements gérez-vous ?<select name="nb"><option value="">Choisir</option><option>1</option><option>2 à 5</option><option>6 à 15</option><option>16 et plus</option></select></label>' +
      '<label class="d24-large d24-apres">Lien iCal de votre calendrier (facultatif)<input name="ical" type="url" inputmode="url" placeholder="https://…ics" maxlength="1000"><span class="d24-aide">Pour voir aussi vos vraies réservations. Il se trouve dans le calendrier de votre espace hôte, à l’option «&nbsp;exporter&nbsp;» ou «&nbsp;synchroniser&nbsp;» le calendrier.</span></label>' +
      '<div class="d24-autres d24-apres"><p class="d24-aide d24-autres-note" hidden>Annonces Airbnb : lues comme la première. Booking ou Abritel : créées avec un nom provisoire, à compléter dans l’app.</p></div>' +
      '<button type="button" class="d24-plus d24-apres">+ Ajouter un autre logement</button>' +
      '<label class="d24-large d24-code">Code reçu par e-mail<input name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}"><span class="d24-aide">On vient de vous l’envoyer. Il vérifie que l’adresse est bien la vôtre (pensez aux courriers indésirables).</span></label>' +
      '<div class="d24-pot" aria-hidden="true"><label>Site<input name="website" tabindex="-1" autocomplete="off"></label></div>' +
      '<button type="submit" class="d24-envoi">Voir mon logement</button>' +
      // Seconde porte : seulement sur la page démo (les articles ont déjà leurs boutons d'essai).
      (/^\/demo-de-mon-logement/.test(location.pathname) ? '<p class="d24-sanslien">Pas de lien sous la main&nbsp;? <a href="https://app.myhostkit.com/">Commencer l’essai gratuit</a></p>' : '') +
      '<p class="d24-msg" role="status" aria-live="polite"></p>' +
      '<p class="d24-note">On lit seulement la page publique de votre annonce. Aucune connexion à votre compte Airbnb, Booking ou Abritel, rien n’est modifié chez eux. <a href="/privacy">Confidentialité</a>.</p>' +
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
    var btn = sec.querySelector('button.d24-envoi');
    var sup = sec.querySelector('.d24-sup');
    var blocCode = sec.querySelector('.d24-code');
    var TXT = 'Créer ma démo', TXT_APERCU = btn.textContent;
    var boiteApercu = sec.querySelector('.d24-apercu');
    var attente = null;          // identifiant du code envoyé (étape 2)
    function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function dire(k, t, html) { msg.className = 'd24-msg ' + k; if (html) msg.innerHTML = t; else msg.textContent = t; }
    function erreur(champ, t) {
      dire('ko', t); champ.setAttribute('aria-invalid', 'true'); champ.focus();
      champ.addEventListener('input', function h() { champ.removeAttribute('aria-invalid'); champ.removeEventListener('input', h); });
    }
    function relacher(texte) { btn.disabled = false; btn.textContent = texte || (attente ? 'Valider le code' : form.classList.contains('d24-etape0') ? TXT_APERCU : TXT); }
    // Lien d'annonce publique : domaine et forme du chemin ; on repère les liens
    // de l'espace hôte (extranet Booking, tableau de bord Airbnb).
    function lienAnnonce(brut) {
      var u;
      try { u = new URL(brut); } catch (x) { return 'non'; }
      var h = u.hostname.toLowerCase().replace(/^www\./, ''), ch = u.pathname;
      if (/(^|\.)airbnb\.(com|fr|be|ch|ca|de|es|it|pt|nl|at|ie|lu|dk|se|no|fi|pl|gr|cz|co\.uk|com\.au|co\.nz|mx|com\.mx|com\.br)$/.test(h)) {
        if (/^\/(hosting|manage-your-space|multicalendar|users|account-settings|progress)/i.test(ch)) return 'hote';
        return /^\/(rooms\/(plus\/)?\d+|h\/[^\/]+|slink\/[^\/]+)/i.test(ch) ? 'ok' : 'non';
      }
      if (h === 'abnb.me') return ch.length > 1 ? 'ok' : 'non';
      if (/(^|\.)booking\.com$/.test(h)) {
        if (/^(admin|account|secure|partner|join)\./.test(h) || /extranet|hoteladmin/i.test(ch)) return 'hote';
        return /^\/(hotel\/[a-z]{2}\/[^\/]+|share-[^\/]+)/i.test(ch) ? 'ok' : 'non';
      }
      if (/(^|\.)(abritel\.fr|vrbo\.com|homeaway\.(com|fr|co\.uk|es|de|it|pt|com\.au))$/.test(h)) {
        if (/owner|dashboard|\/p\/|login|signin/i.test(ch) && !/\d{5,}/.test(ch)) return 'hote';
        return /\d{5,}/.test(ch) ? 'ok' : 'non';
      }
      return 'non';
    }
    // 12/12/2026 : sur téléphone, « Partager » copie souvent une phrase entière
    // (« Découvrez ce logement sur Airbnb : https://… ») ; on en garde le premier lien.
    function avecHttps(v) {
      v = (v || '').trim();
      var m = v.match(/https?:\/\/[^\s<>"'«»]+/i) || (/\s/.test(v) ? v.match(/(?:[a-z0-9-]+\.)*(?:airbnb|abnb|booking|abritel|vrbo|homeaway)\.[a-z.]{2,8}\/[^\s<>"'«»]*/i) : null);
      if (m) v = m[0].replace(/[).,;:!?]+$/, '');
      return v && !/^https?:\/\//i.test(v) ? 'https://' + v : v;
    }
    // 16/12/2026 : un lien de l'espace hôte Airbnb qui porte le numéro de l'annonce
    // (éditeur, calendrier, « manage-your-space »…) suffit : on en refait le lien
    // public /rooms/<numéro>. Sans numéro (profil, tableau de bord) : refus, comme avant.
    function depuisEspaceHote(url) {
      var u;
      try { u = new URL(url); } catch (x) { return url; }
      if (!/(^|\.)airbnb\.(com|fr|be|ch|ca|de|es|it|pt|nl|at|ie|lu|dk|se|no|fi|pl|gr|cz|co\.uk|com\.au|co\.nz|mx|com\.mx|com\.br)$/.test(u.hostname.toLowerCase())) return url;
      var ch = u.pathname, id = null, m;
      m = ch.match(/^\/(?:hosting\/listings?(?:\/editor)?|hosting\/(?:multi)?calendar|manage-your-space|manage-listing|multicalendar|calendar\/single)\/(\d{3,})(?:[\/?#]|$)/i);
      if (m) id = m[1];
      if (!id && (m = ch.match(/^\/rooms\/(\d{3,})\/(?:edit|manage)/i))) id = m[1];
      if (!id && /^\/(hosting|manage-your-space|manage-listing|multicalendar)(\/|$)/i.test(ch)) {
        id = u.searchParams.get('listing_id') || u.searchParams.get('listingId') || u.searchParams.get('listing');
        if (!/^\d{3,}$/.test(id || '')) id = null;
      }
      return id ? 'https://www.airbnb.fr/rooms/' + id : url;
    }
    // Lien d'annonce tel qu'on l'envoie : premier lien du texte collé, puis lien public.
    function lienPublic(v) { return depuisEspaceHote(avecHttps(v)); }
    function estAirbnb(url) { try { var h = new URL(url).hostname.toLowerCase(); return /(^|\.)airbnb\.(com|fr|be|ch|ca|de|es|it|pt|nl|at|ie|lu|dk|se|no|fi|pl|gr|cz|co\.uk|com\.au|co\.nz|mx|com\.mx|com\.br)$/.test(h) || h === 'abnb.me'; } catch (x) { return false; } }
    var PAYS_BOOKING = { fr: 'FR', re: 'RE', gp: 'GP', mq: 'MQ', gf: 'GF', yt: 'YT', pf: 'PF', be: 'BE', lu: 'LU', ch: 'CH', it: 'IT', hr: 'HR', ca: 'CA', br: 'BR', ma: 'MA', tn: 'TN' };
    // Booking / Abritel : on demande ce qu'on ne peut pas lire ; nom et pays pré-remplis depuis un lien Booking.
    function majSup() {
      var url = lienPublic(form.elements.lien.value);
      var autre = !!url && lienAnnonce(url) === 'ok' && !estAirbnb(url);
      sup.classList.toggle('vu', autre);
      if (!autre) return;
      var m = url.match(/booking\.com\/hotel\/([a-z]{2})\/([a-z0-9-]+?)(?:\.[a-z]{2}(?:-[a-z]{2})?)?\.html/i);
      if (m) {
        if (!form.elements.nom.value) { var n = m[2].replace(/-+/g, ' ').replace(/\s\d+$/, '').trim(); form.elements.nom.value = n.charAt(0).toUpperCase() + n.slice(1); }
        if (PAYS_BOOKING[m[1].toLowerCase()]) form.elements.pays.value = PAYS_BOOKING[m[1].toLowerCase()];
      }
    }
    form.elements.lien.addEventListener('input', majSup);
    form.elements.lien.addEventListener('change', majSup);
    // Texte de partage collé (« Regarde ce logement sur Airbnb !⏎https://… ») : le champ
    // (type url) retire les retours à la ligne et coupe à 500 caractères ; on prend donc
    // le texte brut au collage et on n'en garde que le premier lien.
    form.addEventListener('paste', function (e) {
      var c = e.target;
      if (!c || !(c.name === 'lien' || c.name === 'airbnb' || (c.classList && c.classList.contains('d24-autre-lien')))) return;
      var brut = (e.clipboardData && e.clipboardData.getData('text')) || '';
      if (!/\s/.test(brut.trim())) return;   // un lien seul : collage normal
      if (!/https?:\/\/\S|(airbnb|abnb|booking|abritel|vrbo|homeaway)\.[a-z.]{2,8}\//i.test(brut)) return;
      e.preventDefault();
      c.value = lienPublic(brut);
      c.dispatchEvent(new Event('input', { bubbles: true }));
    });
    // Autres logements : jusqu'à 4 de plus (5 en tout). Airbnb est lu comme le premier ;
    // Booking et Abritel sont créés avec un nom provisoire, à compléter dans l'app.
    var MAX_AUTRES = 4, boiteAutres = sec.querySelector('.d24-autres'), plus = sec.querySelector('.d24-plus');
    function lignesAutres() { return Array.prototype.slice.call(boiteAutres.querySelectorAll('.d24-autre')); }
    function renumeroter() {
      lignesAutres().forEach(function (l, i) {
        var n = 'Logement ' + (i + 2);
        l.querySelectorAll('.d24-num').forEach(function (s) { s.textContent = n; });
        l.querySelector('.d24-retirer').setAttribute('aria-label', 'Retirer le ' + n.toLowerCase());
      });
      plus.style.display = lignesAutres().length >= MAX_AUTRES ? 'none' : '';
      boiteAutres.querySelector('.d24-autres-note').hidden = !lignesAutres().length;
    }
    function retourEtape1() { if (btn.disabled) return; if (attente) { attente = null; blocCode.classList.remove('vu'); form.elements.code.value = ''; relacher(TXT); } }
    plus.addEventListener('click', function () {
      if (btn.disabled || lignesAutres().length >= MAX_AUTRES) return;
      var l = document.createElement('div');
      l.className = 'd24-autre';
      l.innerHTML =
        '<label><span><span class="d24-num"></span> : lien de l’annonce</span><input class="d24-autre-lien" type="url" inputmode="url" placeholder="https://www.airbnb.fr/rooms/…" maxlength="500"></label>' +
        '<label><span><span class="d24-num"></span> : lien iCal (facultatif)</span><input class="d24-autre-ical" type="url" inputmode="url" placeholder="https://…ics" maxlength="1000"></label>' +
        '<button type="button" class="d24-retirer">Retirer</button>';
      boiteAutres.appendChild(l);
      l.querySelector('.d24-retirer').addEventListener('click', function () { if (btn.disabled) return; l.remove(); renumeroter(); retourEtape1(); plus.focus(); });
      l.querySelectorAll('input').forEach(function (x) { x.addEventListener('input', retourEtape1); });
      renumeroter(); retourEtape1();
      l.querySelector('input').focus();
    });
    // Lien collé sur l'accueil (?lien=) : champ pré-rempli, puis retiré de l'adresse.
    // Lancé après l'essai d'invitation (plus bas) : un bouton de mail entre
    // d'abord directement dans la démo ; sinon, parcours habituel.
    var lienPre = '', depuisAccueil = false;
    try {
      var q = new URLSearchParams(location.search);
      lienPre = (q.get('lien') || '').trim();
      // Formulaire de l'accueil (champ caché d=accueil) : un lien collé par un
      // visiteur, jamais le bouton d'un mail déjà parti.
      depuisAccueil = q.get('d') === 'accueil';
      if (lienPre || q.has('d')) {
        q.delete('lien'); q.delete('d');
        history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q.toString() : '') + location.hash);
      }
    } catch (x) {}
    function parcoursLien(lireTout) {
      if (!lienPre) return;
      if (!form.elements.lien.value) { form.elements.lien.value = lienPre.slice(0, 500); majSup(); }
      if (!lireTout) return;
      setTimeout(function () {
        try { form.scrollIntoView({ block: 'start' }); } catch (x) {}
        apercu();
      }, 0);
    }
    form.elements.lien.addEventListener('input', function () { boiteApercu.hidden = true; boiteApercu.innerHTML = ''; });
    // Après l'envoi du code, changer une donnée renvoie à l'étape 1.
    ['prenom', 'email', 'mdp', 'lien', 'ical', 'nom', 'ville', 'pays', 'airbnb'].forEach(function (n) {
      form.elements[n].addEventListener('input', function () {
        if (attente) { attente = null; blocCode.classList.remove('vu'); form.elements.code.value = ''; relacher(TXT); }
      });
    });

    // Photos réduites dans le navigateur (1600 px, JPEG) : envoi léger.
    function reduire(fichier) {
      return new Promise(function (ok) {
        var img = new Image(), url = URL.createObjectURL(fichier);
        img.onload = function () {
          var k = Math.min(1, 1600 / Math.max(img.width, img.height));
          var c = document.createElement('canvas');
          c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          URL.revokeObjectURL(url);
          ok(c.toDataURL('image/jpeg', 0.82));
        };
        img.onerror = function () { URL.revokeObjectURL(url); ok(null); };
        img.src = url;
      });
    }
    function origine() {
      var o = window.mhkOrigine || {};
      return { os: o.s || 'direct', op: o.p || location.pathname, oc: location.pathname };
    }
    // Le jeton d'accès ne sert que dans CE navigateur : cookie aléatoire sur
    // .myhostkit.com (lu par app.myhostkit.com), dont l'empreinte part au serveur.
    function jetonNavigateur() {
      var b = new Uint8Array(32); crypto.getRandomValues(b);
      var j = Array.prototype.map.call(b, function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      var dom = /(^|\.)myhostkit\.com$/.test(location.hostname) ? '; domain=.myhostkit.com' : '';
      document.cookie = 'mhk_demo_jeton=' + j + '; Max-Age=1800; path=/; secure; samesite=lax' + dom;
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(j)).then(function (h) {
        return Array.prototype.map.call(new Uint8Array(h), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
      });
    }
    function versApp(params, fragment) {
      var o = origine(), q = [];
      for (var k in params) q.push(k + '=' + encodeURIComponent(params[k]));
      q.push('os=' + encodeURIComponent(o.os), 'op=' + encodeURIComponent(o.op), 'oc=' + encodeURIComponent(o.oc));
      return 'https://app.myhostkit.com/?' + q.join('&') + (fragment ? '#' + fragment : '');
    }
    function lienConnexion(texte) { return '<a href="' + esc(versApp({ connexion: '1' })) + '">' + texte + '</a>'; }
    // consent.js a déjà posé l'origine sur les liens de la page avant que ce
    // bloc n'existe : on la met ici (os=google-ads…), comme pour la connexion.
    try { sec.querySelector('.d24-sanslien a').href = versApp({}); } catch (x) {}

    // Repli : démo préparée à la main sous 24 h (jamais le mot de passe).
    function repli(prenom, email, url, raison) {
      var f = form.elements;
      var liens = [url, lienPublic(f.airbnb.value), avecHttps(f.ical.value)].concat(
        lignesAutres().map(function (l) { return [lienPublic(l.querySelector('.d24-autre-lien').value), avecHttps(l.querySelector('.d24-autre-ical').value)].filter(Boolean).join(' · iCal : '); })
      ).filter(Boolean).join('\n');
      btn.disabled = true; btn.textContent = 'Envoi en cours…';
      return fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          origine: window.mhkOrigineTexte || '',
          name: prenom, email: email, phone: '',
          profile: 'Démo de mon logement',
          message: 'Demande' + NB + ': démo avec mon logement sous 24' + NB + 'h (démo instantanée impossible' + NB + ': ' + raison + ')\nLogements gérés' + NB + ': ' + (f.nb.value || 'non précisé') +
            (f.nom.value ? '\nNom du logement' + NB + ': ' + f.nom.value : '') + (f.ville.value ? '\nVille' + NB + ': ' + f.ville.value : '') + '\nPage' + NB + ': ' + location.pathname,
          links: liens,
          website: f.website.value
        })
      }).then(function (r) {
        if (!r.ok) throw new Error('http ' + r.status);
        form.reset(); boiteApercu.hidden = true; boiteApercu.innerHTML = ''; lignesAutres().forEach(function (l) { l.remove(); }); renumeroter(); majSup(); attente = null; blocCode.classList.remove('vu');
        dire('ok', 'On n’a pas pu lire votre annonce automatiquement, ' + esc(prenom) + '. On prépare votre démo à la main&nbsp;: vous la recevez sous 24' + NB + 'h à ' + esc(email) + '. Pensez à regarder vos courriers indésirables.', true);
        btn.textContent = 'Demande envoyée';
        try { if (window.gtag) window.gtag('event', 'generate_lead', { method: 'demo_24h' }); } catch (x) {}
        try { if (window.mhkConversion) window.mhkConversion('demande'); } catch (x) {}
      }).catch(function () {
        dire('ko', 'L’envoi a échoué. Écrivez-nous directement' + NB + ': contact@myhostkit.com, avec le lien de votre annonce.');
        relacher();
      });
    }

    function appeler(corps, delai) {
      var ctrl = window.AbortController ? new AbortController() : null;
      var minuteur = ctrl ? setTimeout(function () { ctrl.abort(); }, delai) : null;
      return fetch(INSTANT, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(corps), signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) {
        if (minuteur) clearTimeout(minuteur);
        return r.json().catch(function () { return {}; }).then(function (d) { return { s: r.status, d: d || {} }; });
      });
    }

    // Erreurs de saisie communes aux deux étapes. Rend true si traitée.
    function erreurSaisie(err) {
      var f = form.elements;
      var M = {
        prenom: [f.prenom, 'Indiquez votre prénom.'],
        email: [f.email, 'Indiquez une adresse e-mail valide.'],
        mot_de_passe: [f.mdp, 'Choisissez un mot de passe de 8 à 72 caractères.'],
        lien: [f.lien, 'Collez le lien de l’annonce publique sur Airbnb, Booking ou Abritel.'],
        ical: [f.ical, 'Ce lien iCal n’est pas reconnu. Collez le lien d’export de votre calendrier Airbnb, Booking ou Abritel, ou laissez ce champ vide.'],
        ical_illisible: [f.ical, 'Ce lien iCal ne renvoie pas de calendrier. Vérifiez-le, ou laissez ce champ vide.'],
        lien_airbnb: [f.airbnb, 'Ce champ attend un lien d’annonce Airbnb.'],
        nom_logement: [f.nom, 'Indiquez le nom de votre logement.'],
        ville: [f.ville, 'Indiquez la ville du logement.'],
        photos: [f.photos, 'Une des photos n’a pas pu être lue. Choisissez des images JPEG, PNG ou WebP.'],
        trop_lourd: [f.photos, 'Les photos sont trop lourdes. Choisissez-en moins.']
      };
      if (!M[err]) return false;
      relacher(); erreur(M[err][0], M[err][1]); return true;
    }
    // Erreur sur un des autres logements (indice renvoyé par le serveur).
    function erreurAutre(d, autres) {
      var a = autres[d && d.indice];
      if (!a) return false;
      var T = {
        autre_lien: [a._champ, 'collez le lien de l’annonce publique sur Airbnb, Booking ou Abritel.'],
        autre_double: [a._champ, 'ce logement est déjà dans le formulaire.'],
        autre_ical_double: [a._ical, 'ce lien iCal est déjà utilisé pour un autre logement.'],
        autre_ical: [a._ical, 'ce lien iCal n’est pas reconnu (ou laissez-le vide).'],
        autre_illisible: [a._champ, 'on n’arrive pas à lire cette annonce. Retirez-la : vous l’ajouterez dans l’app.'],
        autre_ical_illisible: [a._ical, 'ce lien iCal ne renvoie pas de calendrier (ou laissez-le vide).']
      }[d.error];
      if (!T) return false;
      relacher(); erreur(T[0], 'Logement ' + a._n + ' : ' + T[1]); return true;
    }

    // ── Étape 0 (11/12/2026) : le lien seul. On montre le logement (nom, ville,
    //    1re photo) avant de demander quoi que ce soit ; rien n'est créé. Puis
    //    la suite du formulaire s'ouvre (prénom, e-mail, mot de passe, code).
    function lienVerifie(champ) {
      var url = lienPublic(champ.value), v = lienAnnonce(url);
      if (v === 'ok' && url !== champ.value.trim()) champ.value = url;
      if (v === 'hote') { erreur(champ, 'Ce lien est celui de votre espace hôte. Ouvrez votre annonce comme un voyageur (bouton « Partager » ou page publique) et collez son adresse.'); return null; }
      if (v !== 'ok') { erreur(champ, 'Collez le lien de l’annonce publique sur Airbnb, Booking ou Abritel (la page que voient les voyageurs).'); return null; }
      return url;
    }
    function ouvrirSuite(texte, cls) {
      form.classList.remove('d24-etape0');
      majSup();
      btn.disabled = false; btn.textContent = TXT;
      dire(cls || '', texte || '');
      var cible = sup.classList.contains('vu') ? form.elements.nom : form.elements.prenom;
      try { cible.focus({ preventScroll: true }); } catch (x) { cible.focus(); }
      try { boiteApercu.hidden ? form.elements.lien.scrollIntoView({ block: 'start' }) : boiteApercu.scrollIntoView({ block: 'start' }); } catch (x) {}
    }
    function carte(d) {
      var infos = [d.ville, d.type, d.capacite ? d.capacite + ' voyageurs' : '', d.chambres ? d.chambres + (d.chambres > 1 ? ' chambres' : ' chambre') : ''].filter(Boolean).map(esc).join(' · ');
      boiteApercu.hidden = false;
      boiteApercu.className = 'd24-apercu' + (d.photo ? '' : ' sans-photo');
      boiteApercu.innerHTML = (d.photo ? '<img src="' + esc(d.photo) + '" alt="" referrerpolicy="no-referrer" loading="eager">' : '') +
        '<div><b>' + esc(d.nom) + '</b>' + (infos ? '<span>' + infos + '</span>' : '') +
        '<p>Votre logement est prêt à entrer dans MyHostKit' + (d.photos > 1 ? ', avec ses ' + d.photos + ' photos' : '') + '. Créez votre accès pour le voir dans l’espace hôte, le planning du ménage et l’espace voyageur.</p></div>';
      var img = boiteApercu.querySelector('img');
      if (img) img.onerror = function () { img.remove(); boiteApercu.className = 'd24-apercu sans-photo'; };
      boiteApercu.hidden = false;
    }
    function apercu() {
      if (btn.disabled || !form.classList.contains('d24-etape0')) return;
      var url = lienVerifie(form.elements.lien);
      if (!url) return;
      form.elements.lien.removeAttribute('aria-invalid');
      btn.disabled = true; btn.textContent = 'Lecture de votre annonce…';
      dire('', 'On lit la page publique de votre annonce.');
      appeler({ etape: 'apercu', lien: url }, 35000).then(function (res) {
        var d = res.d;
        if (d.ok && d.lu && d.nom) { carte(d); return ouvrirSuite('Annonce trouvée : « ' + d.nom + ' ». Créez votre accès ci-dessous.', 'ok'); }
        if (d.ok) return ouvrirSuite('');            // Booking, Abritel : on décrit le logement ci-dessous
        if (d.error === 'lien') { relacher(TXT_APERCU); return erreur(form.elements.lien, 'Collez le lien de l’annonce publique sur Airbnb, Booking ou Abritel (la page que voient les voyageurs).'); }
        // Annonce non lue, trop d'essais, panne : la suite reste possible (installation ou démo sous 24 h).
        ouvrirSuite('On n’a pas pu afficher votre annonce tout de suite. Complétez la suite : on installe votre logement, ou on prépare votre démo à la main sous 24' + NB + 'h.');
      }).catch(function () {
        ouvrirSuite('On n’a pas pu afficher votre annonce tout de suite. Complétez la suite : on installe votre logement, ou on prépare votre démo à la main sous 24' + NB + 'h.');
      });
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (btn.disabled) return;
      if (form.classList.contains('d24-etape0')) return apercu();
      var f = form.elements;
      var prenom = f.prenom.value.trim(), email = f.email.value.trim(), mdp = f.mdp.value;
      var url = lienPublic(f.lien.value), ical = avecHttps(f.ical.value), bis = lienPublic(f.airbnb.value);
      if (prenom.length < 2) return erreur(f.prenom, 'Indiquez votre prénom.');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return erreur(f.email, 'Indiquez une adresse e-mail valide.');
      if (mdp.length < 8) return erreur(f.mdp, 'Choisissez un mot de passe d’au moins 8 caractères : il vous servira à revenir dans votre compte.');
      var verdict = lienAnnonce(url);
      if (verdict === 'hote') return erreur(f.lien, 'Ce lien est celui de votre espace hôte. Ouvrez votre annonce comme un voyageur (bouton « Partager » ou page publique) et collez son adresse.');
      if (verdict !== 'ok') return erreur(f.lien, 'Collez le lien de l’annonce publique sur Airbnb, Booking ou Abritel (la page que voient les voyageurs).');
      var autre = !estAirbnb(url);
      if (autre && bis && !estAirbnb(bis)) return erreur(f.airbnb, 'Ce champ attend un lien d’annonce Airbnb.');
      if (autre && !bis) {
        if (f.nom.value.trim().length < 2) return erreur(f.nom, 'Indiquez le nom de votre logement.');
        if (f.ville.value.trim().length < 2) return erreur(f.ville, 'Indiquez la ville du logement.');
      }
      var autres = [];
      var lignes = lignesAutres();
      for (var j = 0; j < lignes.length; j++) {
        var iL = lignes[j].querySelector('.d24-autre-lien'), iI = lignes[j].querySelector('.d24-autre-ical');
        var uL = lienPublic(iL.value), uI = avecHttps(iI.value);
        if (!uL && !uI) continue; // ligne vide : ignorée
        var vL = lienAnnonce(uL);
        if (vL === 'hote') return erreur(iL, 'Logement ' + (j + 2) + ' : ce lien est celui de votre espace hôte. Collez l’adresse de l’annonce publique.');
        if (vL !== 'ok') return erreur(iL, 'Logement ' + (j + 2) + ' : collez le lien de l’annonce publique sur Airbnb, Booking ou Abritel.');
        autres.push({ lien: uL, ical: uI, _champ: iL, _ical: iI, _n: j + 2 });
      }
      var code = (f.code.value || '').replace(/\D/g, '');
      if (attente && code.length !== 6) return erreur(f.code, 'Entrez le code à 6 chiffres reçu par e-mail.');
      var inv = form.querySelectorAll('[aria-invalid]'); for (var k = 0; k < inv.length; k++) inv[k].removeAttribute('aria-invalid');
      var o = origine();
      var corps = {
        prenom: prenom, email: email, mot_de_passe: mdp, lien: url, ical: ical, lien_airbnb: autre ? bis : '',
        // Nom et pays tapés seulement sans lien Airbnb (sinon on lit tout sur Airbnb).
        nom_logement: autre && !bis ? f.nom.value.trim() : '', ville: autre && !bis ? f.ville.value.trim() : '',
        pays: autre && !bis ? f.pays.value : '', logements: f.nb.value, website: f.website.value,
        os: o.os, op: o.op, oc: o.oc,
        autres: autres.map(function (a) { return { lien: a.lien, ical: a.ical }; })
      };

      // ── Étape 1 : vérification de l'annonce et envoi du code ──
      if (!attente) {
        btn.disabled = true; btn.textContent = 'Vérification…';
        dire('', 'On lit votre annonce et on vous envoie un code par e-mail.');
        corps.etape = 'code';
        appeler(corps, 45000 + 15000 * autres.length).then(function (res) {
          var d = res.d, err = d.error;
          if (d.ok && d.attente) {
            attente = d.attente;
            blocCode.classList.add('vu');
            relacher('Valider le code');
            var nbA = (d.autres && d.autres.length) || 0;
            dire('ok', (nbA ? 'Vos ' + (nbA + 1) + ' logements sont prêts à être installés' : 'Votre logement' + (d.nom ? ' « ' + d.nom + ' »' : '') + ' est prêt à être installé') + '. Entrez le code à 6 chiffres envoyé à ' + email + '.');
            f.code.focus();
            return;
          }
          if (res.s === 409 || err === 'deja_inscrit') { relacher(); return dire('ko', 'Un compte MyHostKit existe déjà avec cet e-mail. ' + lienConnexion('Connectez-vous') + ' (ou utilisez « mot de passe oublié »).', true); }
          if (erreurAutre(d, autres) || erreurSaisie(err)) return;
          if (err === 'plafond') { relacher(); return dire('ko', 'Trop d’essais depuis cette connexion. Réessayez dans une heure, ou écrivez-nous à contact@myhostkit.com avec le lien de votre annonce.'); }
          // Annonce illisible, pays non pris en charge, envoi du code impossible, trop
          // de demandes en même temps, panne : démo préparée sous 24 h (rien n'a été créé).
          return repli(prenom, email, url, err || ('http ' + res.s));
        }).catch(function () { repli(prenom, email, url, 'réseau à l’étape 1'); });
        return;
      }

      // ── Étape 2 : code vérifié → compte, logement, iCal, accès ──
      btn.disabled = true; btn.textContent = 'Création en cours…';
      dire('', 'On crée votre compte et on installe votre logement. Cela peut prendre jusqu’à une minute, restez sur cette page.');
      var fichiers = autre && !bis && f.photos.files ? Array.prototype.slice.call(f.photos.files, 0, 6) : [];
      Promise.all([jetonNavigateur(), Promise.all(fichiers.map(reduire))]).then(function (r) {
        corps.etape = 'creer'; corps.attente = attente; corps.code = code;
        corps.empreinte = r[0]; corps.photos = r[1].filter(Boolean);
        return appeler(corps, 150000 + 25000 * autres.length);
      }).then(function (res) {
        var d = res.d, err = d.error;
        if (d.ok) {
          attente = null;
          try { if (window.mhkConversion) window.mhkConversion('inscription'); } catch (x) {}
          try { if (window.gtag) window.gtag('event', 'sign_up', { method: 'demo_instantanee' }); } catch (x) {}
          if (d.acces) {
            dire('ok', d.logements > 1 ? 'C’est prêt : vos ' + d.logements + ' logements sont dans MyHostKit. On vous y emmène…' : d.logement ? 'C’est prêt' + (d.nom ? ' : « ' + d.nom + ' » est dans MyHostKit' : '') + '. On vous y emmène…' : 'Votre compte est prêt. On vous y emmène…');
            setTimeout(function () { location.href = versApp({}, 'acces=' + d.acces); }, 400);
          } else {
            dire('ok', 'Votre compte est prêt. ' + lienConnexion('Connectez-vous') + ' avec votre e-mail et le mot de passe choisi.', true);
            btn.textContent = 'Compte créé';
          }
          return;
        }
        if (err === 'code_faux') { relacher(); return erreur(f.code, 'Ce code ne correspond pas. Vérifiez le dernier e-mail reçu.'); }
        if (err === 'code_expire' || err === 'code') {
          attente = null; blocCode.classList.remove('vu'); f.code.value = ''; relacher(TXT);
          return dire('ko', 'Ce code a expiré ou a déjà servi. Cliquez sur « ' + TXT + ' » pour en recevoir un nouveau.');
        }
        if (res.s === 409 || err === 'deja_inscrit') { relacher(); return dire('ko', 'Un compte MyHostKit existe déjà avec cet e-mail. ' + lienConnexion('Connectez-vous') + '.', true); }
        if (erreurAutre(d, autres) || erreurSaisie(err)) return;
        // Trop de démos en même temps, annonce devenue illisible, compte refusé par la base : rien n'a été créé, démo sous 24 h.
        if (err === 'plafond_global' || err === 'annonce_illisible' || err === 'pays' || err === 'creation_impossible') return repli(prenom, email, url, err);
        relacher();
        dire('ko', 'Un souci technique nous a interrompus. Votre compte a peut-être été créé&nbsp;: ' + lienConnexion('essayez de vous connecter') + ' avec votre e-mail et le mot de passe choisi, sinon écrivez-nous à contact@myhostkit.com.', true);
      }).catch(function () {
        // Coupure ou délai dépassé : le compte a peut-être été créé, on ne relance pas de démo 24 h.
        relacher();
        dire('ko', 'La connexion a été interrompue. Votre compte a peut-être été créé&nbsp;: ' + lienConnexion('essayez de vous connecter') + ' avec votre e-mail et le mot de passe choisi, sinon écrivez-nous à contact@myhostkit.com.', true);
      });
    });

    // ── Invitation (13/12/2026) : le bouton d'un mail fait entrer DIRECTEMENT
    //    dans la démo, sans rien remplir. ?invitation=<jeton> (nouveaux mails),
    //    ou, pour les mails déjà partis : ?lien=<annonce Airbnb> (lots du 13/12)
    //    et ?utm_source=mail&utm_content=<slug> (mails villas).
    //    La fonction demo-instantanee (étape « invitation ») crée le compte au
    //    premier passage seulement et rend un accès à usage unique (cookie
    //    mhk_demo_jeton : fonctionnel, posé sans attendre le bandeau cookies,
    //    qui ne bloque rien). Pas d'invitation, expirée ou fermée : parcours
    //    habituel (aperçu + formulaire), inchangé.
    //    Clés anciennes (lien, utm) : jamais depuis le formulaire de l'accueil
    //    (d=accueil) ni depuis une page de myhostkit.com, jamais sur un clic
    //    d'annonce (gclid…), utm_content seulement avec utm_source=mail ; délai
    //    de garde court ; la fonction n'y répond jamais « compte existant ».
    //    Aucune conversion publicitaire n'est comptée ici (ce n'est pas un
    //    visiteur venu d'une annonce).
    // &vue=voyageur (2e bouton des mails, 19/12/2026) : l'app ouvre d'abord
    // l'espace voyageur de leur logement.
    var invJeton = '', invLien = '', invUtm = '', invVue = '';
    try {
      var qi = new URLSearchParams(location.search);
      invJeton = (qi.get('invitation') || '').trim().slice(0, 100);
      var interne = false;
      try { interne = !!document.referrer && /(^|\.)myhostkit\.com$/.test(new URL(document.referrer).hostname); } catch (x) {}
      var annonce = !!(qi.get('gclid') || qi.get('gbraid') || qi.get('wbraid') || qi.get('fbclid'));
      if (!invJeton && !depuisAccueil && !interne && !annonce && /^\/demo-de-mon-logement(\.html)?\/?$/.test(location.pathname)) {
        invLien = lienPre;
        if ((qi.get('utm_source') || '').toLowerCase() === 'mail') invUtm = (qi.get('utm_content') || '').trim().slice(0, 120);
      }
      if (invJeton) {
        // Le jeton ne reste ni dans l'adresse ni dans l'historique (il reste
        // en mémoire pour « Recevoir mon lien de connexion par e-mail »).
        if (qi.get('vue') === 'voyageur') invVue = '&vue=voyageur';
        qi.delete('invitation'); qi.delete('vue');
        history.replaceState(null, '', location.pathname + (qi.toString() ? '?' + qi.toString() : '') + location.hash);
      }
    } catch (x) {}
    var BTN_LIEN = 'Recevoir mon lien de connexion par e-mail';
    // Lien de connexion à l'adresse de l'invitation (étape « preuve_demande ») :
    // seulement avec le jeton du bouton, jamais une adresse tapée.
    function boutonLien(parent) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'd24-lienmail'; b.textContent = BTN_LIEN;
      var info = document.createElement('p'); info.className = 'd24-ouv-s'; info.setAttribute('role', 'status');
      b.addEventListener('click', function () {
        if (b.disabled) return;
        b.disabled = true; b.textContent = 'Envoi en cours…';
        appeler({ etape: 'preuve_demande', jeton: invJeton }, 20000).then(function (res) {
          if (res.d && res.d.ok) { b.remove(); info.textContent = 'Si cette démo est à votre nom, un lien de connexion vient de partir à l’adresse de l’invitation. Ouvrez-le depuis votre boîte mail (pensez aux courriers indésirables).'; return; }
          b.disabled = false; b.textContent = BTN_LIEN;
          info.textContent = res.s === 429 ? 'Plusieurs liens sont déjà partis. Ouvrez le dernier reçu, ou réessayez dans une heure.' : 'L’envoi n’a pas abouti. Réessayez dans un instant, ou écrivez-nous à contact@myhostkit.com.';
        }).catch(function () { b.disabled = false; b.textContent = BTN_LIEN; info.textContent = 'L’envoi n’a pas abouti. Réessayez dans un instant.'; });
      });
      parent.appendChild(b); parent.appendChild(info);
    }
    function essayerInvitation() {
      if (!invJeton && !invLien && !invUtm) return Promise.resolve(false);
      var att = document.createElement('div');
      att.className = 'd24-ouverture';
      att.setAttribute('role', 'status');
      att.innerHTML = '<p class="d24-ouv-t">Ouverture de votre démo…</p><p class="d24-ouv-s">On prépare votre accès, cela prend quelques secondes.</p>';
      var titre = att.querySelector('.d24-ouv-t'), sous = att.querySelector('.d24-ouv-s');
      // Jeton : écran d'attente tout de suite. Lien ou utm seuls : seulement
      // si la réponse tarde, pour ne pas faire clignoter l'écran d'attente.
      function montrer() { form.style.display = 'none'; if (!att.parentNode) sec.insertBefore(att, form); }
      var minuteurAtt = invJeton ? (montrer(), null) : setTimeout(montrer, 500);
      var o = origine();
      var debut = Date.now();
      function rendre() { if (minuteurAtt) clearTimeout(minuteurAtt); if (att.parentNode) att.parentNode.removeChild(att); form.style.display = ''; }
      // Avec un jeton, une panne ou un plafond ne renvoie PAS sur le formulaire
      // vide : message et bouton « Réessayer » (le visiteur n'a rien à coller).
      function bloquer(t1, t2) {
        if (minuteurAtt) clearTimeout(minuteurAtt);
        montrer();
        titre.textContent = t1; sous.textContent = t2;
        var r = document.createElement('button');
        r.type = 'button'; r.className = 'd24-lienmail'; r.textContent = 'Réessayer';
        // Le jeton a été retiré de l'adresse : on le remet (un simple
        // rechargement renvoyait sur le formulaire vide, corrigé le 26/12/2026).
        r.addEventListener('click', function () { location.replace(location.pathname + '?invitation=' + encodeURIComponent(invJeton) + invVue); });
        att.appendChild(r);
        return 'bloque';
      }
      function demander() {
        return jetonNavigateur().then(function (emp) {
          var corps = { etape: 'invitation', empreinte: emp, os: o.os, op: o.op, oc: o.oc };
          if (invJeton) corps.jeton = invJeton;
          else { if (invLien) corps.lien = avecHttps(invLien).slice(0, 600); if (invUtm) corps.utm = invUtm; }
          // Sans jeton (le plus souvent : pas d'invitation), on n'attend pas
          // longtemps avant le parcours habituel.
          return appeler(corps, invJeton ? 60000 : 8000);
        }).then(function (res) {
          var d = res.d || {};
          // Création en cours (autre onglet, lecture d'annonce longue) : on
          // réessaie pendant une minute environ.
          if (res.s === 409 && d.error === 'en_cours') {
            if (Date.now() - debut < 60000) return new Promise(function (ok) { setTimeout(ok, 4000); }).then(demander);
            if (invJeton) return bloquer('Votre démo se prépare encore…', 'Réessayez dans un instant.');
            rendre(); return false;
          }
          if (d.ok && d.acces) {
            location.replace(versApp({}, 'acces=' + d.acces + invVue));
            return true;
          }
          if (invJeton && (res.s === 429 || res.s === 503 || res.s >= 500)) {
            return bloquer('Ouverture momentanément impossible.',
              res.s === 429 ? 'Réessayez dans quelques minutes.' : 'Réessayez dans un instant, ou écrivez-nous à contact@myhostkit.com.');
          }
          if (invJeton && d.connexion) {
            // Démo déjà créée, bouton expiré ou fermé : lien de connexion par
            // e-mail (le seul qui ouvre une démo pas encore confirmée). Affiché
            // à la place de l'attente, sans le formulaire « collez votre
            // annonce » (26/12/2026).
            if (minuteurAtt) clearTimeout(minuteurAtt);
            montrer();
            titre.textContent = d.expiree ? 'Ce lien de démo a expiré, mais votre démo vous attend.' : 'Cette démo est déjà à votre nom.';
            sous.innerHTML = 'Recevez votre lien de connexion par e-mail, ou ' + lienConnexion('connectez-vous') + ' si vous avez choisi un mot de passe.';
            boutonLien(att);
            return 'bloque';
          }
          rendre();
          if (d.error === 'deja_inscrit') {
            // Adresse déjà inscrite par ailleurs (compte ordinaire) : connexion habituelle.
            dire('ko', 'Un compte MyHostKit existe déjà avec l’adresse de cette invitation. ' + lienConnexion('Connectez-vous') + ' (ou utilisez «' + NB + 'mot de passe oublié' + NB + '»).', true);
            return 'compte';
          }
          if (invJeton && (d.expiree || d.fermee)) dire('', 'Ce lien de démo a expiré. Collez le lien de votre annonce ci-dessous&nbsp;: votre logement s’ouvre dans MyHostKit en une minute.', true);
          return false;
        });
      }
      return demander().catch(function () {
        if (invJeton) return bloquer('Ouverture momentanément impossible.', 'Vérifiez votre connexion, puis réessayez.');
        rendre(); return false;
      });
    }
    essayerInvitation().then(function (r) {
      if (r === true || r === 'bloque') return;
      // Compte déjà existant : lien pré-rempli, sans relancer la lecture.
      parcoursLien(r !== 'compte');
    });
  } catch (e) {}
})();
