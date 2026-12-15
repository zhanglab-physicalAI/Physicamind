// Every page: the navigation menu on small screens.
const menu = document.getElementById('navigation');
const button = document.querySelector('.mobile-nav-button');

function setMenu(open) {
  menu.classList.toggle('open', open);
  button.setAttribute('aria-expanded', String(open));
  button.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
}

button.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
document.addEventListener('click', event => {
  if (!event.target.closest('.topbar') || event.target.closest('#navigation a')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || !menu.classList.contains('open')) return;
  setMenu(false);
  button.focus();
});
matchMedia('(min-width: 701px)').addEventListener('change', () => setMenu(false));
