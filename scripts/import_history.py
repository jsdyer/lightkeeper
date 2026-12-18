"""Local historical List of Lights extraction. No PDF libraries in the normal build."""
from collections import Counter, defaultdict
from hashlib import sha256
from pathlib import Path
import argparse
import json
import re
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'web/history/atlantic.json'
CATALOGUE = 'https://www.publications.gc.ca/site/eng/9.507432/publication.html'
NUM = re.compile(r'\d{1,4}(?:\.\d{1,4})?')
INTL = re.compile(r'H\d{3,4}(?:\.\d{1,3})?')
MONTH = re.compile(r'(0[1-9]|1[012])/(20\d\d)')
CHARACTER = re.compile(r'(F|Fl|LFl|Iso|Oc|Q|VQ|Mo)(\([A-Z0-9]+\))? ([RWYG])(?: (\d+(?:\.\d+)?)s?| [.…]+)')
# Transcribed from the scan and checked against the printed rows. PDF page
# numbers below include the front matter. Never use its OCR as a data feed.
SCAN = [
    ('15',23,'White Horse Islet','H4181.5','Fl','G',12,13.4,4),
    ('100',32,'Partridge Island','H4082','Fl','W',7.5,35.3,19),
    ('193',39,'Black Rock','H3932','Fl(2)','W',12,15.9,12),
    ('480',68,'Croucher Island','H3664','Fl','W',12,27.4,6),
    ('486',68,"Peggy's Cove Wharf",'H3661','F','G',None,4.2,7),
    ('487',68,"Peggy's Point",'H3660','Fl','R',5,22,10),
    ('498',69,'Terence Bay','H3650','F','R',None,14.6,8),
    ('501',70,'Pennant Harbour','H3646','F','G',None,10.2,7),
    ('507',71,'Sambro','H3632','Fl','W',6,42.7,23),
    ('513',72,'Chebucto Head','H3600','Fl','W',20,47.8,13),
    ('545',74,'Devils Island','H3596','Fl','W',10,17.8,7),
    ('881',112,'Henry Island','H1222','Fl','W',4,61,9),
    ('1275',163,'Black Point','H1556','Oc(2)','Y',10,17.6,12),
]


def numeric(s):
    if re.fullmatch(r'\d+(?:\.\d+)?', s):
        return int(s) if '.' not in s else float(s)
    if re.fullmatch(r'[.…]*', s):
        return None
    raise ValueError(s)


def read_row(words, y, stop, modern):
    # January 2026 introduced a new column layout. Keep only full single-line
    # signals. The name may wrap on successive 8-point lines in column 2.
    x1, x2, x3, x4 = (232,302,333,369) if modern else (226,291,326,362)
    region = [(x,top,(x+end)/2,word) for x,top,end,word in words if y-2 <= top < stop-2]
    ids = [s for x,top,mid,s in region if x<85 and y+4 < top < y+12 and INTL.fullmatch(s)]
    if len(ids)>1:
        return 'identifier'
    if any(87<=x<166 and t<y+20 and re.search(r'[\ue000-\uf8ff]',s) for x,t,m,s in region):
        return 'shared name or symbol'
    names = []
    for line in range(9):
        parts = [s for x,t,m,s in region if 87 <= x < (167 if modern else 161)
                 and m < (168 if modern else 161) and abs(t-y-8.1*line)<2.5]
        if not parts or parts[0].lower().startswith('racon'):
            break
        names.extend(parts)
    name = ' '.join(names)
    if not name or name[0].islower() or len(name)>150 or not any(ch.isalpha() for ch in name):
        return 'name'
    def column(lo,hi):
        return ' '.join(s for x,t,m,s in region if lo <= m < hi and abs(t-y)<2)
    char = column(x1,x2).replace(' s','s')
    match = CHARACTER.fullmatch(char)
    if not match or bool(match[4]) == (match[1]=='F'):
        return 'complex or missing signal'
    if any(x1<=m<x4 and t>=y+3 and t<y+14 for x,t,m,s in region):
        return 'multi-line signal or measurement'
    try:
        height = numeric(column(x2,x3))
        nominal = numeric(column(x3,x4))
    except ValueError:
        return 'measurement'
    return (name, ids[0] if ids else None, match[1]+(match[2] or ''), match[3],
            numeric(match[4] or ''),height,nominal)


