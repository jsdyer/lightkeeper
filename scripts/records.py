"""Build stable, offline light profiles and find exact nearest neighbours by published position."""
import json
from history_checks import validate as validate_history, matched_profiles
from bisect import bisect_left
from collections import defaultdict
from datetime import datetime
from hashlib import sha256
from html import escape
from math import asin, cos, isclose, radians, sin, sqrt
import re
from urllib.parse import urlencode
from xml.etree import ElementTree as ET

BASE = 'https://coolcode.ca/lightkeeper/records/'
KEY = re.compile(r'[a-z0-9]+(?:-[a-z0-9]+)*')
COLOURS = {'W':'white', 'R':'red', 'G':'green', 'Y':'yellow', 'Bu':'blue', 'Or':'orange', 'Am':'amber'}
GUIDE = 'https://www.canada.ca/en/canadian-coast-guard/corporate/publications/canadian-aids-navigation-system-2023.html'


def number(value):
    return f'{value:g}'


def key(light):
    value = light['id'].replace('.', '-d-')
    if not KEY.fullmatch(value):
        raise ValueError('Unexpected light identifier')
    return value


def signature(light):
    return ' '.join([light['rhythm'], light['colour']] + ([number(light['period'])+'s'] if light['period'] else []))


def interpretation(light):
    rhythm = light['rhythm']
    colours = ', '.join(COLOURS.get(k,k) for k in light['colour'].split())
    period = light['period']
    if ' ' in light['colour']:
        return f'The entry lists several colour indications ({colours}). Read the official section for how the indications apply at this position.'
    forms = {'F':f'A steady {colours} light.', 'Fl':f'A single {colours} flash.', 'LFl':f'A single long {colours} flash.',
             'Q':f'A quick-flashing {colours} light.', 'VQ':f'A very quick-flashing {colours} light.',
             'Oc':f'A {colours} light interrupted by an eclipse. The light lasts longer than the darkness.',
             'Iso':f'A {colours} light with equal light and dark intervals.',
             'Mo(A)':f'The {colours} light spells Morse A with a short flash followed by a long flash.',
             'Mo(D)':f'The {colours} light spells Morse D with a long flash and two short flashes.',
             'Fl(2+1)':f'Two {colours} flashes followed by one separate flash.',
             'Q(6) + LFl':f'Six quick {colours} flashes followed by a long flash.',
             'VQ(6) + LFl':f'Six very quick {colours} flashes followed by a long flash.'}
    phrase = forms.get(rhythm)
    group = re.fullmatch(r'(Fl|Q|VQ|Oc)\((\d+)\)', rhythm)
    if group:
        modifier = {'Fl':'', 'Q':' quick', 'VQ':' very quick', 'Oc':''}[group[1]]
        phrase = (f'A {colours} light with {group[2]} eclipses in each group.' if group[1]=='Oc'
                  else f'A group of {group[2]}{modifier} {colours} flashes.')
    if not phrase:
        phrase = f'The Coast Guard lists the {colours} signal as {rhythm}. See the original table for its full pattern.'
    if period and rhythm != 'F':
        return phrase + (' The cycle repeats every second.' if period == 1 else f' The complete cycle repeats every {number(period)} seconds.')
    return phrase


def distance(a,b):
    rad = radians(1)
    h = sin((a['lat']-b['lat'])*rad/2)**2 + cos(a['lat']*rad)*cos(b['lat']*rad)*sin((a['lon']-b['lon'])*rad/2)**2
    return 12742 * asin(sqrt(min(1,h)))


