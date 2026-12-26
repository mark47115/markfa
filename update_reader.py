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

design = root / 'design'
shutil.copytree('design', design, dirs_exist_ok=True)
pdf_titles = {
    'raid': '레이드 시뮬레이션',
    'afterglow': '잔광의 항전',
    'squad': '스쿼드 파티',
    'cookie': '소원나무',
}
for slug, title in pdf_titles.items():
    folder = design / slug
    slides = sorted(folder.glob('*.webp'))
    images = []
    for number, slide in enumerate(slides, 1):
        loading = 'eager' if number == 1 else 'lazy'
        images.append(f'<img src="{slide.name}" alt="{title} {number}쪽" '
                      f'width="1920" height="1080" loading="{loading}">')
    (folder / 'index.html').write_text(f'''<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title} | 게임 기획 문서</title>
  <link rel="stylesheet" href="../reader.css">
</head>
<body class="pdf-reader">
  <header>
    <h1>{title}</h1>
    <span><span id="page">1</span> / {len(slides)}</span>
    <button id="zoom" type="button" aria-controls="slides" aria-pressed="false">확대</button>
    <a href="original.pdf" target="_blank" rel="noopener">원본 PDF 열기 ↗</a>
  </header>
  <main class="viewport" tabindex="0" aria-label="{title} 미리보기">
    <div id="slides" class="slides">{''.join(images)}</div>
  </main>
  <script src="../slides.js"></script>
</body>
</html>''', encoding='utf-8')

# The supplied journal starts with its title and styles, without an HTML document shell.
journal = (design / 'journal.html').read_text(encoding='utf-8')
journal_head = '''<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>html, body {overscroll-behavior-y: contain} body {padding-bottom: 76px}</style>
'''
(design / 'journal.html').write_text(
    journal_head + journal.replace('</style>', '</style></head><body>', 1) + '</body></html>',
    encoding='utf-8',
)

pages = {
    'overview': ('index.html', '소개', [('home', '자기소개'), ('profile', '프로필'), ('keywords', '나의 키워드')]),
    'plans': ('plans.html', '기획서', [
        ('portfolio', '게임 기획 문서'),
        *((slug + '-project', title) for slug, title in pdf_titles.items()),
        ('journal-project', '함께 쌓아가는 도감'), ('battlefield-project', '낙화의 전장'),
        ('production-docs', '제작 게임 소개'),
        ('tavern-heros-project', 'Tavern Heros'), ('gate-siege-project', '게이트 공성전'),
    ]),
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
  <meta name="description" content="게임 기획자 정명훈의 포트폴리오 · {title}. 게임 기획 문서와 제작 게임 소개, 프로젝트 경험과 플레이 기록.">
  <link rel="stylesheet" href="portfolio.css">
  <link rel="stylesheet" href="layout.css?v=plans-2">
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
        <a class="intro-primary" href="plans.html">기획서와 제작 게임 보기</a>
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
        '#raid-project': 'plans.html', '#afterglow-project': 'plans.html',
        '#squad-project': 'plans.html', '#cookie-project': 'plans.html',
        '#journal-project': 'plans.html', '#battlefield-project': 'plans.html',
        '#tavern-heros-project': 'plans.html', '#gate-siege-project': 'plans.html',
        '#games': 'games.html', '#played-games': 'games.html', '#profile-details': 'profile.html'
      };
      const page = destinations[location.hash];
      if (page) location.replace(page + location.hash);
    }
    followPreviousLink();
    addEventListener('hashchange', followPreviousLink);
  </script>''')

write_page('plans', Path('plans.html').read_text(encoding='utf-8'), '<script defer src="plans.js?v=plans-2"></script>')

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
