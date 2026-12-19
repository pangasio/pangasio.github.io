'use strict';
document.documentElement.classList.add('js');
const get = s => document.querySelector(s);
const all = s => Array.from(document.querySelectorAll(s));

const english = document.documentElement.lang === 'en';
const copy = english ? {
  open:'Open menu', close:'Close menu',
  share:'Movimento Pangasio Italia — The Only Ethical Fish.',
  success:'The pangasius has set sail. Thanks for sharing!',
  copied:'Link copied. Share it with your shoal!',
  cancel:'Take your time. The pangasius can wait.',
  fallback:'Share this link — '
} : {
  open:'Apri il menu', close:'Chiudi il menu',
  share:'Movimento Pangasio Italia — L’unico Pesce Etico.',
  success:'Il pangasio ha preso il largo. Grazie per la condivisione!',
  copied:'Link copiato! Ora puoi condividerlo con il tuo banco.',
  cancel:'Nessuna fretta. Il pangasio sa aspettare.',
  fallback:'Copia questo indirizzo per condividerlo — '
};
const langLink = get('.languages a');
const langPage = langLink.getAttribute('href');
function linkToSection() {
  const section = location.hash.slice(1);
  langLink.setAttribute('href',langPage+(section && document.getElementById(section) ? location.hash : ''));
}
linkToSection();
window.addEventListener('hashchange', linkToSection);
const menu = get('#menu');
const opener = get('.hamburger');
const compact = window.matchMedia('(max-width:960px)');
function toggleMenu(show) {
  opener.setAttribute('aria-expanded', String(show));
  opener.setAttribute('aria-label', show ? copy.close : copy.open);
  menu.classList.toggle('open', show);
}
function adaptMenu() {
  toggleMenu(false);
  opener.hidden = !compact.matches;
}
adaptMenu();
compact.addEventListener('change', adaptMenu);
opener.addEventListener('click', () => toggleMenu(!menu.classList.contains('open')));
document.addEventListener('click', event => {
  if (!opener.contains(event.target)) toggleMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    toggleMenu(false);
    opener.focus();
  }
});
get('.header').addEventListener('focusout', event => {
  if (event.relatedTarget && !get('.header').contains(event.relatedTarget)) toggleMenu(false);
});

const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const movies = all('.film, .immersione');
const visible = new Set();
let paused = motionPreference.matches;
const saveData = Boolean(navigator.connection?.saveData);
function updateVideo(video) {
  if (paused || saveData || document.querySelector('dialog[open]') || document.hidden || !visible.has(video)) {
    video.pause();
    return;
  }
  video.muted = true;
  video.play().catch(() => { /* Il poster resta visibile quando il browser blocca il video. */ });
}
function setMotion(value) {
  paused = value;
  document.documentElement.classList.toggle('paused', paused);
  movies.forEach(updateVideo);
}
motionPreference.addEventListener('change', event => setMotion(event.matches));
setMotion(paused);
if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(({target, isIntersecting}) => {
      if (isIntersecting) visible.add(target);
      else visible.delete(target);
      updateVideo(target);
    });
  });
  movies.forEach(video => observer.observe(video));
} else {
  movies.forEach(video => { visible.add(video); updateVideo(video); });
}
document.addEventListener('visibilitychange', () => movies.forEach(updateVideo));

const portrait = get('#ritratto');
function show(dialog) {
  dialog.showModal();
  movies.forEach(updateVideo);
}
all('.photo').forEach(button => button.addEventListener('click', () => {
  const img = button.querySelector('img');
  const large = portrait.querySelector('img');
  large.src = img.src;
  large.alt = img.alt;
  portrait.querySelector('figcaption').textContent = button.nextElementSibling.textContent;
  show(portrait);
}));
all('dialog').forEach(dialog => {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => {
    movies.forEach(updateVideo);
  });
});

const hero = get('.hero');
const canal = get('.canal');
// Orari locali del dispositivo. La fase è continua anche a mezzanotte.
function riverLight(date) {
  const hour = date.getHours() + date.getMinutes() / 60 + date.getSeconds() / 3600;
  const smooth = (start, end) => {
    const n = Math.min(1, Math.max(0, (hour-start)/(end-start)));
    return n*n*(3-2*n);
  };
  const morning = smooth(5, 9);
  const evening = smooth(16.5, 21);
  const night = 1 - morning + evening;
  const dawn = smooth(5, 6.7) * (1 - smooth(6.7, 9));
  const dusk = smooth(16.5, 18.5) * (1 - smooth(18.5, 21));
  return {dark:.08+.86*night, night:night*night, gold:.8*dawn + dusk};
}
function syncLight() {
  const phase = riverLight(new Date());
  hero.style.setProperty('--dark', phase.dark.toFixed(5));
  hero.style.setProperty('--n', phase.night.toFixed(5));
  hero.style.setProperty('--gold', phase.gold.toFixed(5));
  // Le finestre si illuminano con il crepuscolo. Il filmato non si interrompe.
  const canalNight = phase.night * (1 - .78*phase.gold);
  canal.style.setProperty('--notte', canalNight.toFixed(5));
  canal.style.setProperty('--oro', phase.gold.toFixed(5));
  hero.dispatchEvent(new Event('luce'));
}
syncLight();
setInterval(syncLight, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) syncLight(); });
window.addEventListener('pageshow', syncLight);

if ('IntersectionObserver' in window) {
  const reveal = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) if (isIntersecting) {
      target.dataset.reveal = 'visible';
      reveal.unobserve(target);
    }
  }, {rootMargin:'0px 0px 6% 0px'});
  all('.vision,.comic-heading,.comic figure,.pledges li,.navigli>*,.recipe,.founders,#fondatori h2,#fondatori .eyebrow,.split,.join .wrap').forEach(el => {
    el.dataset.reveal = 'waiting';
    if (el.closest('.trio')) el.style.setProperty('--delay',Array.from(el.parentElement.children).indexOf(el) * .095 + 's');
    reveal.observe(el);
  });
}
get('#year').textContent = String(new Date().getFullYear());
get('#share').addEventListener('click', async () => {
  const status = get('#share-status');
  const url = get('link[rel="canonical"]').href;
  const text = copy.share;
  try {
    if (navigator.share) {
      await navigator.share({ title: document.title, text, url });
      status.textContent = copy.success;
    } else if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(url);
      status.textContent = copy.copied;
    } else {
      status.textContent = copy.fallback + url;
    }
  } catch (error) {
    status.textContent = error.name === 'AbortError' ? copy.cancel : copy.fallback + url;
  }
});
