const viewport = document.querySelector('.viewport');
const slides = document.getElementById('slides');
const zoom = document.getElementById('zoom');
const counter = document.getElementById('page');

function pageStep() {
  return slides.firstElementChild.getBoundingClientRect().height + parseFloat(getComputedStyle(slides).rowGap);
}
function showPage() {
  const step = pageStep();
  const marker = Math.min(viewport.clientHeight / 2, step / 2);
  const page = 1 + Math.floor((viewport.scrollTop + marker) / step);
  const end = viewport.scrollTop + viewport.clientHeight >= viewport.scrollHeight - 2;
  counter.textContent = end ? slides.childElementCount : Math.min(page, slides.childElementCount);
}
zoom.addEventListener('click', () => {
  const position = viewport.scrollTop / pageStep();
  const enlarged = slides.classList.toggle('enlarged');
  zoom.setAttribute('aria-pressed', String(enlarged));
  zoom.textContent = enlarged ? '축소' : '확대';
  viewport.scrollTo({top: position * pageStep(), left: 0});
  showPage();
});
viewport.addEventListener('scroll', showPage, {passive: true});
addEventListener('resize', showPage);
showPage();
