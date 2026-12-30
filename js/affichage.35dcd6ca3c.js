/* Réglages de lecture choisis par le visiteur, appliqués avant l'affichage pour éviter tout clignotement.
   Ils restent dans son navigateur (localStorage) et ne sont jamais transmis. */
(function () {
  var d = document.documentElement;
  d.classList.add('js');
  try {
    var p = JSON.parse(localStorage.getItem('ah-affichage') || '{}');
    if (p.theme === 'light' || p.theme === 'dark') d.setAttribute('data-theme', p.theme);
    if (/^[123]$/.test(p.taille)) d.setAttribute('data-taille', p.taille);
    if (p.aere === true) d.setAttribute('data-aere', '');
  } catch (e) {}
})();
