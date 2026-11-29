const toc = document.querySelector('.portfolio-toc');
const compact = matchMedia('(max-width:960px)');
const surface = document.querySelector('.reading-surface');
const pageDock = document.querySelector('.portfolio-dock');
function fitContents() { toc.open = !compact.matches; }
fitContents();
compact.addEventListener('change',fitContents);
toc.addEventListener('click',event=>{
  if (event.target.closest('a') && compact.matches) toc.open=false;
});
document.addEventListener('pointerdown',event=>{
  if (compact.matches && !toc.contains(event.target)) toc.open=false;
});
document.addEventListener('keydown',event=>{
  if (event.key==='Escape' && toc.open && compact.matches) {
    toc.open=false;
    toc.querySelector('summary').focus();
  }
});

// Store obstacles in scrolling-content coordinates so scrolling needs no text measurement.
const protectedSelector = 'iframe, input, select, button, figure img, .era-strip, .record-index nav, .brief-media, a:not(:has(img)):not(.era-strip a,.record-index nav a)';
let obstacles = [];
let geometryDirty = true;
let placementFrame = 0;
let userExpanded = false;
function measureContent() {
  const boxes = [];
  const scroll = surface.scrollTop;
  function record(rect) {
    if (rect.width && rect.height) boxes.push({left:rect.left,right:rect.right,top:rect.top+scroll,bottom:rect.bottom+scroll});
  }
  surface.querySelectorAll(protectedSelector).forEach(element=>record(element.getBoundingClientRect()));
  const walk=document.createTreeWalker(surface,NodeFilter.SHOW_TEXT);
  const range=document.createRange();
  while(walk.nextNode()) {
    const node=walk.currentNode;
    if(!node.textContent.trim() || node.parentElement.closest('script,style,[hidden],.era-strip,.record-index nav'))continue;
    range.selectNodeContents(node);
    for(const rect of range.getClientRects())record(rect);
  }
  obstacles=boxes.sort((a,b)=>a.top-b.top);
  geometryDirty=false;
}
function findSlot(panel, limit, ideal) {
  const gap=10, scroll=surface.scrollTop;
  let start=gap, best=null;
  function consider(end) {
    if(end-start<panel.height)return;
    const y=Math.min(Math.max(start,ideal),end-panel.height);
    if(best===null || Math.abs(y-ideal)<Math.abs(best-ideal))best=y;
  }
  for(const box of obstacles) {
    if(box.top-scroll>limit+gap)break;
    if(box.right<=panel.left-gap || box.left>=panel.right+gap || box.bottom-scroll+gap<=start)continue;
    consider(box.top-scroll-gap);
    start=Math.max(start,box.bottom-scroll+gap);
  }
  consider(limit);
  return best;
}
function placeContents() {
  placementFrame=0;
  if(document.querySelector('#game-reader:not([hidden])')) {
    surface.style.setProperty('--reading-clearance','0px');
    return;
  }
  if(geometryDirty)measureContent();
  const dock=pageDock.getBoundingClientRect();
  const menuTop=panel=>findSlot(panel,dock.top-8,compact.matches?dock.top-12-panel.height:(innerHeight-panel.height)/2);
  let panel=toc.getBoundingClientRect();
  let y=menuTop(panel);
  if(y===null && toc.open && !userExpanded && !toc.contains(document.activeElement)) {
    toc.open=false;
    panel=toc.getBoundingClientRect();
    y=menuTop(panel);
  }
  let clearance=0;
  if(y===null) {
    // At a dense table or an embedded document, use a safe area at the bottom.
    const besideTabs=panel.left>=dock.right+8;
    y=Math.max(4,(besideTabs?dock.bottom:dock.top-8)-panel.height);
    clearance=innerHeight-y+4;
  }
  toc.style.setProperty('--toc-top',Math.round(y)+'px');
  surface.style.setProperty('--reading-clearance',Math.ceil(clearance)+'px');
}
function schedulePlacement() {
  if(!placementFrame)placementFrame=requestAnimationFrame(placeContents);
}
function invalidatePlacement() {
  geometryDirty=true;
  schedulePlacement();
}
toc.querySelector('summary').addEventListener('click',()=>{userExpanded=!toc.open});
toc.addEventListener('toggle',schedulePlacement);
surface.addEventListener('scroll',schedulePlacement,{passive:true});
surface.addEventListener('load',invalidatePlacement,true);
addEventListener('resize',invalidatePlacement);
addEventListener('pageshow',invalidatePlacement);
const layoutObserver=new ResizeObserver(invalidatePlacement);
layoutObserver.observe(document.querySelector('main'));
new MutationObserver(invalidatePlacement).observe(surface,{subtree:true,attributes:true,attributeFilter:['hidden'],childList:true});
document.fonts.ready.then(invalidatePlacement);
placeContents();

