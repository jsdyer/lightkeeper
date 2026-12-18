import {colours,signature} from '../model.mjs';
import {limit, margins, parseTiming, rhythmIndex, matchingRhythms, nextDifference} from './match.mjs';

const $ = id => document.getElementById(id);
const input = $('seconds'), margin = $('margin'), tap = $('tap');
const cycle = bars => bars.map((v,i) => (i%2?'Dark ':'Lit ')+v+' s').join(' · ');
const label = (n, word) => n.toLocaleString('en-CA')+' '+word+(n===1?'':'s');
function node(tag, text, cls) {
  const el = document.createElement(tag);
  if (text !== undefined) el.textContent = text;
  if (cls) el.className = cls;
  return el;
}

function strip(bars, scale) {
  const row = node('div',undefined,'bar');
  row.setAttribute('aria-hidden','true');
  for (const value of bars) {
    const span = node('span');
    span.style.width = (100*value/scale)+'%';
    row.append(span);
  }
  return row;
}

function profiles(group, sections) {
  const details = node('details');
  details.append(node('summary','Explore '+label(group.lights.length,'light')+' with this timing'));
  details.addEventListener('toggle', () => {
    if (!details.open || details.querySelector('ul')) return;
    const list = node('ul');
    for (const light of [...group.lights].sort((a,b) => a.name.localeCompare(b.name))) {
      const section = sections[light.section];
      const link = node('a',light.name+' · '+section.volume+' LL '+light.number);
      link.href = '../records/'+encodeURIComponent(light.id.replaceAll('.','-d-'))+'/';
      const source = light.durations ? 'Published intervals' : 'Equal isophase intervals';
      const item = node('li');
      item.append(link,node('small',[section.area,signature(light),colours[light.colour],source].join(' · ')));
      list.append(item);
    }
    details.append(list);
  });
  return details;
}

