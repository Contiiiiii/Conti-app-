/* Barre "Mes apps" commune à toutes les pages.
   Pour changer l'ordre ou le nom d'un onglet, modifie seulement la liste ci-dessous : toutes les pages suivent. */
(function () {
  var TABS = [
    ['./', 'Budget', ['', 'index.html']],
    ['tracker.html', 'Tracker', ['tracker.html']],
    ['objectifs.html', 'Objectifs', ['objectifs.html']],
    ['coran.html', 'Plan de lecture', ['coran.html']],
    ['calculateur.html', 'Calculateur d\'intérêts', ['calculateur.html']],
    ['salaire.html', 'Années de salaire', ['salaire.html']],
    ['salaire-epargne.html', 'Salaire et épargne', ['salaire-epargne.html']],
    ['solo-mining.html', 'Solo mining', ['solo-mining.html']],
    ['convertisseur.html', 'Convertisseur', ['convertisseur.html']]
  ];
  var file = (location.pathname.split('/').pop() || '');
  var css = document.createElement('style');
  css.textContent =
    '.mesapps{position:relative;z-index:5;box-sizing:border-box;font-family:Inter,system-ui,sans-serif;font-size:14px;line-height:20px}' +
    '.mesapps .in{display:flex;flex-wrap:wrap;gap:8px;max-width:1200px;margin:0 auto;padding:12px 16px 0;box-sizing:border-box}' +
    '.mesapps a{min-height:44px;display:inline-flex;align-items:center;padding:0 16px;box-sizing:border-box;border-radius:12px;border:1px solid #2A2740;background:#15141F;color:#5EEAD4;text-decoration:none;font-weight:400;transition:background .16s,border-color .16s}' +
    '.mesapps a:hover{background:#1E1B2E}' +
    '.mesapps a:focus-visible{outline:none;border-color:#6D4AFF;box-shadow:0 0 0 3px #6D4AFF40}' +
    '.mesapps a.on{border-color:#6D4AFF;background:#1E1B2E}';
  document.head.appendChild(css);
  var nav = document.createElement('nav');
  nav.className = 'mesapps';
  nav.setAttribute('aria-label', 'Mes apps');
  nav.innerHTML = '<div class="in">' + TABS.map(function (t) {
    var on = t[2].indexOf(file) !== -1;
    return '<a href="' + t[0] + '"' + (on ? ' class="on" aria-current="page"' : '') + '>' + t[1] + '</a>';
  }).join('') + '</div>';
  document.body.insertBefore(nav, document.body.firstChild);
  /* annule le padding propre à chaque page pour que la barre soit au même endroit partout */
  var cs = getComputedStyle(document.body);
  nav.style.margin = '-' + cs.paddingTop + ' -' + cs.paddingRight + ' 0 -' + cs.paddingLeft;
})();