const links = [...toc.querySelectorAll('nav a')];
function activeItem(link) {
  for (const item of links) {
    if (item===link) item.setAttribute('aria-current','location');
    else item.removeAttribute('aria-current');
  }
}
if (document.body.dataset.page==='history') {
  const strip=document.querySelector('.era-strip');
  const eras=[...strip.querySelectorAll('.era-card')];
  const index=document.querySelector('.record-index nav');
  const records=[...index.querySelectorAll('a')];
  const yearIndexes=[...index.querySelectorAll('[data-index-era]')];
  const periods=[...document.querySelectorAll('.chronicle-period')];
  const entries=[...document.querySelectorAll('.chronicle-record')];
  const controls=document.querySelector('.index-controls');
  const [prev,next]=controls.querySelectorAll('button');
  let selectedEra;
  let selectedRecord;
  controls.hidden=false;

  function showRecord(hash) {
    const legacyIndex=yearIndexes.find(group=>'#'+group.id===hash);
    const entryLink=legacyIndex?.querySelector('.dungeon-entry') || records.find(link=>link.hash===hash);
    const yearHash=entryLink ? '#year-'+entryLink.dataset.era : hash;
    selectedEra=eras.find(era=>era.hash===yearHash) || eras.at(-1);
    const year=selectedEra.hash.slice(6);
    selectedRecord=entryLink || records.find(link=>link.dataset.era===year);
    for(const group of yearIndexes) group.hidden=group.dataset.indexEra!==year;
    for(const era of eras) {
      if(era===selectedEra) era.setAttribute('aria-current','date');
      else era.removeAttribute('aria-current');
    }
    for(const link of records) {
      link.hidden=link.dataset.era!==year;
      if(link===selectedRecord) link.setAttribute('aria-current','true');
      else link.removeAttribute('aria-current');
    }
    for(const section of periods) section.hidden='#'+section.id!==selectedEra.hash;
    const selectedEntry=document.getElementById(selectedRecord.getAttribute('href').slice(1));
    for(const entry of entries) entry.hidden=entry!==selectedEntry;
    const menuRect=index.getBoundingClientRect(), currentRect=selectedRecord.getBoundingClientRect();
    if(currentRect.top<menuRect.top) index.scrollTop+=currentRect.top-menuRect.top-32;
    else if(currentRect.bottom>menuRect.bottom) index.scrollTop+=currentRect.bottom-menuRect.bottom;
    prev.disabled=selectedEra===eras[0];
    next.disabled=selectedEra===eras.at(-1);
    activeItem(links.find(link=>link.hash===selectedEra.hash));
    const bounds=strip.getBoundingClientRect(), tile=selectedEra.getBoundingClientRect();
    if(tile.left<bounds.left || tile.right>bounds.right)
      strip.scrollLeft+=tile.left-bounds.left-(bounds.width-tile.width)/2;
    invalidatePlacement();
  }
  function openRecord(hash) {
    if(location.hash!==hash) history.pushState(null,'',hash);
    showRecord(hash);
  }
  for(const nav of [strip,index,toc]) nav.addEventListener('click',event=>{
    const link=event.target.closest('a');
    if(!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openRecord(link.hash);
    if(nav===toc) strip.scrollIntoView({block:'nearest'});
  });
  controls.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(button) openRecord(eras[eras.indexOf(selectedEra)+Number(button.dataset.step)].hash);
  });
  for(const nav of [strip,index]) nav.addEventListener('keydown',event=>{
    const options=nav===strip ? eras : records.filter(link=>!link.hidden);
    const position=options.indexOf(event.target);
    if(position<0) return;
    const backward=nav===strip?'ArrowLeft':'ArrowUp', forward=nav===strip?'ArrowRight':'ArrowDown';
    const destinations={Home:0,End:options.length-1,[backward]:Math.max(0,position-1),[forward]:Math.min(options.length-1,position+1)};
    if(!Object.hasOwn(destinations,event.key)) return;
    event.preventDefault();
    const target=options[destinations[event.key]];
    openRecord(target.hash);
    target.focus({preventScroll:true});
  });
  new ResizeObserver(()=>showRecord(location.hash)).observe(strip);
  addEventListener('hashchange',()=>showRecord(location.hash));
  showRecord(location.hash);
} else if (document.body.dataset.page!=='plans') {
  function trackSection() {
    const marker=Math.min(120,innerHeight*.2);
    const atEnd=surface.scrollTop>0 && surface.scrollTop+surface.clientHeight>=surface.scrollHeight-2;
    if(atEnd) {
      const selected=links.find(link=>link.hash===location.hash && document.getElementById(link.hash.slice(1)).getBoundingClientRect().top>=0);
      return activeItem(selected||links.at(-1));
    }
    const current=links.findLast(link=>document.getElementById(link.hash.slice(1)).getBoundingClientRect().top<=marker);
    activeItem(current||links[0]);
  }
  surface.addEventListener('scroll',trackSection,{passive:true});
  addEventListener('hashchange',trackSection);
  addEventListener('pageshow',trackSection);
  addEventListener('resize',trackSection);
  new ResizeObserver(trackSection).observe(document.querySelector('main'));
  trackSection();
}

