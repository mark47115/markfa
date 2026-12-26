from pathlib import Path
import shutil

root = Path('public')
source = (root / 'index.html').read_text(encoding='utf-8')
reference = Path('dnf-portfolio/포트폴리오_자료')

# Share the DNF portfolio's navigation and document layout without its game-specific theme.
styles = (reference / '페이지.css').read_text(encoding='utf-8')
layout_start = styles.rindex('@media screen {', 0, styles.index('--folio-dock-space:'))
layout_end = styles.index('#dnf-affection .keyword-boxes', layout_start)
layout = styles[layout_start:layout_end] + Path('layout.css').read_text(encoding='utf-8')
(root / 'layout.css').write_text(layout, encoding='utf-8')
shutil.copyfile(reference / '페이지.js', root / 'navigation.js')
for asset in ['keywords.css', 'keywords.js', 'plans.js', 'library.js']:
    shutil.copyfile(asset, root / asset)
shutil.copytree('keyword-photos', root / 'keyword-photos', dirs_exist_ok=True)

pages = {
    'overview': ('index.html', '소개', [('home', '자기소개'), ('profile', '프로필'), ('keywords', '나의 키워드')]),
    'plans': ('plans.html', '기획서', [('portfolio', '문서 목록'), ('tavern-heros-project', 'Tavern Heros'), ('gate-siege-project', '게이트 공성전')]),
    'library': ('games.html', '플레이 기록', [('games', '게임 검색'), ('genres', '장르 선택'), ('game-results', '게임 목록')]),
    'details': ('profile.html', '세부 프로필', [('profile-details', '기본 정보'), ('education', '학력사항'), ('projects', '수행 프로젝트'), ('other-details', '특이 사항')]),
}


def write_page(key, content, extra_head=''):
    filename, title, sections = pages[key]
    dock = []
    for page, (file, label, _) in pages.items():
        current = ' aria-current="page"' if page == key else ''
        dock.append(f'<a href="{file}"{current}>{label}</a>')
    toc = ''.join(f'<a href="#{anchor}">{label}</a>' for anchor, label in sections)
    html = f'''<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title} | 정명훈 게임 기획 포트폴리오</title>
  <meta name="description" content="게임 기획자 정명훈의 포트폴리오 · {title}. Tavern Heros와 게이트 공성전 제작 문서, 프로젝트 경험과 플레이 기록.">
  <link rel="stylesheet" href="portfolio.css">
  <link rel="stylesheet" href="layout.css">
  <script defer src="navigation.js"></script>
  {extra_head}
</head>
<body data-page="{key}">
  <a class="skip-content" href="#main-content">본문으로 이동</a>
  <nav class="portfolio-dock" aria-label="포트폴리오 페이지">{''.join(dock)}</nav>
  <aside aria-label="{title} 페이지 목차">
    <details class="portfolio-toc" open><summary>목차</summary><nav aria-label="{title} 항목">{toc}</nav></details>
  </aside>
  <div class="reading-surface"><main id="main-content" tabindex="-1">
    {content}
  </main></div>
</body>
</html>'''
    (root / filename).write_text(html, encoding='utf-8')


def section(start, end):
    first = source.index(start)
    return source[first:source.index(end, first)]


intro = section('<section id="home"', '<section id="portfolio"')
intro = intro[:intro.index('<h1')] + '''<h1 id="feature-title"><span>“이번 턴엔 뭘 할까?”</span><span>그 고민을 설계합니다.</span></h1>
      <p class="intro-identity">로봇공학을 전공한 게임 기획자 <strong>정명훈</strong>입니다.</p>
      <p class="poster-premise">용병을 한 명 더 고용할까, 선술집을 키울까?<br>두 선택이 모두 매력적인 순간을 찾기 위해 직접 게임을 만들고 플레이합니다.</p>
      <div class="poster-actions">
        <a class="intro-primary" href="plans.html">게임 제작 문서 보기</a>
        <a href="#profile">프로필 보기</a>
      </div>
    </div>
  </div>
</section>
''' + intro[intro.index('<section id="profile"'):]
intro = intro.replace('href="#profile-details"', 'href="profile.html"').replace('>↓</span>', '>→</span>')
intro = intro.replace('최우수 디자인 선정, 특허 등록', '최우수 디자인 선정, 특허 공개')
intro += Path('keywords.html').read_text(encoding='utf-8')
write_page('overview', intro, '''<link rel="stylesheet" href="keywords.css?v=pages">
  <script defer src="keywords.js"></script>
  <script>
    function followPreviousLink() {
      const destinations = {
        '#portfolio': 'plans.html', '#production-docs': 'plans.html',
        '#tavern-heros-project': 'plans.html', '#gate-siege-project': 'plans.html',
        '#games': 'games.html', '#played-games': 'games.html', '#profile-details': 'profile.html'
      };
      const page = destinations[location.hash];
      if (page) location.replace(page + location.hash);
    }
    followPreviousLink();
    addEventListener('hashchange', followPreviousLink);
  </script>''')

write_page('plans', Path('plans.html').read_text(encoding='utf-8'), '<script defer src="plans.js"></script>')

games = section('<section id="games"', '<section id="profile-details"')
games = games.replace('<h2>플레이한 게임</h2>', '<h1>플레이 기록</h1>')
games = games.replace('class="genre-filters"', 'id="genres" class="genre-filters"')
write_page('library', games, '<script defer src="library.js"></script>')

details = section('<section id="profile-details"', '</main>')
details = details.replace('<h2 id="profile-details-title">세부 프로필</h2>', '<h1 id="profile-details-title">세부 프로필</h1>')
for anchor, label in pages['details'][2][1:]:
    details = details.replace(f'<h2>{label}</h2>', f'<h2 id="{anchor}">{label}</h2>')
write_page('details', details)

for name in ['tavern', 'gate']:
    page = root / 'read' / name / 'index.html'
    page.write_text(page.read_text(encoding='utf-8').replace('</head>', '<style>html,body{overscroll-behavior-y:contain}</style></head>'), encoding='utf-8')
for name in ['raid', 'journal']:
    shutil.rmtree(root / 'read' / name)
shutil.copytree('dnf-portfolio', root / 'dnf-portfolio', dirs_exist_ok=True)
