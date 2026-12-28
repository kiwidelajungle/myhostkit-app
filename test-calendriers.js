/* « Vos calendriers Airbnb, Booking et Abritel se chevauchent-ils ? » (28/12/2026)
   Page /test-calendriers.

   1) Le visiteur colle 2 ou 3 liens iCal (export) du même logement.
   2) La fonction test-calendriers (serveur) les lit et ne renvoie que des
      dates : début, fin, type (« reservation » ou « ferme »). Les plateformes
      n'autorisent pas la lecture depuis un navigateur, d'où le serveur.
      Si la fonction ne répond pas (pas encore en ligne, panne), repli : le
      visiteur choisit les fichiers .ics téléchargés, lus ICI, rien n'est envoyé.
   3) Le calcul (analyser) est une fonction pure, testée avec node.
   4) Sous le résultat : « On relie vos annonces pour vous sous 24 h ouvrées » →
      website-lead (profil « Double réservation · on relie »), alerte à
      contact@. Rien n'est enregistré avant ce « oui ».
   Les liens iCal ne passent jamais dans une adresse : champs sans « name »,
   envoi en POST par fetch seulement. */
(function (racine) {
  'use strict';

  var NOMS = { airbnb: 'Airbnb', booking: 'Booking.com', abritel: 'Abritel / Vrbo' };
  var LONG = 60; // nuits : au-delà, « fermé longtemps » (fenêtre, saison), affiché mais pas compté

  /* ─── Dates (AAAA-MM-JJ, calcul en UTC) ─── */
  function ms(iso) { return Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)); }
  function iso(t) { return new Date(t).toISOString().slice(0, 10); }
  function ajouter(d, n) { return iso(ms(d) + n * 864e5); }
  function nuits(a, b) { return Math.round((ms(b) - ms(a)) / 864e5); }
  function dateParis(d) {
    try {
      var p = new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d);
      var g = function (t) { for (var i = 0; i < p.length; i++) if (p[i].type === t) return p[i].value; return ''; };
      return g('year') + '-' + g('month') + '-' + g('day');
    } catch (e) { return iso(d.getTime()); }
  }

  /* ─── Plateforme d'un lien iCal (même règle que le serveur) ─── */
  function hote(u) { return u.hostname.toLowerCase().replace(/^www\./, ''); }
  // Domaine exact (après « www. »), ou sous-domaine de langue d'Airbnb
  // (fr.airbnb.ch, nl.airbnb.be…) ; pas d'autre sous-domaine, pas de port.
  function estAirbnb(h) { return /^(?:[a-z]{2}\.)?airbnb\.(?:com|fr|be|ch|ca|de|es|it|pt|nl|at|ie|lu|dk|se|no|fi|pl|gr|cz|co\.uk|com\.au|co\.nz|mx|com\.mx|com\.br)$/.test(h); }
  function estAbritel(h) { return /^(?:abritel\.fr|vrbo\.com|homeaway\.(?:com|fr|co\.uk|es|de|it|pt|com\.au))$/.test(h); }
  function plateformeIcal(lien) {
    try {
      var u = new URL(lien), h = hote(u);
      if (u.protocol !== 'https:' || u.port !== '' || u.username || u.password) return null;
      if (estAirbnb(h) && /\/calendar\/ical\//.test(u.pathname)) return 'airbnb';
      if ((h === 'ical.booking.com' || h === 'admin.booking.com') && /(\/v1\/export|ical\.html)/.test(u.pathname)) return 'booking';
      if (estAbritel(h) && /\/icalendar\//.test(u.pathname)) return 'abritel';
      return null;
    } catch (e) { return null; }
  }
  // Lien collé qui n'est pas un export iCal : on dit lequel c'est.
  function diagnostic(lien) {
    var u;
    try { u = new URL(/^https?:\/\//i.test(lien) ? lien : 'https://' + lien); } catch (e) { return 'adresse'; }
    var h = hote(u);
    if (u.protocol !== 'https:') return 'https';
    if ((estAirbnb(h) && /\/rooms\//.test(u.pathname)) || h === 'abnb.me') return 'annonce_airbnb';
    if (/(^|\.)booking\.com$/.test(h) && /\/hotel\//.test(u.pathname)) return 'annonce_booking';
    if (estAbritel(h) && !/\/icalendar\//.test(u.pathname)) return 'annonce_abritel';
    if (/calendar\.google\.com$/.test(h)) return 'google';
    return 'inconnu';
  }
  // Lien public de l'annonce Airbnb, quand le lien iCal porte son numéro
  // (forme /calendar/ical/<numéro>.ics) : utile pour préparer le logement.
  function annonceAirbnb(lien) {
    var m = String(lien).match(/\/calendar\/ical\/(\d{5,})\.ics/);
    return m ? 'https://www.airbnb.fr/rooms/' + m[1] : '';
  }

  /* ─── Lecture d'un fichier .ics (repli, et tests) ─── */
  function deplier(brut) {
    var l = String(brut).replace(/^\uFEFF/, '').replace(/\r/g, '').split('\n'), out = [];
    for (var i = 0; i < l.length; i++) {
      if ((l[i].charAt(0) === ' ' || l[i].charAt(0) === '\t') && out.length) out[out.length - 1] += l[i].slice(1);
      else out.push(l[i]);
    }
    return out;
  }
  function dateIcs(v) {
    v = String(v).trim();
    var u = v.match(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/);
    if (u) return dateParis(new Date(Date.UTC(+u[1], +u[2] - 1, +u[3], +u[4], +u[5], +u[6])));
    var m = v.match(/^(\d{4})(\d{2})(\d{2})/);
    return m ? m[1] + '-' + m[2] + '-' + m[3] : null;
  }
  // Même règle que le serveur : Booking ne distingue rien (« CLOSED - Not
  // available ») ; Airbnb « Reserved » = réservation, « Not available » =
  // fermé. Abritel/Vrbo : libellés jamais vus sur un vrai export (un séjour
  // importé d'Airbnb pourrait y porter « Reserved ») : tout « fermé » tant
  // qu'un vrai export n'a pas été lu (relectures du 28/12/2026).
  function typeDe(p, resume) {
    var s = String(resume || '').toLowerCase();
    if (p === 'booking' || p === 'abritel') return 'ferme';
    if (/not available|blocked|closed|indisponible/.test(s)) return 'ferme';
    if (/reserved|réserv/.test(s)) return 'reservation';
    return 'ferme';
  }
  function lireIcs(brut, p, aujourdhui, fin) {
    var lignes = deplier(brut), ok = false;
    for (var k = 0; k < lignes.length; k++) if (lignes[k].trim().toUpperCase() === 'BEGIN:VCALENDAR') { ok = true; break; }
    if (!ok) return { plateforme: p, etat: 'illisible', evenements: [] };
    var ev = [], dans = false, cur = {};
    for (var i = 0; i < lignes.length; i++) {
      var l = lignes[i].trim();
      if (l === 'BEGIN:VEVENT') { dans = true; cur = {}; continue; }
      if (l === 'END:VEVENT') {
        if (dans && cur.DTSTART) {
          var d = dateIcs(cur.DTSTART), f = cur.DTEND ? dateIcs(cur.DTEND) : null;
          if (d) {
            if (!f || f <= d) f = ajouter(d, 1);
            if (f > aujourdhui && d < fin) ev.push({ debut: d, fin: f, type: typeDe(p, cur.SUMMARY) });
          }
        }
        dans = false; continue;
      }
      if (!dans) continue;
      var c = l.indexOf(':');
      if (c > 0) {
        var cle = l.slice(0, c).split(';')[0].toUpperCase();
        if (cle === 'DTSTART' || cle === 'DTEND' || cle === 'SUMMARY') cur[cle] = l.slice(c + 1);
      }
    }
    ev.sort(function (a, b) { return a.debut < b.debut ? -1 : a.debut > b.debut ? 1 : 0; });
    return { plateforme: p, etat: ev.length ? 'ok' : 'vide', evenements: ev };
  }

  /* ─── Calcul, nuit par nuit ───
     Une nuit d est prise si debut ≤ d < fin (le jour du départ n'est pas une nuit).
     - « Ouvertes ici, prises là-bas » : une nuit réservée ou fermée sur une
       plateforme et sans rien sur une autre.
     - « Chevauchements » : un séjour (réservation sûre) d'une plateforme
       recouvre, avec d'autres dates, un événement d'une autre plateforme.
       Deux événements aux mêmes dates = recopie probable (la synchronisation
       passe) : comptés à part, sans alerte. Un bloc qui recouvre exactement
       des événements accolés de l'autre plateforme (dates fusionnées) aussi.
       Réservation contre réservation = « certain » ; avec un « fermé »
       (Booking : occupé ou bloqué) = « à vérifier ».
     - Plus de 60 nuits : « fermé longtemps », affiché, jamais compté. */
  function analyser(flux, aujourdhui, fin) {
    var lus = [];
    for (var i = 0; i < flux.length; i++) if (flux[i].etat === 'ok' || flux[i].etat === 'vide') lus.push(flux[i]);
    var r = { comparable: lus.length >= 2, aujourdhui: aujourdhui, fin: fin, flux: flux, chevauchements: [], ouvertes: [], nuitsOuvertes: 0, recopies: 0, longs: [] };
    if (!r.comparable) return r;

    var N = nuits(aujourdhui, fin);
    var ev = lus.map(function (f) {
      return f.evenements.map(function (e) {
        var n = nuits(e.debut, e.fin);
        return { plateforme: f.plateforme, debut: e.debut, fin: e.fin, type: e.type, long: n > LONG };
      }).filter(function (e) { return e.fin > aujourdhui && e.debut < fin; });
    });
    ev.forEach(function (l) { l.forEach(function (e) { if (e.long) r.longs.push(e); }); });

    // Carte des nuits : R (réservation), F (fermé), L (fermé longtemps), O (ouvert)
    var carte = ev.map(function (l) {
      var c = []; for (var k = 0; k < N; k++) c.push('O');
      var rang = { O: 0, L: 1, F: 2, R: 3 };
      l.forEach(function (e) {
        var code = e.long ? 'L' : (e.type === 'reservation' ? 'R' : 'F');
        var a = Math.max(0, nuits(aujourdhui, e.debut)), b = Math.min(N, nuits(aujourdhui, e.fin));
        for (var k = a; k < b; k++) if (rang[code] > rang[c[k]]) c[k] = code;
      });
      return c;
    });

    // Ouvertes ici, prises là-bas : plages de nuits à la même « signature »
    var plage = null;
    for (var k = 0; k <= N; k++) {
      var sig = '', pris = [], ouverts = [];
      if (k < N) {
        for (var p = 0; p < lus.length; p++) {
          var v = carte[p][k];
          if (v === 'R' || v === 'F') pris.push({ plateforme: lus[p].plateforme, type: v === 'R' ? 'reservation' : 'ferme' });
          else if (v === 'O') ouverts.push(lus[p].plateforme);
        }
        if (pris.length && ouverts.length) sig = JSON.stringify([pris, ouverts]);
      }
      if (plage && sig !== plage.sig) {
        plage.fin = ajouter(aujourdhui, k);
        plage.nuits = nuits(plage.debut, plage.fin);
        r.nuitsOuvertes += plage.nuits;
        delete plage.sig;
        r.ouvertes.push(plage);
        plage = null;
      }
      if (sig && !plage) plage = { sig: sig, debut: ajouter(aujourdhui, k), pris: pris, ouverts: ouverts };
    }

    // x (d'une plateforme) recouvre exactement, sans trou, des événements des
    // AUTRES plateformes (un bloc fusionné peut recopier un séjour Airbnb et un
    // séjour Abritel accolés).
    function explique(x, autres) {
      var c = autres.filter(function (e) { return e.debut < x.fin && x.debut < e.fin; })
        .sort(function (a, b) { return a.debut < b.debut ? -1 : a.debut > b.debut ? 1 : 0; });
      if (!c.length || c[0].debut !== x.debut) return false;
      var bout = c[0].fin;
      for (var i = 1; i < c.length; i++) { if (c[i].debut > bout) return false; if (c[i].fin > bout) bout = c[i].fin; }
      return bout === x.fin;
    }
    function horsDe(k) { var t = []; for (var j = 0; j < ev.length; j++) if (j !== k) t = t.concat(ev[j]); return t; }
    for (var a = 0; a < ev.length; a++) {
      for (var b = a + 1; b < ev.length; b++) {
        ev[a].forEach(function (x) {
          if (x.long) return;
          ev[b].forEach(function (y) {
            if (y.long) return;
            var d = x.debut > y.debut ? x.debut : y.debut, f = x.fin < y.fin ? x.fin : y.fin;
            if (d >= f) return;
            var xR = x.type === 'reservation', yR = y.type === 'reservation';
            // Deux réservations sûres aux mêmes dates ne sont jamais une recopie.
            if (x.debut === y.debut && x.fin === y.fin && !(xR && yR)) { r.recopies++; return; }
            if (!xR && !yR) return;
            if (xR && !yR && explique(y, horsDe(b))) { r.recopies++; return; }
            if (yR && !xR && explique(x, horsDe(a))) { r.recopies++; return; }
            r.chevauchements.push({
              debut: d < aujourdhui ? aujourdhui : d, fin: f, nuits: nuits(d < aujourdhui ? aujourdhui : d, f),
              certain: xR && yR,
              a: { plateforme: x.plateforme, type: x.type, debut: x.debut, fin: x.fin },
              b: { plateforme: y.plateforme, type: y.type, debut: y.debut, fin: y.fin }
            });
          });
        });
      }
    }
    r.chevauchements.sort(function (m, n) { return m.debut < n.debut ? -1 : m.debut > n.debut ? 1 : 0; });
    return r;
  }

  // Résumé en une ligne pour la demande « on relie » (aucune date).
  function resume(r) {
    if (!r) return 'Test : non fait';
    if (!r.comparable) return 'Test : moins de 2 calendriers lisibles';
    var c = r.chevauchements.length, s = r.chevauchements.filter(function (x) { return x.certain; }).length;
    return 'Test : ' + c + ' chevauchement' + (c > 1 ? 's' : '') + (s ? ' (dont ' + s + ' certain' + (s > 1 ? 's' : '') + ')' : '') +
      ', ' + r.nuitsOuvertes + ' nuit' + (r.nuitsOuvertes > 1 ? 's' : '') + ' prise' + (r.nuitsOuvertes > 1 ? 's' : '') + ' sur un calendrier, absente' + (r.nuitsOuvertes > 1 ? 's' : '') + ' d\u2019un autre' +
      ', ' + r.recopies + ' recopie' + (r.recopies > 1 ? 's' : '') + ' aux mêmes dates';
  }

  var M = { plateformeIcal: plateformeIcal, diagnostic: diagnostic, annonceAirbnb: annonceAirbnb, lireIcs: lireIcs, analyser: analyser, resume: resume, ajouter: ajouter, dateParis: dateParis };
  if (typeof module !== 'undefined' && module.exports) { module.exports = M; return; }
  racine.MHKCal = M;
  if (typeof document === 'undefined') return;

  /* ═══════════ Page ═══════════ */
  var FN = 'https://illovwqvszjuasftwkxh.supabase.co/functions/v1/';
  var LIRE = FN + 'test-calendriers';
  var LEAD = FN + 'website-lead';
  var NB = '\u00a0';
  var $ = function (id) { return document.getElementById(id); };
  var form = $('tc-form');
  if (!form) return;
  var champs = Array.prototype.slice.call(document.querySelectorAll('.tc-champ'));
  var btn = $('tc-verifier'), msg = $('tc-msg'), res = $('tc-resultat');
  var dernier = null; // dernier résultat (pour la demande)
  var liensTestes = [];
  var modeFichiers = false;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function evenement(nom) { try { if (window.va) window.va('event', { name: nom }); } catch (e) {} }
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  function jourMois(d, annee) {
    var j = +d.slice(8, 10);
    return (j === 1 ? '1er' : j) + NB + MOIS[+d.slice(5, 7) - 1] + (annee ? NB + d.slice(0, 4) : '');
  }
  // « du 12 au 14 février 2027 » (arrivée → départ, comme sur les plateformes)
  function periode(d, f) {
    var memeAn = d.slice(0, 4) === f.slice(0, 4);
    if (memeAn && d.slice(5, 7) === f.slice(5, 7)) return 'du ' + (+d.slice(8, 10) === 1 ? '1er' : +d.slice(8, 10)) + ' au ' + jourMois(f, true);
    return 'du ' + jourMois(d, !memeAn) + ' au ' + jourMois(f, true);
  }
  function court(d) { return (+d.slice(8, 10)) + '/' + d.slice(5, 7); }
  function nN(n) { return n + NB + 'nuit' + (n > 1 ? 's' : ''); }
  function etatDe(p, type) {
    if (type === 'reservation') return 'réservé sur ' + NOMS[p];
    if (p === 'booking') return 'occupé ou bloqué sur ' + NOMS[p];
    return 'fermé sur ' + NOMS[p];
  }
  function liste(t) { return t.length < 2 ? t.join('') : t.slice(0, -1).join(', ') + ' et ' + t[t.length - 1]; }

  function erreurChamp(i, texte) {
    var c = champs[i], e = c.querySelector('.tc-err');
    e.textContent = texte || ''; e.hidden = !texte;
    c.querySelector('input[type=url]').setAttribute('aria-invalid', texte ? 'true' : 'false');
  }
  var DIAG = {
    adresse: 'Ce n\u2019est pas une adresse complète.',
    https: 'Le lien doit commencer par https://',
    annonce_airbnb: 'C\u2019est le lien de l\u2019annonce. Il faut celui du calendrier, qui contient «' + NB + '/calendar/ical/' + NB + '».',
    annonce_booking: 'C\u2019est le lien de l\u2019établissement. Il faut celui du calendrier (ical.booking.com).',
    annonce_abritel: 'Il faut le lien d\u2019export du calendrier, qui contient «' + NB + '/icalendar/' + NB + '».',
    google: 'Seuls les calendriers Airbnb, Booking.com et Abritel / Vrbo sont lus ici.',
    inconnu: 'Ce lien n\u2019est pas un export de calendrier Airbnb, Booking.com ou Abritel / Vrbo.'
  };

  function afficherMsg(texte, erreur) { msg.textContent = texte || ''; msg.className = 'tc-msg' + (erreur ? ' err' : ''); }

  function basculerFichiers() {
    modeFichiers = true;
    form.classList.add('fichiers');
    $('tc-repli').hidden = false;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (btn.disabled) return; // lecture déjà en cours
    afficherMsg('');
    var aLire = [], erreur = false;
    champs.forEach(function (c, i) {
      erreurChamp(i, '');
      var v = c.querySelector('input[type=url]').value.trim();
      var fic = c.querySelector('input[type=file]');
      if (modeFichiers && fic && fic.files && fic.files[0]) { aLire.push({ i: i, fichier: fic.files[0], plateforme: c.getAttribute('data-plateforme') }); return; }
      if (!v) return;
      if (!/^https?:\/\//i.test(v)) v = 'https://' + v;
      var p = plateformeIcal(v);
      if (!p) { erreurChamp(i, DIAG[diagnostic(v)]); erreur = true; return; }
      aLire.push({ i: i, url: v, plateforme: p });
    });
    if (erreur) { afficherMsg('Vérifiez le lien signalé.', true); return; }
    if (aLire.length < 2) { afficherMsg('Collez au moins 2 liens de calendrier du même logement.', true); return; }
    var vus = {};
    for (var k = 0; k < aLire.length; k++) {
      var pf = aLire[k].plateforme;
      if (vus[pf]) { erreurChamp(aLire[k].i, 'Deux liens ' + NOMS[pf] + '\u00a0: un seul par plateforme.'); afficherMsg('Un lien par plateforme.', true); return; }
      vus[pf] = 1;
    }
    // Mode fichiers : si des fichiers sont choisis, seuls eux sont lus (un lien
    // resté dans un champ sans fichier ne serait jamais lu).
    if (modeFichiers && aLire.some(function (x) { return x.fichier; })) {
      aLire = aLire.filter(function (x) { return x.fichier; });
      if (aLire.length < 2) { afficherMsg('Choisissez au moins 2 fichiers .ics.', true); return; }
    }
    liensTestes = aLire.filter(function (x) { return x.url; }).map(function (x) { return { plateforme: x.plateforme, url: x.url }; });

    btn.disabled = true; btn.textContent = 'Lecture des calendriers…';
    var aujourdhui = dateParis(new Date()), fin = ajouter(aujourdhui, 365);
    var fini = function () { btn.disabled = false; btn.textContent = 'Vérifier'; };

    if (aLire.some(function (x) { return x.fichier; })) {
      // Repli : fichiers lus dans le navigateur, rien n'est envoyé.
      Promise.all(aLire.map(function (x) {
        if (!x.fichier) return Promise.resolve({ plateforme: x.plateforme, etat: 'illisible', evenements: [] });
        return x.fichier.text().then(function (t) { return lireIcs(t.slice(0, 3000000), x.plateforme, aujourdhui, fin); });
      })).then(function (flux) { fini(); montrer(analyser(flux, aujourdhui, fin)); }, function () { fini(); afficherMsg('Fichier illisible.', true); });
      return;
    }

    var ctl = window.AbortController ? new AbortController() : null;
    var minuterie = setTimeout(function () { if (ctl) ctl.abort(); }, 30000);
    fetch(LIRE, {
      method: 'POST', signal: ctl ? ctl.signal : undefined,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ icals: aLire.map(function (x) { return { url: x.url }; }), website: $('tc-site').value })
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) { return { s: r.status, j: j }; });
    }).then(function (o) {
      clearTimeout(minuterie); fini();
      if (o.s === 200 && o.j && o.j.ok) {
        var r = analyser(o.j.flux, o.j.aujourdhui, o.j.fin); montrer(r);
        // Moins de 2 calendriers lisibles : on propose aussi les fichiers .ics.
        if (!r.comparable) { basculerFichiers(); afficherMsg('Vous pouvez aussi choisir les fichiers .ics téléchargés.', false); }
        return;
      }
      if (o.s === 429) { afficherMsg('Trop de vérifications depuis cette connexion. Réessayez dans une heure.', true); return; }
      if (o.s === 400 && o.j && typeof o.j.indice === 'number' && aLire[o.j.indice]) {
        erreurChamp(aLire[o.j.indice].i, o.j.error === 'ical' ? DIAG.inconnu : 'Un seul lien par plateforme.');
        afficherMsg('Vérifiez le lien signalé.', true); return;
      }
      basculerFichiers();
      afficherMsg('La lecture en ligne ne répond pas pour le moment. Choisissez les fichiers ci-dessous.', true);
    }).catch(function () {
      clearTimeout(minuterie); fini();
      basculerFichiers();
      afficherMsg('La lecture en ligne ne répond pas pour le moment. Choisissez les fichiers ci-dessous.', true);
    });
  });

  function montrer(r) {
    dernier = r;
    evenement('dr_test');
    var h = [];
    // État de chaque calendrier
    h.push('<ul class="tc-flux">');
    r.flux.forEach(function (f) {
      var n = f.evenements.length;
      var t = f.etat === 'ok' ? n + NB + 'période' + (n > 1 ? 's' : '') + ' prise' + (n > 1 ? 's' : '') + ' ou fermée' + (n > 1 ? 's' : '')
        : f.etat === 'vide' ? 'aucune date fermée sur ce calendrier'
        : f.etat === 'refuse' ? 'lien refusé par la plateforme (désactivé ou incomplet)'
        : 'lien illisible (vérifiez qu\u2019il est complet)';
      h.push('<li><b>' + NOMS[f.plateforme] + '</b>' + NB + ': ' + esc(t) + '</li>');
    });
    h.push('</ul>');

    if (!r.comparable) {
      h.push('<p class="tc-verdict">Il faut au moins 2 calendriers lisibles pour comparer.</p>');
    } else {
      var c = r.chevauchements.length, s = r.chevauchements.filter(function (x) { return x.certain; }).length;
      h.push('<div class="tc-chiffres">' +
        '<div><span class="n">' + c + '</span>chevauchement' + (c > 1 ? 's' : '') + ' à vérifier' + (s ? '<small>dont ' + s + ' entre deux réservations probables</small>' : '') + '</div>' +
        '<div><span class="n">' + r.nuitsOuvertes + '</span>nuit' + (r.nuitsOuvertes > 1 ? 's' : '') + ' prise' + (r.nuitsOuvertes > 1 ? 's' : '') + ' sur un calendrier, absente' + (r.nuitsOuvertes > 1 ? 's' : '') + ' d\u2019un autre</div>' +
        '<div><span class="n">' + r.recopies + '</span>recopie' + (r.recopies > 1 ? 's' : '') + ' aux mêmes dates<small>le plus souvent, la synchronisation qui passe</small></div>' +
        '</div>');
      h.push('<p class="tc-petit">Sur 12 mois, du ' + jourMois(r.aujourdhui, true) + ' au ' + jourMois(r.fin, true) + ', tels que les calendriers sont à cet instant.</p>');

      h.push('<h3>Chevauchements</h3>');
      if (!c) h.push('<p>Aucun séjour ne se chevauche sur ces calendriers en ce moment.</p>');
      else {
        h.push('<ul class="tc-liste">');
        r.chevauchements.slice(0, 40).forEach(function (x) {
          h.push('<li class="' + (x.certain ? 'certain' : '') + '"><b>' + periode(x.debut, x.fin) + '</b> (' + nN(x.nuits) + ')' +
            (x.certain ? '<span class="tag">Deux réservations probables</span>' : '<span class="tag doux">À vérifier</span>') +
            '<br>' + etatDe(x.a.plateforme, x.a.type) + ' du ' + court(x.a.debut) + ' au ' + court(x.a.fin) +
            ', ' + etatDe(x.b.plateforme, x.b.type) + ' du ' + court(x.b.debut) + ' au ' + court(x.b.fin) + '.</li>');
        });
        if (c > 40) h.push('<li>Et ' + (c - 40) + ' autres.</li>');
        h.push('</ul>');
      }

      h.push('<h3>Prises sur un calendrier, absentes d\u2019un autre</h3>');
      if (!r.ouvertes.length) h.push('<p>Aucune date prise sur un calendrier et absente d\u2019un autre en ce moment.</p>');
      else {
        h.push('<p class="tc-petit">«' + NB + 'Rien dans le calendrier' + NB + '»' + NB + ': le calendrier exporté de cette plateforme ne montre pas ces dates. Vérifiez sur la plateforme elle-même qu\u2019elles y sont bien fermées' + NB + ': certaines n\u2019exportent pas les dates importées d\u2019un autre calendrier.</p><ul class="tc-liste">');
        r.ouvertes.slice(0, 40).forEach(function (x) {
          h.push('<li><b>' + periode(x.debut, x.fin) + '</b> (' + nN(x.nuits) + ')<br>' +
            liste(x.pris.map(function (p) { return etatDe(p.plateforme, p.type); })) + ', rien dans le' + (x.ouverts.length > 1 ? 's calendriers ' : ' calendrier ') + liste(x.ouverts.map(function (p) { return NOMS[p]; })) + '.</li>');
        });
        if (r.ouvertes.length > 40) h.push('<li>Et ' + (r.ouvertes.length - 40) + ' autres périodes.</li>');
        h.push('</ul>');
      }
      if (r.longs.length) {
        h.push('<p class="tc-petit">Non compté' + (r.longs.length > 1 ? 's' : '') + ' (plus de 60' + NB + 'nuits d\u2019affilée, souvent une fenêtre de réservation ou une saison fermée)' + NB + ': ' +
          r.longs.map(function (x) { return etatDe(x.plateforme, x.type) + ' ' + periode(x.debut, x.fin); }).join(' ; ') + '.</p>');
      }
    }
    h.push('<details class="tc-lire"><summary>Comment lire ce résultat</summary><div>' +
      '<p><b>Booking.com</b> marque chaque date de son calendrier iCal «' + NB + 'CLOSED - Not available' + NB + '»' + NB + ': une réservation ou un simple blocage, impossible de les distinguer. D\u2019où «' + NB + 'occupé ou bloqué' + NB + '».</p>' +
      '<p><b>Abritel / Vrbo</b>' + NB + ': on ne distingue pas encore une réservation d\u2019un blocage dans son calendrier exporté. Tout y est compté «' + NB + 'fermé' + NB + '».</p>' +
      '<p><b>Airbnb</b> marque «' + NB + 'Not available' + NB + '» un blocage, un délai de préparation ou des dates importées d\u2019un autre calendrier. Une nuit fermée seule juste après un séjour est souvent un délai de préparation.</p>' +
      '<p>Un calendrier exporté ne montre pas tout' + NB + ': ni la durée minimale, ni les arrivées fermées, et pas toujours les dates importées d\u2019un autre calendrier. Une date absente d\u2019un calendrier n\u2019est donc pas forcément réservable' + NB + ': vérifiez-la sur la plateforme.</p>' +
      '<p>Ce test montre les calendriers à cet instant. Chaque plateforme relit les autres à son rythme (de quelques dizaines de minutes à plusieurs heures)' + NB + ': une date peut être prise entre deux lectures.</p>' +
      '</div></details>');
    res.innerHTML = h.join('');
    res.hidden = false;

    // Plateformes testées cochées dans la demande
    r.flux.forEach(function (f) { var b = document.querySelector('#tc-oui input[value="' + f.plateforme + '"]'); if (b) b.checked = true; });
    $('tc-joindre-l').hidden = !liensTestes.length;
    try { res.scrollIntoView({ block: 'start' }); } catch (e) { res.scrollIntoView(); }
  }

  /* ─── « Oui, reliez mes annonces » ─── */
  var oui = $('tc-oui');
  oui.addEventListener('submit', function (e) {
    e.preventDefault();
    if ($('tc-oui-btn').disabled) return; // envoi déjà en cours
    var m = $('tc-oui-msg'), b = $('tc-oui-btn');
    var prenom = $('tc-prenom').value.trim(), email = $('tc-email').value.trim();
    m.className = 'tc-msg'; m.textContent = '';
    if (prenom.length < 2) { m.className = 'tc-msg err'; m.textContent = 'Indiquez votre prénom.'; $('tc-prenom').focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { m.className = 'tc-msg err'; m.textContent = 'Indiquez une adresse e-mail valide.'; $('tc-email').focus(); return; }
    var pfs = Array.prototype.map.call(oui.querySelectorAll('input[type=checkbox][value]:checked'), function (x) { return NOMS[x.value]; });
    var liens = [];
    liensTestes.forEach(function (l) { var a = annonceAirbnb(l.url); if (a) liens.push(a); });
    if ($('tc-joindre').checked) liensTestes.forEach(function (l) { liens.push(l.url); });
    var lignes = [
      'Logements : ' + ($('tc-nb').value || 'non précisé'),
      'Plateformes : ' + (pfs.length ? pfs.join(', ') : 'non précisées'),
      resume(dernier),
      'Liens de calendrier joints : ' + ($('tc-joindre').checked && liensTestes.length ? 'oui' : 'non'),
      'Page : /test-calendriers'
    ];
    b.disabled = true; b.textContent = 'Envoi en cours…';
    var ctl = window.AbortController ? new AbortController() : null;
    var minuterie = setTimeout(function () { if (ctl) ctl.abort(); }, 20000);
    fetch(LEAD, {
      method: 'POST', signal: ctl ? ctl.signal : undefined,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        origine: window.mhkOrigineTexte || '',
        name: prenom.slice(0, 120), email: email, phone: '',
        profile: 'Double réservation · on relie',
        message: lignes.join('\n').slice(0, 3000),
        links: liens.join('\n'),
        website: $('tc-site2').value
      })
    }).then(function (r) {
      clearTimeout(minuterie);
      if (!r.ok) throw r.status;
      oui.hidden = true;
      var ok = $('tc-merci'); ok.hidden = false; try { ok.focus(); } catch (x) {}
      evenement('dr_oui');
      try { if (window.gtag) window.gtag('event', 'generate_lead', { method: 'test_calendriers' }); } catch (x) {}
      // Clé « relier » : sans effet tant que l'action de conversion n'existe pas dans Google Ads (consent.js).
      try { if (window.mhkConversion) window.mhkConversion('relier'); } catch (x) {}
    }).catch(function (s) {
      clearTimeout(minuterie);
      b.disabled = false; b.textContent = 'Oui, reliez mes annonces';
      m.className = 'tc-msg err';
      m.innerHTML = s === 429 ? 'Trop de demandes depuis cette connexion. Écrivez-nous à <a href="mailto:contact@myhostkit.com">contact@myhostkit.com</a>.'
        : 'L\u2019envoi n\u2019est pas passé. Réessayez, ou écrivez-nous à <a href="mailto:contact@myhostkit.com">contact@myhostkit.com</a>.';
    });
  });
})(this);
