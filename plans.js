(() => {
  const documents = [...document.querySelectorAll('.brief-row')];
  const reader = document.getElementById('game-reader');
  reader.querySelector('.switch-doc').addEventListener('click', () => {
    const current = documents.findIndex(link => '#' + link.id === location.hash);
    const next = documents[(current + 1) % documents.length];
    navigateReader('#' + next.id);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !reader.hidden) closeDocument();
  });
})();
