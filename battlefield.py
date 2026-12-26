"""Publish the five illustrated sheets of the battlefield proposal as web pages."""
from collections import defaultdict
from html import escape
from itertools import groupby
from pathlib import PurePosixPath
import re
import xml.etree.ElementTree as ET
from zipfile import ZipFile


def read_sheet(book, number, strings, media):
    # B:G contain the workbook's repeated heading and sheet navigation.
    # Keep the body cells in row order and use the drawing anchors for illustrations.
    sheet = ET.fromstring(book.read(f'xl/worksheets/sheet{number}.xml'))
    rows = defaultdict(list)
    for cell in sheet.iterfind('.//{*}c'):
        address = cell.get('r')
        if address[0] < 'I':
            continue
        if cell.get('t') == 's':
            value = strings[int(cell.findtext('{*}v'))]
        else:
            value = ''.join(t.text or '' for t in cell.iterfind('.//{*}t'))
        if value:
            rows[int(address[1:])].append((int(cell.get('s')), escape(value)))

    drawing = ET.fromstring(book.read(f'xl/drawings/drawing{number}.xml'))
    rels = ET.fromstring(book.read(f'xl/drawings/_rels/drawing{number}.xml.rels'))
    files = {r.get('Id'): PurePosixPath(r.get('Target')).name for r in rels}
    for item in drawing:
        pic = item.find('{*}pic')
        if pic is None:
            continue
        link = pic.find('.//{*}blip').get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}embed')
        name = files[link]
        if not re.fullmatch(r'[\w-]+\.(?:png|jpeg)', name):
            raise ValueError(name)
        (media / name).write_bytes(book.read('xl/media/' + name))
        row = int(item.findtext('{*}from/{*}row')) + 1
        rows[row].append(('image', name))
    return [rows[r] for r in sorted(rows)]


def picture(name, label):
    url = 'battlefield/' + name
    load = 'fetchpriority="high"' if name == 'fig-f-cover.png' else 'loading="lazy"'
    return (f'<a class="figure" href="{url}" target="_blank" rel="noopener" title="원본 크기로 보기">'
            f'<img {load} src="{url}" alt="{label}"></a>')


def row_type(row):
    style = row[0][0]
    if style in (49, 51):
        return 'table'
    if style in (59, 60):
        return 'notes'
    return style


def render_sheet(number, title, rows):
    """Map the source's heading, table, callout and figure cell styles to HTML."""
    yield f'<section id="sheet-{number}" aria-label="{title}" tabindex="-1">'
    label = title
    for kind, group in groupby(rows, row_type):
        lines = list(group)
        if kind == 'table':
            count = len(lines[0])
            if any(len(row) != count for row in lines):
                raise ValueError('Uneven table in ' + title)
            yield f'<div class="table-wrap" tabindex="0"><table class="cols-{count}">'
            for row in lines:
                yield '<tr>'
                for style, text in row:
                    tag, scope = {49: ('th',' scope="col"'), 51: ('th',' scope="row"'), 50: ('td','')}[style]
                    yield f'<{tag}{scope}>{text}</{tag}>'
                yield '</tr>'
            yield '</table></div>'
        elif kind == 'notes':
            yield '<dl>'
            for row in lines:
                for style, text in row:
                    if style == 59:
                        yield f'<dt>{text}</dt>'
                    else:
                        yield f'<dd>{text}</dd>'
            yield '</dl>'
        elif kind == 53:
            # The two map pictures have different top anchors in Excel.
            yield '<div class="comparison">'
            for i, (_, caption) in enumerate(lines[0], 1):
                yield f'<figure><figcaption>{caption}</figcaption>{picture(f"image{i}.png", caption)}</figure>'
            yield '</div>'
        elif kind == 'image':
            for row in lines:
                for _, name in row:
                    if name not in ('image1.png', 'image2.png'):
                        alt = '서버 경쟁 전장, 출발선은 같게, 참여율은 높게' if name == 'fig-f-cover.png' else label
                        yield picture(name, alt)
        elif kind == 58:
            yield '<footer>'
            for style, text in lines[0]:
                target = number if style == 58 else number + 1
                yield f'<a href="#sheet-{target}">{text}</a>'
            yield '</footer>'
        else:
            tag = {55: 'h2', 61: 'h3', 54: 'p', 48: 'p'}[kind]
            for row in lines:
                text = row[0][1]
                if tag != 'p':
                    label = text
                yield f'<{tag}>{text}</{tag}>'
    yield '</section>'


def publish_workbook(design):
    media = design / 'battlefield'
    media.mkdir(exist_ok=True)
    tabs, sheets = [], []
    with ZipFile(design / 'battlefield.xlsx') as book:
        manifest = ET.fromstring(book.read('xl/workbook.xml'))
        strings = [''.join(item.itertext()) for item in ET.fromstring(book.read('xl/sharedStrings.xml'))]
        short = ['개요', '콘텐츠', '문제점', '개선안', '해설']
        for number, sheet in enumerate(manifest.find('{*}sheets'), 1):
            title = escape(sheet.get('name'))
            tabs.append(f'<a href="#sheet-{number}"><span>{title}</span><b>{short[number-1]}</b></a>')
            rows = read_sheet(book, number, strings, media)
            sheets.extend(render_sheet(number, title, rows))
    template = (design / 'battlefield.html').read_text(encoding='utf-8')
    page = template.replace('<!-- tabs -->', '\n'.join(tabs)).replace('<!-- sheets -->', '\n'.join(sheets))
    (design / 'battlefield.html').write_text(page, encoding='utf-8')
