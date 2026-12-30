const $ = id => document.getElementById(id);

// Close the mobile menu after a choice; mark the section in view.
const menu = document.querySelector('.menu');
menu.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false; });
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
