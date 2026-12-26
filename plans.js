(() => {
  const documents = [...document.querySelectorAll('.brief-row')];
  const reader = document.getElementById('game-reader');
  const list = document.querySelector('.reading-surface');
  const production = document.getElementById('production-docs');
  const contents = document.querySelector('.portfolio-toc');
  const groupLinks = contents.querySelectorAll('a[href="#portfolio"], a[href="#production-docs"]');

  // Let the two section links scroll normally, but open individual titles in the reader.
  contents.addEventListener('click', event => {
    const link = event.target.closest('a[href$="-project"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigateReader(link.hash);
  });
  function markSection() {
    if (!reader.hidden) return;
    const atBottom = list.scrollTop + list.clientHeight >= list.scrollHeight - 2;
    const inProduction = atBottom || production.getBoundingClientRect().top < list.clientHeight * 0.35;
    activeItem(groupLinks[inProduction ? 1 : 0]);
  }
  list.addEventListener('scroll', markSection, {passive: true});
  addEventListener('hashchange', markSection);
  addEventListener('resize', markSection);
  addEventListener('pageshow', markSection);
  new MutationObserver(markSection).observe(reader, {attributes: true, attributeFilter: ['hidden']});
  markSection();
  reader.querySelector('.switch-doc').addEventListener('click', () => {
    const current = documents.findIndex(link => '#' + link.id === location.hash);
    const next = documents[(current + 1) % documents.length];
    navigateReader('#' + next.id);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !reader.hidden) closeDocument();
  });
})();
