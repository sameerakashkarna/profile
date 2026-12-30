const $ = id => document.getElementById(id);

// Close the mobile menu after a choice; mark the section in view.
const menu = document.querySelector('.menu');
menu.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false; });
// Colour themes: remembered per visitor; the 3D scenes listen for "themechange".
const page = document.documentElement, themes = document.querySelector('.themes');
const choices = [...themes.querySelectorAll('[data-set]')];
function setTheme(name) {
  if (!choices.some(b => b.dataset.set === name)) name = 'cobalt';
  page.dataset.theme = name;
  choices.forEach(b => b.setAttribute('aria-pressed', b.dataset.set === name));
  document.querySelector('meta[name=theme-color]').content = getComputedStyle(page).getPropertyValue('--hero').trim();
  dispatchEvent(new Event('themechange'));
}
themes.addEventListener('click', e => {
  const b = e.target.closest('[data-set]');
  if (!b) return;
  // Choosing the current theme again moves to the next one (the only action on phones).
  const next = b.getAttribute('aria-pressed') === 'true' ? choices[(choices.indexOf(b) + 1) % choices.length] : b;
  setTheme(next.dataset.set);
  next.focus({ preventScroll: true });
  try { localStorage.setItem('theme', next.dataset.set); } catch { /* private browsing */ }
});
setTheme(page.dataset.theme);
document.addEventListener('click', e => { if (!menu.contains(e.target)) menu.open = false; });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); }
});

const links = [...document.querySelectorAll('.links a')];
const spy = new IntersectionObserver(es => es.forEach(e => {
  const a = links.find(l => l.hash === '#' + e.target.id);
  if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
}), { rootMargin: '-45% 0px -50% 0px' });
links.forEach(l => spy.observe(document.querySelector(l.hash)));

$('loop').addEventListener('submit', e => e.preventDefault());
try {
  const [{ plant }, { valve }] = await Promise.all([import('./plant.js'), import('./valve.js')]);
  plant($('plant'), { sp: $('sp'), spv: $('spv'), pv: $('pv'), mv: $('mv') });
  valve($('valve'), [...document.querySelectorAll('.step')]);
} catch (err) {
  console.error('3D view unavailable:', err);
  document.documentElement.classList.add('no-gl');
}
