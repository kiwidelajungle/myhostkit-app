// Agrandir une capture d'écran : tout lien <a class="zoom" href="image.jpg"> ouvre l'image
// entière dans une fenêtre, sans quitter la page. Sans JavaScript, le lien ouvre l'image seule.
// Rien ne bouge tout seul : la fenêtre ne s'ouvre et ne change d'image que sur un clic ou une touche.
(function () {
  var liens = [].slice.call(document.querySelectorAll('a.zoom'));
  if (!liens.length || typeof HTMLDialogElement !== 'function') return;

  var css = document.createElement('style');
  css.textContent =
    '.zoom-fen{border:0;padding:0;margin:auto;background:transparent;width:fit-content;max-width:96vw;max-height:96vh;overflow:visible}' +
    '.zoom-fen::backdrop{background:rgba(11,18,32,.78)}' +
    '.zoom-fen figure{margin:0;background:#fff;border-radius:16px;overflow:hidden;box-shadow:0 20px 60px rgba(0,0,0,.35)}' +
    '.zoom-fen .vue{line-height:0;background:#0B1220}' +
    '.zoom-fen img{display:block;width:auto;height:auto;max-width:min(1200px,94vw);max-height:calc(94vh - 80px)}' +
    '.zoom-fen figcaption{display:flex;align-items:center;gap:12px;padding:14px 16px;font:500 16px/1.4 "DM Sans",system-ui,sans-serif;color:#1A2233}' +
    '.zoom-fen figcaption span{flex:1;min-width:12em}' +
    '.zoom-fen .astuce{display:none}' +
    '.zoom-fen button{font:600 15px "DM Sans",system-ui,sans-serif;color:#0B1220;background:#fff;border:2px solid #0B1220;border-radius:10px;padding:8px 14px;cursor:pointer;white-space:nowrap}' +
    '.zoom-fen button:hover{background:#F3EEE4}' +
    '.zoom-fen .fermer{background:#0B1220;color:#fff}' +
    '.zoom-fen .fermer:hover{background:#1E2A44}' +
    // Téléphone : la capture garde une taille lisible et se parcourt en la faisant glisser.
    '@media(max-width:700px){.zoom-fen{width:100vw;max-width:100vw}.zoom-fen figure{border-radius:12px}' +
    '.zoom-fen .vue{overflow-x:auto;-webkit-overflow-scrolling:touch}' +
    '.zoom-fen img{width:820px;max-width:none;max-height:none}' +
    '.zoom-fen .astuce{display:block;padding:10px 16px 0;font:500 14px/1.4 "DM Sans",system-ui,sans-serif;color:#4A5263}' +
    '.zoom-fen figcaption{flex-wrap:wrap;font-size:15px;padding-top:8px}.zoom-fen figcaption span{flex-basis:100%}.zoom-fen button{flex:1}}';
  document.head.appendChild(css);

  var fen = document.createElement('dialog');
  fen.className = 'zoom-fen';
  fen.setAttribute('aria-label', "Capture d'écran agrandie");
  fen.innerHTML =
    '<figure><div class="vue"><img alt=""></div><p class="astuce">Faites glisser la capture pour la voir en entier.</p><figcaption><span></span>' +
    '<button type="button" class="prec" aria-label="Capture précédente">‹ Précédente</button>' +
    '<button type="button" class="suiv" aria-label="Capture suivante">Suivante ›</button>' +
    '<button type="button" class="fermer">Fermer ✕</button></figcaption></figure>';
  document.body.appendChild(fen);

  var img = fen.querySelector('img'), legende = fen.querySelector('figcaption span');
  var prec = fen.querySelector('.prec'), suiv = fen.querySelector('.suiv');
  var i = 0;
  if (liens.length < 2) { prec.hidden = true; suiv.hidden = true; }

  function montrer(n) {
    i = (n + liens.length) % liens.length;
    var a = liens[i], vignette = a.querySelector('img');
    img.src = a.href;
    fen.querySelector('.vue').scrollLeft = 0;
    img.alt = vignette ? vignette.alt : '';
    legende.textContent = a.getAttribute('data-legende') || img.alt;
  }
  function fermer() { fen.close(); }

  liens.forEach(function (a, n) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button === 1) return; // nouvel onglet : laisser faire
      e.preventDefault();
      montrer(n);
      fen.showModal();
      document.documentElement.style.overflow = 'hidden';
    });
  });
  fen.addEventListener('close', function () { document.documentElement.style.overflow = ''; if (liens[i]) liens[i].focus(); });
  prec.addEventListener('click', function () { montrer(i - 1); });
  suiv.addEventListener('click', function () { montrer(i + 1); });
  fen.querySelector('.fermer').addEventListener('click', fermer);
  // Clic en dehors de l'image : fermer.
  fen.addEventListener('click', function (e) { if (e.target === fen) fermer(); });
  fen.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') { e.preventDefault(); montrer(i - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); montrer(i + 1); }
  });
})();