function setup({lights,sections,retrieved}) {
  const index = rhythmIndex(lights);
  const count = list => list.reduce((sum,g) => sum+g.lights.length,0);
  $('coverage').textContent = (retrieved ? 'Archive retrieved '+retrieved+'. ' : 'Archive retrieval date unavailable. ')+
    'This exercise uses '+count(index).toLocaleString('en-CA')+' of '+label(lights.length,'light')+
    ' with a single colour and published intervals or equal isophase timing. It excludes steady lights, illustrated timings and incomplete cycles.';
  const samples = [...document.querySelectorAll('[data-sample]')];
  let last = null, intervals = [], timer;

  function render() {
    const bars = parseTiming(input.value);
    const total = $('total'), reason = $('reason'), share = $('share');
    $('matches').replaceChildren();
    $('guide').hidden = share.hidden = true;
    const invalid = Boolean(input.value.trim() && !bars);
    input.setAttribute('aria-invalid', String(invalid));
    if (!bars || bars.length < 2) {
      total.textContent = invalid ? 'Check your intervals' : 'Waiting for a flash and a dark interval';
      reason.textContent = invalid ? 'Enter up to 16 numbers between 0.001 and 60 seconds. Use a decimal point for fractions.' :
        'Three taps will measure both intervals. The first tap starts the clock.';
      return;
    }
    const matches = matchingRhythms(index,bars,Number(margin.value));
    const n = count(matches);
    total.textContent = label(matches.length,'rhythm')+' · '+label(n,'light');
    if (matches.length>1) {
      const hint = nextDifference(matches,bars.length);
      reason.textContent = 'Several cycles fit these intervals. ';
      if (hint && hint.values.length < 7) {
        const times = new Intl.ListFormat('en-CA',{type:'disjunction'}).format(hint.values.map(String));
        reason.textContent += 'They differ at interval '+(hint.index+1)+(hint.index%2?' (dark)':' (lit)')+
          ', which could last '+times+' s. ';
      } else reason.textContent += 'Try a smaller allowance. ';
      reason.textContent += 'Lights with identical timing will still tie.';
    } else if (n>1) {
      reason.textContent = 'These lights share the same timing. More taps cannot separate them. Compare the colours and places in the list below.';
    } else if (n===1) {
      reason.textContent = 'Only one archived light fits this pattern. Many other lights have no complete timing in this archive.';
    } else {
      reason.textContent = 'No archived cycle fits every interval. Try a wider allowance or check that the first interval was lit.';
    }
    const scale = Math.max(bars.reduce((sum,value)=>sum+value,0), ...matches.map(m=>m.lights[0].period));
    $('scale').textContent = 'Each line spans '+Number(scale.toFixed(4))+' s';
    $('input-strip').replaceChildren(node('strong','Your pattern'),strip(bars,scale),node('p',cycle(bars),'times'));
    $('guide').hidden = share.hidden = false;
    share.href = '#t='+bars.join(',')+'&m='+margin.value;
    for (const match of matches) {
      const card = node('article');
      const row = node('div',undefined,'row');
      row.append(node('h3',match.lights[0].period+' s cycle'),
        node('span',match.error < 1e-9 ? 'Exact timing' : 'Largest difference ≈ '+Number(match.error.toPrecision(3))+' s'));
      const next = (bars.length%2 ? 'Next dark interval' : 'Next lit interval')+' · '+match.next.join(' or ')+' s';
      card.append(row,strip(match.bars,scale),node('p',cycle(match.bars),'times'),
        node('strong',next),profiles(match,sections));
      $('matches').append(card);
    }
  }

  function stop(message) {
    clearTimeout(timer);
    last = null;
    tap.textContent = 'Tap at first light';
    $('counter').textContent = message;
    $('stop').disabled = true;
    input.readOnly = false;
    for (const button of samples) button.disabled = false;
  }
  function setExample(text, note) {
    stop(note);
    input.value = text;
    render();
  }
  function loadLink() {
    if (!location.hash) {
      margin.value = '0.2';
      setExample('1, 2','Wharf example');
      return;
    }
    const params = new URLSearchParams(location.hash.slice(1));
    const bars = parseTiming(params.get('t')||'');
    const allowance = params.get('m');
    if (!bars || bars.length < 2 || !margins.map(String).includes(allowance)) {
      setExample('','Invalid pattern link');
      return;
    }
    margin.value = allowance;
    setExample(bars.join(', '),'Shared pattern');
  }

  function capture() {
    const now = performance.now();
    if (last === null) {
      intervals = [];
      input.readOnly = true;
      $('stop').disabled = false;
      for (const button of samples) button.disabled = true;
    } else {
      const duration = Math.round(now-last)/1000;
      if (duration < 0.03) return; // Ignore accidental duplicate activation.
      if (duration > 60) return stop('Stopped after 60 s');
      intervals.push(duration);
    }
    last = now;
    input.value = intervals.join(', ');
    render();
    if (intervals.length === limit) return stop('16 intervals complete');
    tap.textContent = intervals.length%2 ? 'Tap when lit' : 'Tap when dark';
    $('counter').textContent = label(intervals.length,'interval')+' recorded';
    clearTimeout(timer);
    timer = setTimeout(() => stop('Stopped after 60 s'), 60000);
  }
  tap.addEventListener('click',capture);
  tap.addEventListener('keydown',event => { if (event.repeat) event.preventDefault(); });
  $('stop').onclick = () => stop(label(intervals.length,'interval')+' saved on screen');
  document.addEventListener('visibilitychange',() => {
    if (document.hidden && last !== null) stop('Stopped when hidden');
  });
  window.addEventListener('pagehide',() => { if (last !== null) stop('Stopped'); });
  $('clear').onclick = () => setExample('','Ready to start');
  for (const button of samples) button.onclick = () => setExample(button.dataset.sample,button.textContent+' example');
  input.oninput = () => { $('counter').textContent = 'Entered by hand'; render(); };
  margin.onchange = render;
  window.addEventListener('hashchange',loadLink);
  loadLink();
  $('loading').hidden = true;
  $('workbench').hidden = $('results').hidden = false;
}

fetch('../data/lights.json').then(response => {
  if (!response.ok) throw new Error('Archive unavailable');
  return response.json();
}).then(setup).catch(() => {
  $('loading').textContent = 'Could not open the timing archive. Reload to try again or follow the link above to browse light profiles.';
});
