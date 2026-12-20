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

  if (choice === 'yes') { (window.requestIdleCallback || setTimeout)(loadGA); return; }
  if (choice === 'no') return;

  var box = document.createElement('div');
  box.className = 'consent';
  box.setAttribute('role', 'region');
  box.setAttribute('aria-label', en ? 'Audience measurement' : "Mesure d'audience");
  box.innerHTML = '<p>' + (en
    ? 'This site uses Google Analytics to count visits anonymously. Do you accept analytics cookies?'
    : "Ce site utilise Google Analytics pour compter les visites de façon anonyme. Acceptez-vous les cookies de mesure d'audience ?")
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