if (document.body.dataset.page==='intro') {
  const oldTargets = new Map([['#portfolio','기획서.html#portfolio'],['#tavern-heros-project','기획서.html#tavern-heros-project'],['#raid-project','기획서.html#raid-project'],['#games','플레이 연혁.html'],['#played-games','플레이 연혁.html'],['#profile-details','세부 프로필.html#profile-details']]);
  function oldLink() {
    const file=oldTargets.get(location.hash);
    if(file)location.replace(file);
  }
  addEventListener('hashchange',oldLink);
  oldLink();
}

if(document.body.dataset.page==='plans'){
const covers = document.querySelector('.brief-catalog');
const coverList = [...covers.querySelectorAll('.brief-row')];
const reader = document.getElementById('game-reader');
const frameHost = reader.querySelector('.frame-host');
const exitButton = reader.querySelector('.close-doc');
let openCover = null;
let enteredWithMouse = false;
let shelfScroll = 0;

function revealFrame(cover) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const target = frameHost.getBoundingClientRect();
  const origin = cover.getBoundingClientRect();
  const edges = [origin.top-target.top, target.right-origin.right, target.bottom-origin.bottom, origin.left-target.left];
  frameHost.animate([
    {clipPath:'inset('+edges.map(n=>Math.max(0,n)+'px').join(' ')+')', opacity:0.3},
    {clipPath:'inset(0)', opacity:1}
  ], {duration:360, easing:'cubic-bezier(.25,.7,.2,1)'});
}

function displayDocument() {
  const cover = coverList.find(item=>'#'+item.id===location.hash);
  if (!cover) {
    const previous = openCover;
    openCover = null;
    enteredWithMouse = false;
    reader.hidden = true;
    covers.inert = false;
    frameHost.replaceChildren();
    if (previous) {
      surface.scrollTo({top:shelfScroll,behavior:'instant'});
      previous.focus({preventScroll:true});
    }
    activeItem(links[0]);
  } else if (cover !== openCover) {
    if (!openCover) shelfScroll = surface.scrollTop;
    openCover = cover;
    enteredWithMouse = false;
    const frame = document.createElement('iframe');
    frame.title = cover.querySelector('h2').textContent + ' 문서';
    frame.src = cover.href;
    covers.inert = true;
    reader.hidden = false;
    frameHost.replaceChildren(frame);
    revealFrame(cover);
    exitButton.focus({preventScroll:true});
    activeItem(links.find(link=>link.hash===location.hash));
  }
  invalidatePlacement();
}

function navigateReader(hash) {
  if (location.hash !== hash) history.pushState(null,'',hash);
  displayDocument();
}
function closeDocument() {
  if (openCover) navigateReader('#portfolio');
}
covers.addEventListener('click',event=>{
  const cover=event.target.closest('a.brief-row');
  if (!cover || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  navigateReader('#'+cover.id);
});
exitButton.addEventListener('click',closeDocument);
reader.addEventListener('pointerenter',event=>{
  if (event.pointerType==='mouse' && openCover) enteredWithMouse = true;
});
function checkMouseExit(event) {
  if (!openCover || event.pointerType!=='mouse') return;
  const box = reader.getBoundingClientRect();
  const inside = event.clientX>=box.left && event.clientX<box.right && event.clientY>=box.top && event.clientY<box.bottom;
  if (inside) enteredWithMouse = true;
  else if (enteredWithMouse || event.type==='pointerleave') closeDocument();
}
reader.addEventListener('pointerleave',checkMouseExit);
document.addEventListener('pointermove',checkMouseExit);
addEventListener('hashchange',displayDocument);
displayDocument();

}