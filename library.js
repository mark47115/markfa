(() => {
  const surface = document.querySelector('.reading-surface');
  const gameList = document.querySelector('#played-games .game-list');
  const gameRows = [...gameList.children];
  const genreButtons = [...document.querySelectorAll('[data-genre]')];
  const gameSearch = document.querySelector('#game-search');
  const gameResults = document.querySelector('#game-results');
  const gameEmpty = document.querySelector('#game-empty');
  const strip = document.getElementById('genres');
  const examples = {
    all: '가디언 테일즈', RPG: '던전앤파이터', MMORPG: '월드 오브 워크래프트',
    '액션·어드벤처': '데이브 더 다이버', '슈팅': '오버워치', '생존·제작': 'Core Keeper',
    '공포': 'Dead by Daylight', '전략·디펜스': '스타크래프트 II', '카드·보드': '하스스톤',
    '시뮬레이션': '프로스트펑크', '퍼즐·캐주얼': '쿠키런', '파티·협동': 'Among Us',
    '리듬': '리듬 닥터 (Rhythm Doctor)', '레이싱': '크레이지레이싱 카트라이더',
    MOBA: '리그 오브 레전드', '격투': 'TEKKEN 7', '방치형': 'AFK 아레나'
  };
  const images = new Map(gameRows.map(row => [row.dataset.name, row.querySelector('img')]));
  for (const button of genreButtons) {
    const image = images.get(examples[button.dataset.genre]);
    if (image) button.prepend(image.cloneNode());
  }
  const controls = document.createElement('div');
  controls.className = 'genre-controls';
  for (const direction of [-1, 1]) {
    const arrow = document.createElement('button');
    arrow.type = 'button';
    arrow.textContent = direction < 0 ? '‹' : '›';
    arrow.setAttribute('aria-label', direction < 0 ? '이전 장르 보기' : '다음 장르 보기');
    arrow.addEventListener('click', () => strip.scrollBy({left: direction * strip.clientWidth * .85}));
    controls.append(arrow);
  }
  document.querySelector('.library-toolbar').append(controls);
  function updateArrows() {
    controls.firstElementChild.disabled = strip.scrollLeft <= 1;
    controls.lastElementChild.disabled = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 1;
  }
  strip.addEventListener('scroll', updateArrows, {passive: true});
  new ResizeObserver(updateArrows).observe(strip);
  strip.addEventListener('keydown', event => {
    const position = genreButtons.indexOf(event.target);
    const step = {ArrowLeft: -1, ArrowRight: 1}[event.key];
    if (!step || position < 0) return;
    event.preventDefault();
    const target = genreButtons[position + step];
    target?.focus();
    target?.click();
  });
  let selectedGenre = 'all';
  let matchingGames = [];
  let revealedGames = 0;
  let gameFilterChanged = true;

  function filterGames() {
    const query = gameSearch.value.trim().toLocaleLowerCase();
    matchingGames = gameRows.filter(row => {
      const matchesGenre = selectedGenre === 'all' || row.dataset.genres.split(',').includes(selectedGenre);
      row.hidden = !(matchesGenre && row.dataset.name.toLocaleLowerCase().includes(query));
      return !row.hidden;
    });
    gameEmpty.hidden = matchingGames.length > 0;
    gameResults.textContent = `${selectedGenre === 'all' ? '전체' : selectedGenre}${query ? ' / 검색 결과' : ''} / ${matchingGames.length}개 게임`;
    gameFilterChanged = true;
    scheduleScrollMotion();
  }
  function syncGameRows(threshold) {
    const remainingScroll = Math.max(0, surface.scrollHeight - surface.scrollTop - surface.clientHeight);
    const readingLine = Math.max(threshold, surface.clientHeight - remainingScroll);
    let count = gameFilterChanged ? 0 : revealedGames;
    while (count > 0 && matchingGames[count - 1].getBoundingClientRect().top > readingLine) count--;
    while (count < matchingGames.length && matchingGames[count].getBoundingClientRect().top <= readingLine) count++;

    const start = gameFilterChanged ? 0 : Math.min(revealedGames, count);
    const end = gameFilterChanged ? matchingGames.length : Math.max(revealedGames, count);
    for (let i = start; i < end; i++) matchingGames[i].classList.toggle('in-view', i < count);
    revealedGames = count;
    gameFilterChanged = false;
  }
  genreButtons.forEach(button => button.addEventListener('click', () => {
    selectedGenre = button.dataset.genre;
    button.scrollIntoView({block: 'nearest', inline: 'nearest'});
    genreButtons.forEach(item => {
      const selected = item === button;
      item.classList.toggle('selected', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    filterGames();
  }));
  gameSearch.addEventListener('input', filterGames);

  let scrollFrame = 0;
  function syncScrollMotion() {
    scrollFrame = 0;
    syncGameRows(surface.clientHeight * .85);
  }
  function scheduleScrollMotion() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(syncScrollMotion);
  }
  surface.addEventListener('scroll', scheduleScrollMotion, {passive:true});
  window.addEventListener('resize', scheduleScrollMotion);
  window.addEventListener('pageshow', scheduleScrollMotion);
  if ('ResizeObserver' in window) {
    const reflow = new ResizeObserver(scheduleScrollMotion);
    reflow.observe(document.querySelector('main'));
    reflow.observe(gameList);
    reflow.observe(surface);
  }
  gameList.classList.add('game-drawing');
  filterGames();
})();
