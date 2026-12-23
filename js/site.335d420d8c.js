/* Mesure d'audience Google Analytics 4, chargée seulement après accord du visiteur.
   Aucun cookie n'est déposé tant que le visiteur n'a pas cliqué sur « Accepter ». */
(function () {
  var GA = document.documentElement.getAttribute('data-ga');
  if (!GA) return;
  var KEY = 'ah-consent';
  var en = document.documentElement.lang === 'en';
  var choice = null;
  try { choice = localStorage.getItem(KEY); } catch (e) {}

  function loadGA() {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA, { anonymize_ip: true });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA;
    document.head.appendChild(s);
  }
  function save(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

  // Le visiteur peut revenir sur son choix à tout moment : bouton ajouté au pied de page.
  var list = document.querySelector('.site-footer ul');
  if (list && choice) {
    var item = document.createElement('li');
    var again = document.createElement('button');
    again.type = 'button';
    again.textContent = en ? 'Cookie settings' : 'Gérer les cookies';
    again.addEventListener('click', function () {
      try { localStorage.removeItem(KEY); } catch (e) {}
      document.cookie.split(';').forEach(function (c) {
        var n = c.split('=')[0].trim();
        if (n.indexOf('_ga') === 0) document.cookie = n + '=; Max-Age=0; path=/; domain=' + location.hostname;
        if (n.indexOf('_ga') === 0) document.cookie = n + '=; Max-Age=0; path=/';
      });
      location.reload();
    });
    item.appendChild(again);
    list.appendChild(item);
  }

  if (choice === 'yes') { (window.requestIdleCallback || setTimeout)(loadGA); return; }
  if (choice === 'no') return;

  var box = document.createElement('div');
  box.className = 'consent';
  box.setAttribute('role', 'region');
  box.setAttribute('aria-label', en ? 'Audience measurement' : "Mesure d'audience");
  box.innerHTML = '<p>' + (en
    ? 'This site uses Google Analytics to measure visits. Do you accept analytics cookies?'
    : "Ce site utilise Google Analytics pour mesurer sa fréquentation. Acceptez-vous les cookies de mesure d'audience\u00a0?")
    + '</p><button type="button" class="yes">' + (en ? 'Accept' : 'Accepter')
    + '</button><button type="button" class="no">' + (en ? 'Decline' : 'Refuser') + '</button>';
  box.querySelector('.yes').addEventListener('click', function () { save('yes'); box.remove(); pad(false); loadGA(); });
  box.querySelector('.no').addEventListener('click', function () { save('no'); box.remove(); pad(false); });
  document.body.appendChild(box);
  // Le bandeau est fixé en bas de l'écran : on réserve sa hauteur pour qu'il ne masque
  // ni le bas de la page ni l'élément qui reçoit le focus clavier (WCAG 2.2, critère 2.4.11).
  function pad(on) {
    var h = on ? (box.offsetHeight + 16) + 'px' : '';
    document.body.style.paddingBottom = h;
    document.documentElement.style.scrollPaddingBottom = h;
  }
  pad(true);
})();

/* Une formule plus large que l'écran défile : on la rend accessible au clavier (WCAG 2.1.1),
   seulement lorsqu'elle déborde, pour ne pas ajouter d'arrêts de tabulation inutiles. */
(function () {
  var eqs = document.querySelectorAll('.eq');
  if (!eqs.length) return;
  var label = document.documentElement.lang === 'en' ? 'Formula (scrollable)' : 'Formule (défilement horizontal)';
  function update() {
    eqs.forEach(function (el) {
      if (el.scrollWidth > el.clientWidth) {
        el.setAttribute('tabindex', '0');
        el.setAttribute('role', 'group');
        el.setAttribute('aria-label', label);
      } else {
        ['tabindex', 'role', 'aria-label'].forEach(function (a) { el.removeAttribute(a); });
      }
    });
  }
  update();
  window.addEventListener('load', update);
  window.addEventListener('resize', update);
})();
