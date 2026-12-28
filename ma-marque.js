/* /ma-marque (28/12/2026) : aperçu du logiciel au nom du partenaire.
   - Réglages lus dans l'adresse : ?nom=, ?couleur= (hexadécimal sans #),
     ?marque=<slug> (logo déjà chez nous dans /marques/<slug>.png),
     ?ref= ou ?utm_content= (référence de campagne, jointe à la demande).
   - Le logo choisi sur l'appareil n'est JAMAIS envoyé : le circuit des
     demandes (website-lead) n'accepte pas d'image ; on le demande par e-mail.
   - La demande d'activation passe par le circuit EXISTANT website-lead. */
(function () {
  'use strict';
  var LEAD_ENDPOINT = 'https://illovwqvszjuasftwkxh.supabase.co/functions/v1/website-lead';
  var $ = function (id) { return document.getElementById(id); };
  var q = new URLSearchParams(location.search);
  // Offre de lancement : valable pour une activation avant le 31/01/2027 inclus
  // (heure de Paris). Ensuite, la page retire l'offre d'elle-même.
  var OFFRE = Date.now() < Date.parse('2027-02-01T00:00:00+01:00');

  var etat = {
    nom: '',
    dk: '#1F3A5F',
    ac: '#78A6DA',
    couleurLibre: false,
    logo: null,        // URL d'aperçu (données locales ou /marques/<slug>.png)
    logoSource: '',    // 'fichier' | 'marques'
    logoFichier: '',
    slug: '',
    ref: ''
  };

  /* ── Couleurs : mêmes calculs que l'app (tenantTheme.js) ── */
  function rgb(hex) {
    var h = hex.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function hex(c) {
    return '#' + c.map(function (n) { var s = Math.max(0, Math.min(255, Math.round(n))).toString(16); return s.length === 1 ? '0' + s : s; }).join('').toUpperCase();
  }
  function lighten(h, a) { var c = rgb(h); return hex(c.map(function (n) { return n + (255 - n) * a; })); }
  function darken(h, a) { var c = rgb(h); return hex(c.map(function (n) { return n * (1 - a); })); }
  function lum(h) {
    var c = rgb(h).map(function (n) { n /= 255; return n <= 0.03928 ? n / 12.92 : Math.pow((n + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function rgba(h, a) { var c = rgb(h); return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  // Une seule couleur choisie : sombre -> elle fait le fond, l'accent en est
  // une version claire ; claire -> elle fait l'accent, le fond en est assombri.
  // L'accent est ensuite éclairci jusqu'à se lire sur le fond (4,5:1 minimum) :
  // ce sont ces deux couleurs qui partent dans la demande, donc dans l'app.
  function paire(c) {
    var p = lum(c) < 0.12 ? { dk: c.toUpperCase(), ac: lighten(c, 0.45) } : { dk: darken(c, 0.62), ac: c.toUpperCase() };
    for (var i = 0; i < 20 && ratio(p.ac, p.dk) < 4.5; i++) p.ac = lighten(p.ac, 0.12);
    return p;
  }

  function initiales(nom) {
    var mots = (nom || '').trim().split(/[\s'’-]+/).filter(Boolean);
    if (!mots.length) return 'VM';
    if (mots.length === 1) return mots[0].slice(0, 2).toUpperCase();
    return (mots[0][0] + mots[1][0]).toUpperCase();
  }
  function lettre(nom) { return ((nom || '').trim().charAt(0) || 'V').toUpperCase(); }
  function nomAffiche() { return etat.nom.trim() || 'Votre marque'; }

  /* ── Rendu ── */
  var dernierLogo = null;
  function appliquer() {
    var nom = nomAffiche();
    var vars = {
      '--dk': etat.dk,
      '--ac': etat.ac,
      '--mu': lighten(etat.dk, 0.5),
      '--acs': rgba(etat.ac, 0.14)
    };
    ['phones', 'aussi'].forEach(function (id) {
      var el = $(id);
      Object.keys(vars).forEach(function (k) { el.style.setProperty(k, vars[k]); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.js-bn'), function (el) { el.textContent = nom; });

    var prev = $('lgPrev');
    prev.style.background = etat.dk;
    var tuile = document.querySelector('.js-tuile');
    var sl = document.querySelector('.js-sl');
    if (etat.logo && etat.logo === dernierLogo) {
      // Même logo : les images sont déjà en place, rien à refaire.
    } else if (etat.logo) {
      prev.innerHTML = '';
      var im = new Image(); im.alt = ''; im.src = etat.logo; prev.appendChild(im);
      tuile.className = 'tuile img js-tuile'; tuile.innerHTML = ''; var i2 = new Image(); i2.alt = ''; i2.src = etat.logo; tuile.appendChild(i2);
      sl.className = 'sl-logo img js-sl'; sl.innerHTML = ''; var i3 = new Image(); i3.alt = ''; i3.src = etat.logo; sl.appendChild(i3);
    } else {
      prev.textContent = initiales(etat.nom);
      tuile.className = 'tuile js-tuile'; tuile.textContent = lettre(nom);
      sl.className = 'sl-logo js-sl'; sl.textContent = lettre(nom);
    }
    dernierLogo = etat.logo;
    $('lgSuppr').hidden = !etat.logo;
    $('lgAide').innerHTML = etat.logo && etat.logoSource === 'marques'
      ? 'Votre logo est déjà dans l\u2019aperçu. Vous pouvez en choisir un autre.'
      : 'Carré de préférence. Il reste sur votre appareil\u00a0: rien n\u2019est envoyé.';

    $('rcNom').textContent = nom;
    $('rcCoul').style.background = etat.dk;
    $('ckLogoWrap').hidden = !(etat.logo && etat.logoSource === 'fichier');
    var st = $('fStruct');
    if (!st.dataset.touche) st.value = etat.nom.trim();
  }

  /* ── Réglages ── */
  var champNom = $('mNom');
  champNom.addEventListener('input', function () { etat.nom = champNom.value.slice(0, 40); appliquer(); });

  var sws = Array.prototype.slice.call(document.querySelectorAll('.sw'));
  sws.forEach(function (b) {
    b.style.background = 'linear-gradient(135deg,' + b.dataset.dk + ' 58%,' + b.dataset.ac + ' 58%)';
    b.addEventListener('click', function () {
      etat.dk = b.dataset.dk; etat.ac = b.dataset.ac; etat.couleurLibre = false;
      sws.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      $('swLibre').classList.remove('on');
      appliquer();
    });
  });
  var libre = $('mCoul');
  function couleurLibre(c) {
    if (!/^#?[0-9a-fA-F]{6}$/.test(c)) return;
    if (c[0] !== '#') c = '#' + c;
    var p = paire(c);
    etat.dk = p.dk; etat.ac = p.ac; etat.couleurLibre = true;
    sws.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
    $('swLibre').classList.add('on');
    libre.value = c.toLowerCase();
    appliquer();
  }
  libre.addEventListener('input', function () { couleurLibre(libre.value); });

  /* ── Logo : lu sur l'appareil, réduit pour l'aperçu, jamais envoyé ── */
  var champLogo = $('mLogo');
  champLogo.addEventListener('change', function () {
    var f = champLogo.files && champLogo.files[0];
    if (!f) return;
    if (!/^image\//.test(f.type) || f.size > 8 * 1024 * 1024) {
      $('lgAide').textContent = 'Choisissez une image (PNG, JPEG, WebP ou SVG) de moins de 8 Mo.';
      champLogo.value = '';
      return;
    }
    var lecteur = new FileReader();
    lecteur.onload = function () {
      var brut = String(lecteur.result || '');
      var img = new Image();
      img.onload = function () {
        var url = brut;
        try {
          var max = 320, w = img.naturalWidth || max, h = img.naturalHeight || max;
          var k = Math.min(1, max / Math.max(w, h));
          var cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          url = cv.toDataURL('image/png');
        } catch (e) { url = brut; }
        etat.logo = url; etat.logoSource = 'fichier'; etat.logoFichier = f.name.slice(0, 80);
        appliquer();
      };
      img.onerror = function () { $('lgAide').textContent = 'Image illisible. Essayez un fichier PNG ou JPEG.'; };
      img.src = brut;
    };
    lecteur.readAsDataURL(f);
  });
  $('lgSuppr').addEventListener('click', function () {
    etat.logo = null; etat.logoSource = ''; etat.logoFichier = ''; champLogo.value = '';
    appliquer();
  });

  /* ── Onglets (téléphone) ── */
  var onglets = Array.prototype.slice.call(document.querySelectorAll('.ongl button'));
  onglets.forEach(function (b) {
    b.addEventListener('click', function () {
      onglets.forEach(function (x) { x.setAttribute('aria-selected', String(x === b)); });
      Array.prototype.forEach.call(document.querySelectorAll('.pw'), function (p) { p.classList.toggle('vis', p.dataset.v === b.dataset.v); });
    });
  });

  /* ── Date du jour, comme dans l'app (« Lundi 11 janvier », « lun. 11 janv. ») ── */
  try {
    var d = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
    d = d.charAt(0).toUpperCase() + d.slice(1);
    Array.prototype.forEach.call(document.querySelectorAll('.js-date'), function (el) { el.textContent = d; });
    var dc = new Date().toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
    Array.prototype.forEach.call(document.querySelectorAll('.js-date-c'), function (el) { el.textContent = dc; });
  } catch (e) {}

  /* ── Fin de l'offre de lancement : la page la retire d'elle-même ── */
  if (!OFFRE) {
    Array.prototype.forEach.call(document.querySelectorAll('.pill-offre,#offreEy,#rcOffre,.offre .sous'), function (el) { el.hidden = true; });
    $('offreTitre').textContent = 'Activer votre marque';
    $('offreTexte').textContent = 'Sans frais d\u2019entrée, sans minimum, sans engagement.';
    Array.prototype.forEach.call(document.querySelectorAll('.js-ouvrir'), function (b) { b.textContent = 'Activer ma marque'; });
  }

  /* ── Pack choisi dans le formulaire ── */
  $('fPack').addEventListener('change', function () {
    var v = this.value;
    $('rcPack').textContent = v === 'À conseiller' ? 'Pack à conseiller' : 'Pack ' + v;
  });

  /* ── Paramètres de l'adresse ── */
  var pNom = (q.get('nom') || '').replace(/[<>]/g, '').trim().slice(0, 40);
  if (pNom) { etat.nom = pNom; champNom.value = pNom; }
  etat.ref = (q.get('ref') || q.get('utm_content') || '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 60);
  var camp = (q.get('utm_campaign') || '').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 60);
  var pCoul = (q.get('couleur') || '').replace('#', '');
  if (/^[0-9a-fA-F]{6}$/.test(pCoul)) couleurLibre('#' + pCoul);
  var pSlug = (q.get('marque') || '').toLowerCase();
  if (/^[a-z0-9-]{2,40}$/.test(pSlug)) {
    var essai = new Image();
    essai.onload = function () {
      if (etat.logo) return; // un fichier choisi entre-temps a la priorité
      etat.slug = pSlug; etat.logo = '/marques/' + pSlug + '.png'; etat.logoSource = 'marques';
      appliquer();
    };
    essai.src = '/marques/' + pSlug + '.png';
  }
  appliquer();

  /* Mesure : vue de l'aperçu (événement Vercel, sans donnée personnelle) */
  function evenement(nom) {
    try { if (window.va) window.va('event', { name: nom, data: { ref: etat.ref || 'aucune' } }); } catch (e) {}
  }
  evenement('mb_apercu');

  /* ── Panier : ouverture du formulaire ── */
  var bloc = $('activer');
  Array.prototype.forEach.call(document.querySelectorAll('.js-ouvrir'), function (b) {
    b.addEventListener('click', function (e) {
      e.preventDefault();
      if (bloc.hidden) evenement('mb_panier');
      bloc.hidden = false;
      $('fStruct').value = $('fStruct').value || etat.nom.trim();
      // Sur téléphone, le bandeau cookies est en haut de l'écran : on se place dessous.
      var cc = document.getElementById('mhk-cc');
      var haut = cc && cc.offsetHeight && innerWidth <= 640 ? cc.getBoundingClientRect().bottom + 8 : 76;
      scrollTo(0, bloc.getBoundingClientRect().top + (window.scrollY || window.pageYOffset) - haut);
      try { $('fPrenom').focus({ preventScroll: true }); } catch (x) { $('fPrenom').focus(); }
    });
  });
  $('fStruct').addEventListener('input', function () { this.dataset.touche = '1'; });

  /* ── Envoi par le circuit des demandes (website-lead) ── */
  var form = $('mmForm'), btn = $('fBtn'), msg = $('fMsg');
  var LIBELLE = btn.textContent;
  function erreur(champ, texte) {
    msg.className = 'fmsg ko'; msg.textContent = texte;
    if (champ) { champ.setAttribute('aria-invalid', 'true'); champ.focus(); champ.addEventListener('input', function h() { champ.removeAttribute('aria-invalid'); champ.removeEventListener('input', h); }); }
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var prenom = $('fPrenom').value.trim();
    var email = $('fEmail').value.trim();
    var structure = $('fStruct').value.trim();
    if (prenom.length < 2) return erreur($('fPrenom'), 'Indiquez votre prénom.');
    if (!/^[^\s@,;<>()]+@[^\s@,;<>()]+\.[a-zA-Z]{2,}$/.test(email)) return erreur($('fEmail'), 'Indiquez un e-mail valide.');
    if (structure.length < 2) return erreur($('fStruct'), 'Indiquez le nom de votre structure.');

    var pack = $('fPack').value || 'Marque';
    var logoLigne;
    if (etat.logo && etat.logoSource === 'marques') logoLigne = 'déjà chez nous : /marques/' + etat.slug + '.png';
    else if (etat.logo) logoLigne = 'choisi dans l\u2019aperçu (' + (etat.logoFichier || 'image') + '), à demander par e-mail';
    else logoLigne = 'aucun (initiales)';

    var lignes = [
      'Activation : pack ' + pack + (OFFRE ? ' (offre 1er mois offert, avant le 31/01/2027)' : ''),
      'Nom de marque : ' + (etat.nom.trim() || structure + ' (repris de la structure)'),
      'Structure : ' + structure,
      'Couleur principale : ' + etat.dk + (etat.couleurLibre ? ' (couleur libre)' : ''),
      'Couleur d\u2019accent : ' + etat.ac,
      'Logo : ' + logoLigne,
      'Profil : ' + ($('fType').value || 'non précisé'),
      'Clients à équiper : ' + ($('fClients').value || 'non précisé'),
      'Réf. campagne : ' + (etat.ref || 'aucune') + (camp ? ' · campagne ' + camp : ''),
      'Page : /ma-marque'
    ];

    btn.disabled = true; btn.textContent = 'Envoi en cours…';
    msg.className = 'fmsg'; msg.textContent = '';
    // Délai maximal : sans réponse au bout de 20 s, on rend la main.
    var ctl = window.AbortController ? new AbortController() : null;
    var minuterie = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
    fetch(LEAD_ENDPOINT, {
      method: 'POST',
      signal: ctl ? ctl.signal : undefined,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        origine: window.mhkOrigineTexte || '',
        name: (prenom + ' · ' + structure).slice(0, 120),
        email: email,
        phone: '',
        profile: OFFRE ? 'Ma marque · 1er mois offert' : 'Ma marque · activation',
        message: lignes.join('\n').slice(0, 3000),
        links: '',
        website: $('fSite').value
      })
    }).then(function (r) {
      clearTimeout(minuterie);
      if (r.ok) {
        $('actForm').hidden = true;
        var m = $('merci'); m.hidden = false; try { m.focus(); } catch (x) {}
        evenement('mb_activer');
        try { if (window.gtag) window.gtag('event', 'generate_lead', { method: 'ma_marque' }); } catch (x) {}
        // Clé « marque » : sans effet tant que l'action de conversion n'existe pas
        // dans Google Ads (consent.js). Surtout pas « demande » (démo de logement).
        try { if (window.mhkConversion) window.mhkConversion('marque'); } catch (x) {}
      } else if (r.status === 429) {
        erreur(null, 'Trop de demandes envoyées. Réessayez dans une heure ou écrivez à contact@myhostkit.com.');
        btn.disabled = false; btn.textContent = LIBELLE;
      } else { throw new Error('http ' + r.status); }
    }).catch(function () {
      clearTimeout(minuterie);
      erreur(null, 'L\u2019envoi a échoué. Écrivez-nous directement\u00a0: contact@myhostkit.com');
      btn.disabled = false; btn.textContent = LIBELLE;
    });
  });
})();
