"""Validate the fixed historical edition, independently from the live NOTMAR refresh."""
from collections import Counter, defaultdict
import hashlib
import json
import re
import unicodedata

REVIEWED = '59c4d50a2e39370f41441a325d57959a6c390e83fb5cf2d92815895fcc4c2513'


def require(condition):
    if not condition:
        raise ValueError('Unexpected historical light record. Recheck the edition and page against the source.')


def validate(data, *, pinned=True):
    editions = data['editions']
    expected = ['2001','2009','2013'] + [f'{i//12}-{i%12 + 1:02}' for i in range(2023*12+7,2026*12+1)]
    require([src['issue'] for src in editions] == expected)
    require(data['retrieved']=='2026-12-18' and 'Never use for navigation' in data['warning'])
    require('Canadian Coast Guard Open Information Licence' in data['attribution'])
    for i,src in enumerate(editions):
        require(src['url'].startswith('https://publications.gc.ca/collections/') and src['url'].endswith('.pdf'))
        require(src['kind']=={0:'intro',1:'selection',2:'intro'}.get(i,'monthly'))
        require(0<src['dictionary']<=src['pages'] and re.fullmatch('[0-9a-f]{64}',src['sha256']))
        require(src['observations']==[0,13,0][i] if i<3 else src['observations']>2900)
        for page, stamp in src['corrections'].items():
            require(0<int(page)<=src['pages'] and re.fullmatch(r'20\d\d-(?:0[1-9]|1[012])',stamp))
            require(stamp=='2009-05' if i==1 else stamp<=src['issue'])
    counts = Counter()
    for num,variants in data['lights'].items():
        require(re.fullmatch(r'\d{1,4}(?:\.\d{1,4})?', num) and variants)
        seen = set()
        for row in variants:
            require(0<len(row['name'])<150 and row['name'][0].isalpha())
            require(row['international'] is None or re.fullmatch(r'H\d{3,4}(?:\.\d{1,3})?', row['international']))
            require(re.fullmatch(r'(?:F|Fl|LFl|Iso|Oc|Q|VQ|Mo)(?:\([0-9A-Z]+\))?', row['rhythm']))
            require(row['colour'] in {'W','Y','R','G'})
            require((row['period'] is None)==(row['rhythm']=='F'))
            for k in ('period','nominalRange','focalHeight'):
                v = row[k]
                require(v is None or (type(v) in (float,int) and 0<v<200))
            require(len(row['pages'])==len(editions) and any(row['pages']))
            for i,page in enumerate(row['pages']):
                if page is None:
                    continue
                require(type(page) is int and str(page) in editions[i]['corrections'] and i not in seen)
                seen.add(i)
                counts[i]+=1
    require(all(counts[i]==src['observations'] for i,src in enumerate(editions)))
    if pinned:
        digest=hashlib.sha256(json.dumps(data,separators=(',',':'),sort_keys=True).encode()).hexdigest()
        require(digest==REVIEWED)


def matched_profiles(archive, lights):
    # Only offer a profile link for an unambiguous Atlantic list number and a
    # matching latest indexed name. No coordinates or archival rows are merged.
    def label(value):
        return ''.join(c for c in unicodedata.normalize('NFKC',value).casefold() if c.isalnum())
    grouped=defaultdict(list)
    for light in lights:
        if light['id'].startswith('atl-'):
            grouped[light['number']].append(light)
    pairs={}
    for num, group in grouped.items():
        if len(group)!=1:
            continue
        for row in archive['lights'].get(num,[]):
            if row['pages'][-1] and label(row['name'])==label(group[0]['name']):
                pairs[num]=group[0]
    return pairs
