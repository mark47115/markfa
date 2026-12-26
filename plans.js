(() => {
  const catalog = document.querySelector('.brief-catalog');
  const documents = [...catalog.querySelectorAll('a[data-reader]')];
  const reader = document.getElementById('game-reader');
  const list = document.querySelector('.reading-surface');
  const frameHost = reader.querySelector('.frame-host');
  const close = reader.querySelector('.close-doc');
  let current = null;
  let scrollPosition = 0;

  const workbook = catalog.querySelector('.workbook-open');
  workbook.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey ||
        event.shiftKey || event.altKey || workbook.protocol !== 'https:') return;
    // Keep the anchor's normal download. Excel can open the public URL in
    // read-only mode, but the site cannot access a visitor's download folder.
    const excel = document.createElement('a');
    excel.href = 'ms-excel:ofv|u|' + workbook.href;
    setTimeout(() => excel.click(), 0);
  });

  function reveal(item) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const target = frameHost.getBoundingClientRect();
    const origin = item.getBoundingClientRect();
    const edges = [origin.top - target.top, target.right - origin.right,
                   target.bottom - origin.bottom, origin.left - target.left];
    const inset = edges.map(n => Math.max(0, n) + 'px').join(' ');
    frameHost.animate([
      {clipPath: 'inset(' + inset + ')', opacity: 0.3},
      {clipPath: 'inset(0)', opacity: 1}
    ], {duration: 360, easing: 'cubic-bezier(.25,.7,.2,1)'});
  }

  function displayDocument() {
    const item = documents.find(link => '#' + link.id === location.hash);
    if (!item) {
      if (!current) return;
      reader.hidden = true;
      catalog.inert = false;
      frameHost.replaceChildren();
      list.scrollTo({top: scrollPosition, behavior: 'instant'});
      current.focus({preventScroll: true});
      current = null;
      return;
    }
    if (current === item) return;
    if (!current) scrollPosition = list.scrollTop;
    current = item;
    const frame = document.createElement('iframe');
    frame.title = item.querySelector('h2').textContent + ' 문서';
    frame.src = item.href;
    catalog.inert = true;
    reader.hidden = false;
    frameHost.replaceChildren(frame);
    reveal(item);
    close.focus({preventScroll: true});
  }

  function navigate(hash) {
    if (location.hash !== hash) history.pushState(null, '', hash);
    displayDocument();
  }
  function closeDocument() {
    if (current) navigate('#portfolio');
  }
  catalog.addEventListener('click', event => {
    const item = event.target.closest('a[data-reader]');
    if (!item || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigate('#' + item.id);
  });
  close.addEventListener('click', closeDocument);
  reader.querySelector('.switch-doc').addEventListener('click', () => {
    const next = documents[(documents.indexOf(current) + 1) % documents.length];
    navigate('#' + next.id);
  });
  reader.addEventListener('pointerleave', event => {
    if (event.pointerType !== 'mouse') return;
    const box = reader.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX >= box.right ||
        event.clientY < box.top || event.clientY >= box.bottom) closeDocument();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeDocument();
  });
  addEventListener('hashchange', displayDocument);
  displayDocument();
})();
