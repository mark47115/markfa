import base64
import json
from pathlib import Path, PurePosixPath
import re
import shutil
from battlefield import publish_workbook

root = Path('public')
source = (root / 'index.html').read_text(encoding='utf-8')
patent = '딜레이를 부여하는 소통 AI 로봇 시스템'
patent_url = 'https://patents.google.com/patent/KR20250118269A/ko'
source = source.replace(
    f'>{patent}<',
    f'><a href="{patent_url}" target="_blank" rel="noopener">{patent} ↗</a><',
)
reference = Path('dnf-portfolio/포트폴리오_자료')

# Reuse the DNF portfolio's document cards independently of its sidebar and navigation.
styles = (reference / '페이지.css').read_text(encoding='utf-8')
layout_start = styles.index('.overview-tools dd,.keyword-boxes', styles.index('--folio-dock-space:'))
layout_end = styles.index('#dnf-affection .keyword-boxes', layout_start)
layout = styles[layout_start:layout_end] + Path('layout.css').read_text(encoding='utf-8')
(root / 'layout.css').write_text(layout, encoding='utf-8')
for asset in ['keywords.css', 'keywords.js', 'plans.js', 'library.js']:
    shutil.copyfile(asset, root / asset)
shutil.copytree('keyword-photos', root / 'keyword-photos', dirs_exist_ok=True)

design = root / 'design'
shutil.copytree('design', design, dirs_exist_ok=True)
publish_workbook(design)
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


def publish_doppler(folder):
    """Serve the original report's illustrations and action frames on demand."""
    report = Path('doppler.html').read_text(encoding='utf-8')
    body, loader = report.split('<div id="offline-loading"', 1)
    bundle, actions = loader.split('<script>window.dopplerActions=', 1)
    chunks = re.findall(
        r'<script type="application/octet-stream">([^<]+)</script>\s*'
        r'<script>dopplerMedia\.unpack\((\[.*?\]),\d+\)</script>', bundle
    )
    extensions = {'image/avif': '.avif', 'image/svg+xml': '.svg', 'application/zip': '.zip'}
    urls = {}
    written = set()
    for data, manifest in chunks:
        offset = 0
        for key, mime, length in json.loads(manifest):
            # One archive key is a parent-relative workspace path, never a public filename.
            if mime == 'application/zip':
                name = 'illustrated.zip' if key == 'media/illustrated.zip' else 'comments.zip'
                path = PurePosixPath('media', name)
            else:
                if not re.fullmatch(r'media/(?:[\w-]+/)*[\w-]+\.\w+', key):
                    raise ValueError(f'Unexpected Doppler asset name: {key}')
                path = PurePosixPath(key).with_suffix(extensions[mime])
            if path in written or key in urls:
                raise ValueError(f'Duplicate Doppler asset: {path}')
            target = folder / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(base64.b64decode(data[offset:offset+length], validate=True))
            offset += length
            urls[key] = path.as_posix()
            written.add(path)
        if offset != len(data):
            raise ValueError('Doppler media length mismatch')

    def link(match):
        tag, key = match.groups()
        attribute = 'src' if tag.startswith('<img') else 'href'
        return f'{tag}{attribute}="{urls[key]}"'

    body = re.sub(r'(<(?:a|img)\s[^>]*?)data-media="([^"]+)"', link, body)
    if 'data-media=' in body or 'media/stills/cover.jpg' not in urls:
        raise ValueError('Missing Doppler report media')
    body = body.replace('</head>', '<style>html,body{overscroll-behavior-y:contain}</style></head>')
    # The interactive monster viewer requests frames dynamically by their original paths.
    resolver = r'''<script>const dopplerMedia = path => path.replace(/\.(gif|png|jpg)$/, ".avif");
window.dopplerActions='''
    actions = actions.replace('<script>dopplerMedia.finish()</script>', '')
    (folder / 'index.html').write_text(body + resolver + actions, encoding='utf-8')


publish_doppler(root / 'read' / 'doppler')

pages = {
    'overview': ('index.html', '소개'),
    'plans': ('plans.html', '기획서'),
    'library': ('games.html', '플레이 기록'),
    'details': ('profile.html', '세부 프로필'),
}


