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
  setTheme(b.dataset.set);
  try { localStorage.setItem('theme', b.dataset.set); } catch { /* private browsing */ }
});
setTheme(page.dataset.theme);
document.addEventListener('click', e => {
  for (const d of [menu, themes]) if (!d.contains(e.target)) d.open = false;
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  for (const d of [menu, themes]) if (d.open) { d.open = false; d.querySelector('summary').focus(); }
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