class Neighbours:
    def __init__(self, records):
        self.rows = sorted(records, key=lambda r:r['lat'])
        self.latitudes = [r['lat'] for r in self.rows]

    def closest(self, light, count):
        # Absolute latitude separation is a lower bound on great-circle distance.
        # Visit candidates in ascending lower-bound order and stop once no closer
        # result is possible. The secondary ID ordering breaks co-located ties.
        right = bisect_left(self.latitudes,light['lat'])
        left = right-1
        best = []
        while left >= 0 or right < len(self.rows):
            below = light['lat']-self.latitudes[left] if left>=0 else float('inf')
            above = self.latitudes[right]-light['lat'] if right<len(self.rows) else float('inf')
            if len(best)==count and 6371*radians(min(above,below)) > best[-1][0]:
                break
            if below <= above:
                other=self.rows[left]
                left-=1
            else:
                other=self.rows[right]
                right+=1
            if other['id'] != light['id']:
                best.append((distance(light,other),other['id'],other))
                best.sort(key=lambda item:(item[0],item[1]))
                del best[count:]
        return [(d,r) for d,_,r in best]


def htmlpage(route,title,summary,body):
    root = '../../' if route else '../'
    canonical = BASE + route
    return f'''<!doctype html>
<html lang="en-CA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{escape(title)} · Lightkeeper</title><meta name="description" content="{escape(summary,quote=True)}"><meta property="og:title" content="{escape(title)}"><meta property="og:description" content="{escape(summary,quote=True)}"><meta property="og:url" content="{canonical}"><meta property="og:type" content="article"><link rel="icon" href="{root}beacon.svg"><link rel="canonical" href="{canonical}"><link rel="stylesheet" href="{root}style.css"><script defer src="/assets/tool-metrics.js" referrerpolicy="no-referrer"></script></head>
<body class="records-page" data-tool="lightkeeper"><header><nav aria-label="Site"><a href="{root}"><img src="{root}beacon.svg" width="34" height="34" alt=""> Lightkeeper</a><a href="{root}records/">Light directory</a><a href="{root}keepers/">Keepers today</a><a href="{root}navigation-fees/">Ship fees</a></nav></header><main>{body}</main><footer><p><a href="https://coolcode.ca/">CoolCode.ca</a> · <a href="{root}#sources">Sources</a></p><details class="credits"><summary>Coast Guard attribution</summary><p>Contains information published by the Canadian Coast Guard and Department of Fisheries and Oceans licensed under the <a href="https://www.canada.ca/en/canadian-coast-guard/corporate/publications/open-information-licence.html">Canadian Coast Guard Open Information Licence</a>. This Information is available in its original format for free download on the <a href="https://www.canada.ca/en/canadian-coast-guard.html">Canadian Coast Guard website</a> and the <a href="https://notmar.gc.ca/">Monthly Edition of the Notices to Mariners (NOTMAR) website</a>.</p></details></footer></body></html>'''


def section_key(code):
    if not KEY.fullmatch(code):
        raise ValueError('Unexpected section identifier')
    return 'section-'+code


def official_date(section):
    try:
        return datetime.strptime(section['correction'],'%m/%Y').strftime('%B %Y')
    except ValueError:
        return section['correction'] or 'unrecorded'


def permalink(light,view,other=None):
    params={'light':light['id'], 'view':view}
    if other:
        params['compare']=other['id']
    return '../../#'+escape(urlencode(params),quote=True)


def signal_id(chars):
    return 'signal-' + sha256(chars.encode()).hexdigest()[:16]


def strip(light):
    """Draw one cycle only when the remarks account for the whole period."""
    times = light.get('durations')
    period = light.get('period')
    if (not times or not period or len(times) % 2 or min(times) <= 0
            or not isclose(sum(times), period)):
        return ''
    blocks = ''.join(f'<span style="flex:{number(t)}"></span>' for t in times)
    return (f'<div class="cycle-strip" aria-hidden="true">{blocks}</div>'
            f'<small>One {number(period)} s cycle, read left to right. Gold means lit. Width shows duration.</small>')