def read_page(page, words, modern):
    numbers = sorted((y,s) for x,y,b,s in words if x<86 and 140<y<724 and NUM.fullmatch(s))
    if not numbers:
        return None, []
    corrections = [MONTH.fullmatch(w) for x,y,b,w in words if y>720 and MONTH.fullmatch(w)]
    if len(corrections)!=1:
        raise ValueError(f'Unrecognized correction date at PDF page {page}')
    correction = corrections[0][2]+'-'+corrections[0][1]
    rows=[]
    for i,(y,num) in enumerate(numbers):
        stop = numbers[i+1][0] if i+1<len(numbers) else 725
        rows.append((num,page,read_row(words,y,stop,modern)))
    return correction,rows


def extract(pages, stamp):
    candidates = []
    dates = {}
    for page,words in pages:
        correction, rows = read_page(page, words, stamp>='2026-01')
        if rows:
            dates[str(page)] = correction
            candidates.extend(rows)
    appearances = Counter(n for n,p,s in candidates)
    skipped = Counter()
    kept = []
    for n,p,s in candidates:
        if appearances[n]>1:
            skipped['ambiguous number']+=1
        elif isinstance(s,str):
            skipped[s]+=1
        else:
            kept.append((n,p,*s))
    return kept,dates,dict(skipped)


def pages_from_pdf(doc):
    for page in doc:
        raw=page.get_text('words')
        if 'Characteristics' not in [w[4] for w in raw] or not any(w[0]<90 and w[4]=='No.' for w in raw):
            continue
        yield page.number+1, [[round(w[0],1),round(w[1],1),round(w[2],1),w[4]] for w in raw
                             if w[0]<372 or (w[1]>720 and re.search(r'\d\d/20\d\d',w[4]))]


def load_edition(path, source):
    # PyMuPDF is an optional, local-only dependency. Never serve the source PDFs.
    import pymupdf
    pdf = path / Path(urlsplit(source['url']).path).name
    if sha256(pdf.read_bytes()).hexdigest() != source['sha256']:
        raise ValueError(f"Unreviewed source for {source['issue']}")
    with pymupdf.open(pdf) as doc:
        if len(doc) != source['pages']:
            raise ValueError('Page count differs from the manifest')
        stamp = source['issue']
        if stamp in ('2001', '2013'):
            return [], {}, {}
        if stamp == '2009':
            return SCAN, {str(row[1]):'2009-05' for row in SCAN}, {}
        return extract(pages_from_pdf(doc), stamp)


def compile_archive(manifest, read):
    snapshot = json.loads((ROOT / 'web/data/lights.json').read_text())
    stations = defaultdict(dict)
    editions = []
    for i,src in enumerate(manifest):
        rows,dates,skipped = read(src)
        kind = {'2001':'intro','2009':'selection','2013':'intro'}.get(src['issue'],'monthly')
        editions.append(dict(**src,kind=kind,corrections=dates,observations=len(rows),skipped=skipped))
        for number, page, *values in rows:
            pages=stations[number].setdefault(tuple(values),[None]*len(manifest))
            if pages[i] is not None:
                raise ValueError('Duplicate page assignment')
            pages[i]=page
    result = {}
    for n, variants in sorted(stations.items(),key=lambda x: (float(x[0]), x[0])):
        result[n] = [dict(name=name, international=international, rhythm=rhythm, colour=colour,
                          period=period, focalHeight=height, nominalRange=nominal, pages=pages)
                     for (name,international,rhythm,colour,period,height,nominal),pages in variants.items()]
    return dict(catalogue=CATALOGUE,retrieved='2026-12-18',volume='Atlantic Coast',
                warning='Historical excerpts only. Never use for navigation.',
                licence=snapshot['licence'],attribution=snapshot['attribution'],
                units=dict(period='seconds',focalHeight='metres',nominalRange='nautical miles'),
                editions=editions,lights=result)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path, help='Directory with all 33 reviewed PDFs, outside this repository')
    parser.add_argument('--check',action='store_true',help='Reproduce published data without writing')
    args=parser.parse_args()
    if args.folder.resolve().is_relative_to(ROOT):
        parser.error('Keep PDF sources outside the project')
    manifest=json.loads(Path(__file__).with_name('history-sources.json').read_text())
    archive=compile_archive(manifest,lambda src:load_edition(args.folder,src))
    from history_checks import validate
    validate(archive)
    if args.check:
        if archive!=json.loads(OUT.read_text()):
            raise SystemExit('Historical data differs from the published file')
    else:
        temporary=OUT.with_suffix('.tmp')
        temporary.write_text(json.dumps(archive,separators=(',',':'),ensure_ascii=False)+'\n')
        temporary.replace(OUT)
    print(len(archive['lights']), 'numbers across', len(archive['editions']), 'catalogue PDFs')
