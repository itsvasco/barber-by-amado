// S6: Punkte am Karussell, heute offen, aktiver Tab, Reels abspielen.
(function () {
  var ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Punkte unter dem Karussell
  var k = document.getElementById('karussell');
  var punkte = document.querySelectorAll('.punkte i');
  function punktSetzen() {
    if (!k || !punkte.length) return;
    var b = k.firstElementChild.getBoundingClientRect().width + 10;
    var i = Math.round(k.scrollLeft / b);
    if (k.scrollLeft + k.clientWidth >= k.scrollWidth - 4) i = punkte.length - 1;
    punkte.forEach(function (p, n) { p.classList.toggle('an', n === i); });
  }
  document.querySelectorAll('.pfeil').forEach(function (b) {
    b.addEventListener('click', function () {
      var w = k.firstElementChild.getBoundingClientRect().width + 10;
      k.scrollBy({ left: w * +b.dataset.r, behavior: ruhig ? 'auto' : 'smooth' });
    });
  });
  if (k) { k.addEventListener('scroll', punktSetzen, { passive: true }); punktSetzen(); }

  // 2. Heute offen (aus der Tabelle der Öffnungszeiten)
  var zeiten = { 0: null, 1: null, 2: ['10:00', '19:00'], 3: ['09:00', '17:00'], 4: ['10:00', '19:00'], 5: ['10:00', '19:00'], 6: ['09:00', '15:00'] };
  var namen = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  var jetzt = new Date();
  var tag = jetzt.getDay();
  var min = jetzt.getHours() * 60 + jetzt.getMinutes();
  function inMin(t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; }
  var heuteLi = document.querySelector('#zeiten li[data-tag="' + tag + '"]');
  if (heuteLi) heuteLi.classList.add('heute');
  var lang, kurz;
  var z = zeiten[tag];
  if (z && min >= inMin(z[0]) && min < inMin(z[1])) {
    kurz = 'Jetzt offen'; lang = 'Heute offen bis ' + z[1];
  } else {
    var d = tag, n = 0;
    if (z && min < inMin(z[0])) { kurz = 'Heute ab ' + z[0]; lang = 'Heute offen ab ' + z[0]; }
    else {
      do { d = (d + 1) % 7; n++; } while (!zeiten[d] && n < 7);
      kurz = (n === 1 ? 'Morgen' : namen[d].slice(0, 2) + '.') + ' ab ' + zeiten[d][0];
      lang = 'Wieder offen ' + (n === 1 ? 'morgen' : 'am ' + namen[d]) + ' ab ' + zeiten[d][0];
    }
  }
  var status = document.querySelector('.js-status');
  if (status) status.innerHTML = '<span class="punkt" aria-hidden="true"></span>' + lang;
  var sk = document.querySelector('.js-status-kurz');
  var sl = document.querySelector('.js-status-lang');
  if (sk && sl) { sk.textContent = kurz; sl.textContent = 'Bändlistrasse 29, Altstetten'; }

  // 3. Aktiver Tab beim Scrollen
  var tabs = {};
  document.querySelectorAll('.tabs a').forEach(function (a) { tabs[a.getAttribute('href').slice(1)] = a; });
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        Object.keys(tabs).forEach(function (id) { tabs[id].classList.remove('aktiv'); tabs[id].removeAttribute('aria-current'); });
        var t = tabs[e.target.id];
        if (t) {
          t.classList.add('aktiv'); t.setAttribute('aria-current', 'true');
          var nav = t.parentElement;
          var tr = t.getBoundingClientRect(), nr = nav.getBoundingClientRect();
          var sichtbar = tr.left >= nr.left && tr.right <= nr.right;
          if (nav.scrollWidth > nav.clientWidth && !sichtbar) nav.scrollTo({ left: nav.scrollLeft + t.getBoundingClientRect().left - nav.getBoundingClientRect().left - 16, behavior: ruhig ? 'auto' : 'smooth' });
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(tabs).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  // 3b. Verlauf am rechten Rand der Kapitelleiste, solange rechts noch Kapitel versteckt sind
  var leiste = document.querySelector('.tabs');
  function randSetzen() {
    if (!leiste) return;
    var mehr = leiste.scrollWidth - leiste.clientWidth - leiste.scrollLeft > 4;
    leiste.classList.toggle('tabs--mehr', mehr);
  }
  if (leiste) {
    leiste.addEventListener('scroll', randSetzen, { passive: true });
    window.addEventListener('resize', randSetzen);
    randSetzen();
  }

  // 4. Reels: Knopf startet und stoppt; ohne reduzierte Bewegung laufen sie stumm, sobald sichtbar
  document.querySelectorAll('.streifen__video').forEach(function (li) {
    var v = li.querySelector('video');
    var b = li.querySelector('.play');
    function zeigen(laeuft) {
      b.setAttribute('aria-pressed', laeuft ? 'true' : 'false');
      b.setAttribute('aria-label', laeuft ? 'Reel anhalten' : 'Reel abspielen');
      b.firstElementChild.textContent = laeuft ? '❚❚' : '▶';
    }
    zeigen(false);
    // Kein Vorladen: das Vorschaubild steht, das Video lädt erst beim Abspielen.
    b.addEventListener('click', function () {
      if (v.paused) { li.dataset.manuell = 'an'; v.play().catch(function () {}); } else { li.dataset.manuell = 'aus'; v.pause(); }
    });
    v.addEventListener('play', function () { zeigen(true); });
    v.addEventListener('pause', function () { zeigen(false); });
    if (!ruhig && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (li.dataset.manuell === 'aus') return;
          if (e.intersectionRatio > 0.6) v.play().catch(function () {}); else v.pause();
        });
      }, { threshold: [0, 0.6] }).observe(li);
    }
  });
})();