def section_chart(groups, total):
    bars = []
    for chars, lights in sorted(groups.items(), key=lambda item: (-len(item[1]), item[0])):
        matches = ''.join(f'<li><a href="../{key(r)}/">{escape(r["name"])} · LL {escape(r["number"])}</a></li>'
                          for r in lights)
        bars.append(f'<details id="{signal_id(chars)}"><summary><strong>{escape(chars)}</strong> '
                    f'· {len(lights):,} of {total:,}<span class="share" aria-hidden="true">'
                    f'<span style="width:{100*len(lights)/total:.4f}%"></span></span></summary>'
                    f'<ul class="record-list">{matches}</ul></details>')
    return ('<section class="signal-chart"><h2>How common is each signal?</h2>'
            '<p>Open a bar to see the matching lights, or <a href="#names">browse by name</a>. '
            'Each bar shows the share of positioned records in this section of the Coast Guard snapshot. '
            'Groups match the listed rhythm, colour and period when given. Individual flash durations can differ.</p>'
            + ''.join(bars) + '</section>')


def profile(light,sections,retrieved,near,matching,section_matches,section_total,has_history=False,*,namesakes):
    section=sections[light['section']]
    heading=light['name']
    num=escape(light['number'])
    chars=escape(signature(light))
    area=escape(section['area'])
    volume=escape(section['volume'])
    title=f"{light['name']} · {section['volume']} LL {light['number']} signal"
    # A name can refer to different coasts or several lights in one harbour.
    if len(namesakes)>1:
        place=section['area']
        if any(other['id'] != light['id'] and sections[other['section']]['area'] == place for other in namesakes):
            heading += f" · LL {light['number']}"
        else:
            heading += f" · {place}"
        title=f"{light['name']} · LL {light['number']} · {place}"
    summary=f"{light['name']} (LL {light['number']}) in {section['area']} shows {signature(light)}. {interpretation(light)}"
    rows=[('List of Lights number',f'{volume} LL {num}'),('Published position', f"{abs(light['lat']):.5f}° {'N' if light['lat']>=0 else 'S'}, {abs(light['lon']):.5f}° {'E' if light['lon']>=0 else 'W'}")]
    if light.get('height') is not None: rows.append(('Focal height',number(light['height'])+' m'))
    if light.get('range') is not None: rows.append(('Nominal range',number(light['range'])+' nautical miles'))
    facts=''.join(f'<div><dt>{label}</dt><dd>{value}</dd></div>' for label,value in rows)
    timing=''
    if light.get('durations'):
        phases=' · '.join(f'{"Lit" if i%2==0 else "Dark"} {number(t)} s' for i,t in enumerate(light['durations']))
        timing=f'<p><strong>Timing in the source remarks</strong><br>{phases}.</p>'+strip(light)
    elif light['rhythm']=='Iso' and light['period'] and ' ' not in light['colour']:
        timing=f'<p>Each half of the cycle lasts {number(light["period"]/2)} seconds.</p>'
    if light['rhythm']=='F' and ' ' not in light['colour']:
        action='View the steady signal'
    elif ' ' not in light['colour'] and light['period'] and (light.get('durations') or re.fullmatch(r'(Fl|LFl|Q|VQ)(\(\d+\))?|Iso|Oc',light['rhythm'])):
        action='Open signal player'
    else:
        action='Open signal details'
    same_near = matching and any(other['id'] == matching[0][1]['id'] for _,other in near)
    def neighbour(item):
        km,other=item
        label=(f'{km:.1f} km' if km>=.1 else ('same published position' if km==0 else 'under 0.1 km'))
        where=escape(signature(other))
        if same_near and matching[0][1]['id'] == other['id']:
            where += ' · Closest match for this listed signal'
        display=escape(other['name'])
        number_text=escape(other['number'])
        if other['section'] != light['section'] and other['name'].casefold() == light['name'].casefold():
            number_text += ' · ' + escape(sections[other['section']]['area'])
        return f'<li><a href="../{key(other)}/">{display} · LL {number_text}</a><span>{label} · {where}</span><a class="pair" href="{permalink(light,"compare",other)}">Compare both signals</a></li>'
    related='<h2>Nearest published positions</h2><p>Approximate straight-line distances from this light.</p><ul class="record-list">'+''.join(map(neighbour,near))+'</ul>' if near else ''
    same=''
    if matching and not same_near:
        reason = ('Matches the rhythm, colour and listed period.' if light['period'] else
                  'Matches the published rhythm and colour. The source lists no cycle period for these entries.')
        same=f'<h2>Closest light with the same listed signal</h2><p>{reason}</p><ul class="record-list">'+neighbour(matching[0])+'</ul>'
    # Keep just one profile link per light, including any already shown above.
    shown={other['id'] for _,other in near + matching[:1]}
    more=[]
    for other in namesakes:
        if other['id'] == light['id'] or other['id'] in shown:
            continue
        place=sections[other['section']]['area']
        label=f"{other['name']} · LL {other['number']} · {place}"
        more.append(f'<li><a href="../{key(other)}/">{escape(label)}</a><span>{escape(signature(other))}</span></li>')
    if more:
        same += '<h2>More lights with this name</h2><ul class="record-list">' + ''.join(more) + '</ul>'
    section_url=escape(section['url'],quote=True)
    check=f' Snapshot retrieved <time datetime="{retrieved}">{retrieved}</time>.' if retrieved else ' The snapshot has no recorded retrieval date.'
    context = (f'<h2>Earlier Atlantic editions</h2><p><a href="../../history/#ll={num}">Compare historical listings for LL {num}</a>. '
               'The archive ends in January 2026. Never use historical listings for navigation.</p>' if has_history else '')
    if light['id']=='pac-387.2' and light['name']=='English Bay Anchorage East':
        context = ('<h2>Another record from English Bay</h2><p>The Ship Fund lists the container ship '
                   '<em>Europe</em> in English Bay on 21 January 2023. '
                   '<a href="https://coolcode.ca/spillledger/records/incidents/europe-2023-01-21-english-bay-vancouver-british-columbia/">'
                   'Read the English Bay incident record in Spill Ledger</a>.</p>')
    chart = f"../{section_key(light['section'])}/#{signal_id(signature(light))}"
    share = (f'Only this light among the {section_total:,} positioned records in {area} lists {chars}.'
             if section_matches == 1 else
             f'{section_matches:,} of {section_total:,} positioned records in {area} list {chars}, including this light.')
    frequency = (f'<p><a class="section-match" href="{chart}">See this signal in the section chart</a>. '
                 f'{share} '
                 f'<a href="{section_url}">Check the Coast Guard table</a>.</p>')
    lat, lon = light['lat'], light['lon']
    marker = f'https://www.openstreetmap.org/?mlat={lat}&amp;mlon={lon}#map=14/{lat}/{lon}'
    body=f'''<p class="record-kicker">{volume} · LL {num}</p><h1>{escape(heading)}</h1><p><a href="../{section_key(light['section'])}/">{area}</a></p>
<section class="record-signal"><h2>{chars}</h2><p>{escape(interpretation(light))}</p>{timing}<div class="record-actions"><a href="{permalink(light,'signal')}">{action}</a><a href="{permalink(light,'map')}">Locate on the map</a></div><p class="position-link"><a href="{marker}" referrerpolicy="no-referrer">Published position on OpenStreetMap</a> · For navigation, use current official charts and notices.</p></section>
<dl class="record-facts">{facts}</dl>{frequency}{related}{same}{context}<h2>Coast Guard record</h2><p>Look for LL {num} in the <a href="{section_url}">{area} table</a>. Section correction edition {escape(official_date(section))}.{check}</p><p>Read the <a href="{GUIDE}">Coast Guard’s signal guide</a> for the notation.</p>'''
    return htmlpage(key(light)+'/', title, summary, body)