def write_page(key, content, extra_head=''):
    filename, title = pages[key]
    dock = []
    for page, (file, label) in pages.items():
        current = ' aria-current="page"' if page == key else ''
        dock.append(f'<a href="{file}"{current}>{label}</a>')
    html = f'''<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title} | 정명훈 게임 기획 포트폴리오</title>
  <meta name="description" content="게임 기획자 정명훈의 포트폴리오 · {title}. 게임 기획 문서와 제작 게임 소개, 프로젝트 경험과 플레이 기록.">
  <link rel="stylesheet" href="portfolio.css">
  <link rel="stylesheet" href="layout.css?v=order-3">
  {extra_head}
</head>
<body data-page="{key}">
  <a class="skip-content" href="#main-content">본문으로 이동</a>
  <nav class="portfolio-dock" aria-label="포트폴리오 페이지">{''.join(dock)}</nav>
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
intro = intro[:intro.index('<h1')] + '''<h1 id="feature-title"><span>회사가 원하는, 게임에 필요한 것을</span> <span>기획하고 설계합니다</span></h1>
      <p class="intro-identity">회사의 니즈를 충족시켜 드리는 <span>기획자 <strong>정명훈</strong>입니다.</span></p>
      <p class="poster-premise">데이터를 기반으로 문제를 파악하고 회사가 원하는 방식으로 해결합니다.</p>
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
# Reuse the original desktop and mobile diagrams, including their node coordinates.
tree = section('<figure class="workspace-tree"', '<figcaption><span class="tree-description">')
tree += '''<figcaption>
  <span class="tree-description">My Workspace에서 Codex는 Tripo, Meshy, Higgsfield, Blender로 에셋을 제작합니다. Claude Code는 Blender, Unity, Unreal Engine, Cascadeur로 액션을 제작하고 게임을 구현합니다.</span>
  <span id="path-caption" aria-live="polite">Codex와 Claude Code는 Blender를 함께 사용합니다.</span>
</figcaption></figure>'''
intro += Path('keywords.html').read_text(encoding='utf-8').replace('<!-- workspace-tree -->', tree)
write_page('overview', intro, '''<link rel="stylesheet" href="keywords.css?v=workspace-1">
  <script defer src="keywords.js?v=workspace-1"></script>
  <script>
    function followPreviousLink() {
      const destinations = {
        '#portfolio': 'plans.html', '#production-docs': 'plans.html',
        '#raid-project': 'plans.html', '#afterglow-project': 'plans.html',
        '#squad-project': 'plans.html', '#cookie-project': 'plans.html',
        '#journal-project': 'plans.html', '#battlefield-project': 'plans.html',
        '#dungeon-project': 'plans.html',
        '#tavern-heros-project': 'plans.html', '#gate-siege-project': 'plans.html',
        '#doppler-project': 'plans.html',
        '#games': 'games.html', '#played-games': 'games.html', '#profile-details': 'profile.html'
      };
      const page = destinations[location.hash];
      if (page) location.replace(page + location.hash);
    }
    followPreviousLink();
    addEventListener('hashchange', followPreviousLink);
  </script>''')

write_page('plans', Path('plans.html').read_text(encoding='utf-8'), '<script defer src="plans.js?v=excel-3"></script>')

games = section('<section id="games"', '<section id="profile-details"')
games = games.replace('<h2>플레이한 게임</h2>', '<h1>플레이 기록</h1>')
games = games.replace('class="genre-filters"', 'id="genres" class="genre-filters"')
write_page('library', games, '<script defer src="library.js"></script>')

details = section('<section id="profile-details"', '</main>')
details = details.replace('<h2 id="profile-details-title">세부 프로필</h2>', '<h1 id="profile-details-title">세부 프로필</h1>')
for anchor, label in [('education', '학력사항'), ('projects', '수행 프로젝트'), ('other-details', '특이 사항')]:
    details = details.replace(f'<h2>{label}</h2>', f'<h2 id="{anchor}">{label}</h2>')
write_page('details', details)

for name in ['tavern', 'gate']:
    page = root / 'read' / name / 'index.html'
    page.write_text(page.read_text(encoding='utf-8').replace('</head>', '<style>html,body{overscroll-behavior-y:contain}</style></head>'), encoding='utf-8')
for name in ['raid', 'journal']:
    shutil.rmtree(root / 'read' / name)
shutil.copytree('dnf-portfolio', root / 'dnf-portfolio', dirs_exist_ok=True)
