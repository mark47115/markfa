(() => {
  const viewer = document.querySelector('#keyword-viewer');
  const photo = viewer.querySelector('.photo-stage img');
  const caption = viewer.querySelector('#photo-caption');
  const original = viewer.querySelector('.photo-toolbar a');
  const counter = viewer.querySelector('.photo-count');
  const strip = viewer.querySelector('.photo-strip');
  const previous = viewer.querySelector('.photo-prev');
  const next = viewer.querySelector('.photo-next');
  let photos = [];
  let current = 0;

  const captionFor = link => link.closest('figure').querySelector('figcaption').textContent.trim();
  const galleryLinks = '.keyword-media figure a, a.photo-open:not([target])';
  for (const link of document.querySelectorAll(galleryLinks)) {
    link.setAttribute('aria-haspopup', 'dialog');
    link.setAttribute('aria-controls', viewer.id);
    const image = link.querySelector('img');
    if (image) link.setAttribute('aria-label', image.alt + ' 크게 보기');
  }

  function select(index) {
    current = (index + photos.length) % photos.length;
    const item = photos[current];
    photo.src = original.href = item.href;
    photo.alt = item.querySelector('img').alt;
    caption.textContent = captionFor(item);
    counter.textContent = photos.length > 1 ? (current + 1) + ' / ' + photos.length : '특허 공개 내역';
    for (const [i, button] of Array.from(strip.children).entries()) {
      button.setAttribute('aria-pressed', String(i === current));
    }
    strip.children[current]?.scrollIntoView({block: 'nearest', inline: 'nearest'});
  }

  function openGallery(link) {
    // A preview and its expanded case study may feature the same frame.
    const links = link.closest('article').querySelectorAll('.keyword-media figure a');
    photos = [...new Map(Array.from(links, item => [item.href, item])).values()];
    strip.replaceChildren();
    previous.hidden = next.hidden = strip.hidden = photos.length === 1;
    if (!strip.hidden) {
      photos.forEach((item, index) => {
        const button = document.createElement('button');
        button.setAttribute('aria-label', captionFor(item));
        const thumbnail = new Image();
        thumbnail.alt = '';
        thumbnail.src = item.href;
        button.append(thumbnail);
        button.addEventListener('click', () => select(index));
        strip.append(button);
      });
    }
    viewer.showModal();
    select(photos.findIndex(item => item.href === link.href));
  }

  document.querySelector('.keyword-stories').addEventListener('click', event => {
    const link = event.target.closest(galleryLinks);
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openGallery(link);
  });
  // Support links to the examples even when the disclosure starts closed.
  function showLinkedCase() {
    if (!['#ai-tavern', '#ai-gate'].includes(location.hash)) return;
    const item = document.getElementById(location.hash.slice(1));
    item.closest('details').open = true;
    item.scrollIntoView({block: 'start'});
  }
  addEventListener('hashchange', showLinkedCase);
  showLinkedCase();
  previous.addEventListener('click', () => select(current - 1));
  next.addEventListener('click', () => select(current + 1));
  viewer.querySelector('.photo-close').addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') select(current - 1);
    if (event.key === 'ArrowRight') select(current + 1);
  });
})();