def generate(stage,snapshot):
    records=snapshot['lights']
    sections=snapshot['sections']
    archive=json.loads((stage/'history/atlantic.json').read_text(encoding='utf-8'))
    validate_history(archive)
    profiles=matched_profiles(archive,records)
    (stage/'history/profiles.json').write_text(json.dumps({n:key(r) for n,r in profiles.items()},separators=(',',':'))+'\n')
    output=stage/'records'
    output.mkdir()
    paths=['https://coolcode.ca/lightkeeper/history/','https://coolcode.ca/lightkeeper/tap/','https://coolcode.ca/lightkeeper/keepers/','https://coolcode.ca/lightkeeper/play/','https://coolcode.ca/lightkeeper/navigation-fees/']
    def write(route,page):
        folder=output/route
        folder.mkdir(exist_ok=True)
        (folder/'index.html').write_text(page,encoding='utf-8')
        paths.append(BASE+route)
    ids={key(r) for r in records}
    if len(ids)!=len(records): raise ValueError('Light profile slug collision')
    geography=Neighbours(records)
    signatures=defaultdict(list)
    by_section=defaultdict(list)
    by_name=defaultdict(list)
    for r in records:
        by_name[r['name'].casefold()].append(r)
        signatures[signature(r)].append(r)
        by_section[r['section']].append(r)
    groups={chars:Neighbours(group) for chars,group in signatures.items()}
    charts = {}
    for code, group in by_section.items():
        group.sort(key=lambda r:(r['name'].casefold(),r['id']))
        charts[code] = defaultdict(list)
        for r in group:
            charts[code][signature(r)].append(r)
    for r in records:
        count = len(charts[r['section']][signature(r)])
        write(key(r)+'/', profile(
            r, sections, snapshot.get('retrieved'), geography.closest(r,2), groups[signature(r)].closest(r,1),
            count, len(by_section[r['section']]), profiles.get(r['number']) is r,
            namesakes=by_name[r['name'].casefold()]))
    volumes=defaultdict(list)
    for code,group in sorted(by_section.items(),key=lambda x:sections[x[0]]['area']):
        section=sections[code]
        area=section['area']
        volume=section['volume']
        count=len(group)
        route=section_key(code)+'/'
        volumes[volume].append(f'<li><a href="{route}">{escape(area)}</a> · {count:,} lights</li>')
        links=''.join(f'<li><a href="../{key(r)}/">{escape(r["name"])} · LL {escape(r["number"])}</a><span>{escape(signature(r))}</span></li>' for r in group)
        noun = 'light' if count == 1 else 'lights'
        desc=f'{count:,} positioned {noun} in the {volume} volume for {area}. See how often each signal appears or find a light by name and list number.'
        write(route,htmlpage(route,area+' · '+volume+' light directory',desc,f'<p class="record-kicker">{escape(volume)} volume</p><h1>{escape(area)}</h1><p>{escape(desc)}</p><p>Section correction edition {escape(official_date(section))}. <a href="{escape(section["url"],quote=True)}">Official Coast Guard table</a></p>{section_chart(charts[code],count)}<h2 id="names">Lights by name</h2><ul class="record-list directory-list">{links}</ul>'))
    lights={r['id']:r for r in records}
    examples=[lights[i] for i in ('atl-487','pac-386','nl-1') if i in lights]
    sample=''.join(f'<li><a href="{key(r)}/">{escape(r["name"])}</a><span>{escape(signature(r))} · LL {escape(r["number"])}</span></li>' for r in examples)
    contents=''.join('<h2>'+escape(vol)+'</h2><ul class="section-list">'+''.join(volumes[vol])+'</ul>' for vol in sorted(volumes))
    desc=f'Browse {len(records):,} Canadian lights in {len(by_section)} Coast Guard sections. Read a light’s signal and compare nearby lights.'
    write('',htmlpage('', 'Canadian light profiles by Coast Guard section', desc, f'<h1>Canadian light directory</h1><p>{desc}</p><p><a href="../history/">Compare historical Atlantic editions</a></p><ul class="record-list samples">{sample}</ul>{contents}'))
    urls=ET.Element('urlset',xmlns='http://www.sitemaps.org/schemas/sitemap/0.9')
    for url in sorted(paths): ET.SubElement(ET.SubElement(urls,'url'),'loc').text=url
    ET.ElementTree(urls).write(stage/'sitemap.xml',encoding='utf-8',xml_declaration=True)
    return examples[0] if examples else (records[0] if records else None)
