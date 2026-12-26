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

  function captionFor(link) {
    const title = link.closest('.ai-reel')?.querySelector('h3').textContent;
    const text = link.closest('figure').querySelector('figcaption').textContent.trim();
    return title ? title + ' · ' + text : text;
  }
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
    counter.textContent = photos.length > 1 ? (current + 1) + ' / ' + photos.length :
      item.closest('#workspace') ? 'AI 작업 환경' : '특허 공개 내역';
    for (const [i, button] of Array.from(strip.children).entries()) {
      button.setAttribute('aria-pressed', String(i === current));
    }
    strip.children[current]?.scrollIntoView({block: 'nearest', inline: 'nearest'});
  }

  function openGallery(link) {
    const group = link.closest('[data-gallery], article');
    photos = Array.from(group.querySelectorAll('.keyword-media figure a'));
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

  const tree = document.querySelector('.workspace-tree');
  const picker = tree.querySelector('.path-picker');
  const routeCaption = tree.querySelector('#path-caption');
  const routes = {
    all: routeCaption.textContent,
    codex: 'Codex로 Higgsfield에서 시안을 만들고, Tripo와 Meshy로 만든 3D 모델을 Blender에서 다듬습니다.',
    claude: 'Claude Code로 Blender와 Cascadeur에서 동작을 만들고, Unity나 Unreal Engine에서 입력과 판정을 연결합니다.'
  };
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const diagrams = tree.querySelectorAll('.tree-landscape, .tree-portrait');

  // Both agents connect at once, then each branch draws its four tools in order.
  function trace(diagram) {
    if (!diagram.animate || reduceMotion.matches || !diagram.getClientRects().length) return;
    for (const animation of diagram.getAnimations({subtree: true})) {
      if (animation.id === 'route-trace') animation.cancel();
    }
    const selected = tree.dataset.path || 'all';
    const nextTool = {codex: 125, claude: 125};
    for (const line of diagram.querySelectorAll('.tree-edges line')) {
      const {branch, from, to} = line.dataset;
      if (selected !== 'all' && selected !== branch) continue;
      const trunk = from === 'studio';
      const delay = trunk ? 0 : nextTool[branch];
      const duration = trunk ? 125 : 750 / 4;
      if (!trunk) nextTool[branch] += duration;
      line.animate([
        {strokeDasharray: '1 1', strokeDashoffset: 1},
        {strokeDasharray: '1 1', strokeDashoffset: 0}
      ], {id: 'route-trace', duration, delay, easing: 'ease-in-out', fill: 'backwards'});
      const node = diagram.querySelector(`use[data-branch="${branch}"][href="#wn-${to}"]`);
      node.animate([{opacity: .15}, {opacity: 1}], {
        id: 'route-trace', duration: duration * .4, delay: delay + duration * .6, fill: 'backwards'
      });
    }
  }

  picker.hidden = false;
  picker.addEventListener('click', event => {
    const button = event.target.closest('[data-path]');
    if (!button) return;
    tree.dataset.path = button.dataset.path;
    for (const item of picker.querySelectorAll('button')) {
      item.setAttribute('aria-pressed', String(item === button));
    }
    routeCaption.textContent = routes[button.dataset.path];
    diagrams.forEach(trace);
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio >= .7) trace(entry.target.ownerSVGElement);
      }
    }, {threshold: .7});
    diagrams.forEach(svg => observer.observe(svg.querySelector('use[data-branch="shared"]')));
  }

  // Open the matching disclosure when arriving from a shared link.
  function showLinkedCase() {
    if (!['#ai-tavern', '#ai-gate', '#ai-examples', '#workspace'].includes(location.hash)) return;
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
