'use strict';
document.documentElement.classList.add('js');
const get = s => document.querySelector(s);
const all = s => Array.from(document.querySelectorAll(s));

const menu = get('#menu');
const opener = get('.hamburger');
const compact = window.matchMedia('(max-width:960px)');
function toggleMenu(show) {
  opener.setAttribute('aria-expanded', String(show));
  opener.setAttribute('aria-label', show ? 'Chiudi il menu' : 'Apri il menu');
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
  if (event.key === 'Tab' && event.target === opener && menu.classList.contains('open') && !event.shiftKey) {
    event.preventDefault();
    menu.querySelector('a').focus();
  }
});
get('.header').addEventListener('focusout', event => {
  if (!get('.header').contains(event.relatedTarget)) toggleMenu(false);
});

const scenes = all('.switch button');
scenes.forEach(button => button.addEventListener('click', () => {
  scenes.forEach(item => {
    const chosen = item === button;
    item.setAttribute('aria-pressed', String(chosen));
    document.getElementById(item.getAttribute('aria-controls')).hidden = !chosen;
  });
}));

const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const motionControls = all('[data-motion]');
const movies = all('.film');
const visible = new Set();
const swimmers = all('.swimmers');
swimmers.forEach(img => { img.dataset.still = img.getAttribute('src'); });
let paused = motionPreference.matches || Boolean(navigator.connection?.saveData);
function updateVideo(video) {
  if (paused || document.hidden || !visible.has(video)) {
    video.pause();
    return;
  }
  video.muted = true;
  video.play().catch(error => {
    if (error.name === 'NotAllowedError' && !paused) setMotion(true);
  });
}
function setMotion(value) {
  paused = value;
  document.documentElement.classList.toggle('paused', paused);
  const label = paused ? 'Riprendi le animazioni' : 'Pausa animazioni';
  motionControls.forEach(control => {
    control.hidden = false;
    control.setAttribute('aria-label', label);
    control.title = label;
  });
  swimmers.forEach(img => {
    const path = paused ? img.dataset.still : img.dataset.moving;
    if (img.getAttribute('src') !== path) img.src = path;
  });
  movies.forEach(updateVideo);
}
motionControls.forEach(control => control.addEventListener('click', () => setMotion(!paused)));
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
const watch = get('.watch');
watch.hidden = false;
watch.addEventListener('click', () => {
  const cinema = get('.hero').classList.toggle('cinema');
  watch.setAttribute('aria-pressed', String(cinema));
  watch.textContent = cinema ? 'Torna al pangasio' : 'Guarda il banco';
  if (cinema && paused) setMotion(false);
});

get('#year').textContent = String(new Date().getFullYear());
get('#share').addEventListener('click', async () => {
  const status = get('#share-status');
  const url = get('link[rel="canonical"]').href;
  const text = 'Movimento Pangasio Italia — L’unico Pesce Etico.';
  try {
    if (navigator.share) {
      await navigator.share({ title: document.title, text, url });
      status.textContent = 'Il pangasio ha preso il largo. Grazie per la condivisione!';
    } else if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(url);
      status.textContent = 'Link copiato! Ora puoi condividerlo con il tuo banco.';
    } else {
      status.textContent = 'Copia questo indirizzo per condividerlo — ' + url;
    }
  } catch (error) {
    status.textContent = error.name === 'AbortError' ? 'Nessuna fretta. Il pangasio sa aspettare.' : 'Puoi condividere questo indirizzo — ' + url;
  }
});

