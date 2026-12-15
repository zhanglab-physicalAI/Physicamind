// About page: shows "Our Vision" and "Our Mission" as tabs. Without JavaScript both stay visible.
const list = document.querySelector('.vision-tabs');
const tabs = [...list.querySelectorAll('button')];
const panelOf = tab => document.getElementById(tab.dataset.panel);

function select(active) {
  for (const tab of tabs) {
    tab.setAttribute('aria-selected', String(tab === active));
    tab.tabIndex = tab === active ? 0 : -1;
    panelOf(tab).hidden = tab !== active;
  }
}

list.setAttribute('role', 'tablist');
tabs.forEach((tab, index) => {
  const panel = panelOf(tab);
  tab.setAttribute('role', 'tab');
  tab.setAttribute('aria-controls', panel.id);
  panel.setAttribute('role', 'tabpanel');
  panel.setAttribute('aria-labelledby', tab.id);
  panel.tabIndex = 0;
  tab.addEventListener('click', () => select(tab));
  tab.addEventListener('keydown', event => {
    const target = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: -1 }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    const next = tabs.at(target % tabs.length);
    select(next);
    next.focus();
  });
});
select(tabs[0]);
