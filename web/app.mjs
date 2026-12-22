import {matchingCycles,timeStrip,challenge,colours,distance,family,nearest,phaseAt,search,segments,signature} from './model.mjs';
const $ = id => document.getElementById(id);
const make = (tag, value, className) => {
  const node=document.createElement(tag);
  if (value!=null) node.textContent=value;
  if(className) node.className=className;
  return node;
};
const swatches = {R:'#ff7d78',G:'#77dc97',Y:'#ffe26d',W:'#f8f7e9',Bu:'#78bbff',Or:'#ffb175',Am:'#ffc772'};
let data, selected, results=[], limit=35, map, layer, marker, guess;
const players = new Set();

function stopPlayback() { for(const stop of [...players]) stop(); }
document.addEventListener('visibilitychange',()=>{if(document.hidden) stopPlayback();});

function renderSignal(parent, light, interactive) {
  const pattern=segments(light);
  const box=make('div');
  const tint=swatches[light.colour]||'#ffca72';
  if(parent.id==='preview'){
    const instrument=parent.parentElement;
    instrument.style.setProperty('--tint',tint);
    const plain=[colours[light.colour]||light.colour,family(light.rhythm),
      light.period ? 'every '+light.period+' s' : ''].filter(Boolean).join(' · ');
    box.append(make('p',plain,'plain'));
  }
  const supported = pattern.bars.length>0;
  if(supported) {
    const track=make('div',null,'track');
    track.setAttribute('role','img');
    const notes=pattern.bars.map((seconds,i)=>(i%2?'dark ':'lit ')+Number(seconds.toFixed(3))+' s');
    track.setAttribute('aria-label',pattern.fixed ? 'Continuous light' : notes.join(', '));
    for (const [i,width] of pattern.bars.entries()) {
      const bar=make('span',null,'bar');
      bar.style.flexGrow=width;
      bar.style.background=i%2?'#1b3139':swatches[light.colour];track.append(bar);
    }
    box.append(track);
    if(!pattern.fixed && light.period){
      const ticks=make('div',null,'ticks');
      ticks.append(make('span','0 s'),make('span','One cycle'),make('span',light.period+' s'));
      box.append(ticks);
    }
    if(interactive && !pattern.fixed) {
      const needle=make('i',null,'needle');needle.hidden=true;track.append(needle);
      const controls=make('div',null,'sig-controls');
      const button=make('button','Play signal','control');button.type='button';
      const bulb=make('span',null,'bulb');bulb.setAttribute('aria-hidden','true');
      // Slow movements use a small lamp. Higher rates use a steady lamp and a moving cursor.
      const starts=pattern.bars.map((_,i)=>i).filter(i=>i%2===0);
      const minInterval=Math.min(...starts.map(i=>pattern.bars[i]+(pattern.bars[i+1]||0)));
      const pulse=minInterval>=.5 && !matchMedia('(prefers-reduced-motion: reduce)').matches;
      let elapsed=0;
      const stop=()=>{
        cancelAnimationFrame(frame);frame=0;players.delete(stop);
        button.textContent=elapsed?'Resume signal':'Play signal';button.setAttribute('aria-pressed','false');
        bulb.style.background='transparent';
      };
      let frame=0;
      button.setAttribute('aria-pressed','false');
      button.onclick=()=>{
        if(frame){stop();return;}
        stopPlayback();players.add(stop);
        const start=performance.now()-elapsed;needle.hidden=false;
        button.textContent='Pause signal';button.setAttribute('aria-pressed','true');
        const tick=now=>{
          elapsed=Math.max(0,now-start);
          const phase=phaseAt(pattern.bars,elapsed/1000);
          needle.style.left=phase.fraction*100+'%';
          bulb.style.background=(!pulse||phase.on)?swatches[light.colour]:'transparent';
          frame=requestAnimationFrame(tick);
        };frame=requestAnimationFrame(tick);
      };
      controls.append(button,bulb,make('small',pulse?'':'Timing cursor'));box.append(controls);
    }
  }
  box.append(make('p',pattern.note,'note'));
  if(light.durations) box.append(make('p',light.durations.map((s,i)=>(i%2?'Dark ':'Lit ')+s+' s').join(' · '),'note'));
  parent.append(box);
}

function profileLink(light) {
  return './records/'+encodeURIComponent(light.id.replaceAll('.', '-d-'))+'/';
}

function detailCard(light) {
  const card=make('article');
  card.append(make('h3',light.name),make('p',signature(light)+' · '+(colours[light.colour]||light.colour)));
  if(!timeStrip(light,15)) renderSignal(card,light,false);
  const link=make('a','Read '+light.name+' profile'); link.href=profileLink(light); card.append(link);
  if(light.id==='atl-487' && light.lat===44.491778 && light.lon===-63.918667){
    const photo=make('a','Plan a photo at Peggy’s Point →');
    photo.href='https://coolcode.ca/tide-and-dark/?mode=day&photo_place=peggys-cove';
    photo.id='photo-window';
    const note=make('p');note.append(photo);
    card.append(note,make('small','Tide & Dark uses the lighthouse for sunlight and Halifax for regional tides.'));
  }
  return card;
}

function ruler(lights) {
  const box=$('time-ruler');
  stopPlayback();box.replaceChildren();
  const windowSelect=make('select');
  for(const n of [5,15,30])windowSelect.add(new Option(n+' seconds',n,false,n===15));
  const duration=make('label','Show '); duration.append(windowSelect);
  const header=make('div',null,'time-head');
  header.append(make('h3','How often does each light flash?'),duration);
  const rows=make('div'), status=make('output');
  const cursor=make('input');cursor.type='range';cursor.min=0;cursor.step=.1;cursor.value=0;
  cursor.setAttribute('aria-label','Check both lights at this elapsed time');
  const help=make('p','Both patterns start at zero for comparison. The real lights may start at different times.','note');
  const actions=make('div',null,'clock-actions');
  box.append(header,help,rows,cursor,actions);
  function draw(){
    const seconds=Number(windowSelect.value);
    stopPlayback();rows.replaceChildren();actions.replaceChildren();
    cursor.max=seconds-.1;
    const strips=[];
    for(const light of lights){
      const spans=timeStrip(light,seconds);
      const title=make('p',null,'strip-label');
      title.append(make('strong',light.name));
      rows.append(title);
      if(!spans){
        title.append(' · No exact timing available.');
        continue;
      }
      const count=spans.filter(s=>s.on).length;
      const p=segments(light);
      const note=p.fixed?'Steady light':count+(count===1?' flash starts':' flashes start')+' in '+seconds+' s';
      title.append(' · '+note);
      const bar=make('div',null,'strip-bar');bar.setAttribute('aria-hidden','true');
      for(const span of spans){
        if(!span.on)continue;
        const mark=make('i');
        mark.style.left=100*span.start/seconds+'%'; mark.style.width=100*(span.end-span.start)/seconds+'%';
        mark.style.background=swatches[light.colour];bar.append(mark);
      }
      const needle=make('b');bar.append(needle);
      rows.append(bar);
      if(!p.fixed) rows.append(make('small',p.bars.map((s,i)=>(i%2?'Dark ':'Lit ')+s+' s').join(' · ')+' · repeats every '+light.period+' s'));
      strips.push({light,spans,needle});
    }
    status.hidden=cursor.hidden=help.hidden=!strips.length;
    if(!strips.length)return;
    const ticks=make('div',null,'strip-ticks');
    for(let i=0;i<=5;i++)ticks.append(make('span',(seconds*i/5)+(i===5?' s':'')));
    rows.append(ticks);
    function update(){
      const t=Number(cursor.value);
      const states=strips.map(({light,spans,needle})=>{
        needle.style.left=100*t/seconds+'%';
        const span=spans.find(s=>s.end>t);
        return light.name+' '+(span.on?'lit':'dark');
      });
      status.textContent='At '+t.toFixed(1)+' s · '+states.join(' · ');
      cursor.setAttribute('aria-valuetext',status.textContent);
    }
    const run=make('button','Play clock','control');
    run.type='button';
    run.setAttribute('aria-pressed','false');
    let frame=0;
    function pause(){
      cancelAnimationFrame(frame);frame=0;players.delete(pause);
      run.textContent='Play clock';run.setAttribute('aria-pressed','false');
    }
    run.onclick=()=>{
      if(frame){pause();return;}
      stopPlayback();players.add(pause);
      run.textContent='Pause clock';run.setAttribute('aria-pressed','true');
      const start=performance.now()-Number(cursor.value)*1000;
      const tick=now=>{
        const elapsed=Math.max(0,(now-start)/1000);
        const next=Math.floor(elapsed*10)/10;
        if(next!==Number(cursor.value)){cursor.value=next;update();}
        if(elapsed>=seconds){cursor.value=0;update();pause();return;}
        frame=requestAnimationFrame(tick);
      };
      frame=requestAnimationFrame(tick);
    };
    cursor.oninput=()=>{pause();update();};
    status.setAttribute('aria-live','off');
    actions.replaceChildren(run,status);
    update();
  }
  windowSelect.onchange=draw;draw();
}

function compare(){
  const other=data.lights.find(r=>r.id===$('near').value);
  const link=$('pair-link');
  link.hidden=!other;
  const match=$('twins').querySelector('button');
  if(match){
    const showing=match.dataset.light===other?.id;
    match.hidden=showing;
    $('twins').querySelector('strong').hidden=!showing;
  }
  $('copied').textContent='';
  $('copy-pair').hidden=!other || !navigator.clipboard;
  ruler(other?[selected,other]:[selected]);
  if(!other) { $('comparison').replaceChildren(); return; }
  link.href='#'+new URLSearchParams({light:selected.id,view:'compare',compare:other.id});
  for(const jump of document.querySelectorAll('[data-clock]'))jump.href=link.hash;
  $('comparison').replaceChildren(detailCard(selected),detailCard(other));
}

function showSignal(){
  $('name').focus();
  $('station').scrollIntoView({block:'start'});
}

// Keep the nearest light first for existing comparison links. A second group
// lets people discover distant lights with an identical sequence of intervals.
function comparisonChoices(light){
  const options=$('near'), summary=$('twins');
  const neighbours=nearest(data.lights,light);
  const twins=matchingCycles(data.lights,light);
  options.replaceChildren();
  const seen=new Set();
  function group(label, list){
    const group=make('optgroup');group.label=label;
    for(const {light:r,km} of list){
      if(seen.has(r.id)) continue;
      seen.add(r.id);
      const distance=km<10 ? km.toFixed(1) : Math.round(km).toLocaleString('en-CA');
      group.append(new Option(r.name+' · '+distance+' km · LL '+r.number,r.id));
    }
    if(group.children.length) options.append(group);
  }
  group('Nearby lights',neighbours);
  group('Same timing · up to 10 farthest matches',twins.slice(0,10));
  summary.hidden=!twins.length;
  summary.replaceChildren();
  if(!twins.length) return;
  const {light:far,km}=twins[0];
  const discover=make('button','Compare with '+far.name+' →');
  discover.type='button';
  discover.dataset.light=far.id;
  discover.onclick=()=>{
    options.value=far.id; options.dispatchEvent(new Event('change'));
    $('time-ruler').scrollIntoView({block:'nearest'});
  };
  const distanceLabel=km<1 ? km.toFixed(1) : Math.round(km).toLocaleString('en-CA');
  const location=make('strong','Showing '+far.name+'.');
  summary.append(twins.length===1 ?
    'One other light has this exact timing, '+distanceLabel+' km away. ' :
    twins.length.toLocaleString('en-CA')+' other lights have this exact timing. The farthest is '+distanceLabel+' km away. ',
    discover,location);
}

function installStops(){
  for(const [id,label] of [
    ['atl-487','Peggy’s Point'],['pac-386','Point Atkinson'],['nl-1','Cape Race'],
    ['atl-193','Black Rock'],['pac-518','Chatham Point'],['atl-507','Sambro']
  ]){
    const light=data.lights.find(r=>r.id===id);
    if(!light)continue;
    const stop=make('button',label);
    stop.title=light.name+' · '+signature(light);
    stop.dataset.light=id;
    stop.type='button';
    stop.onclick=()=>{
      clearFilters();
      select(light,true);
      if(matchMedia('(max-width: 790px)').matches) showSignal();
    };
    $('stops').append(stop);
  }
}

function clearFilters(){
  const scoped=$('coast').value;
  $('query').value=$('colour').value=$('coast').value='';
  $('suggestions').hidden=true;
  filter(false);
  if(scoped) exercise();
}

function fitResults(){
  if(!map || !results.length) return;
  map.fitBounds(L.latLngBounds(results.map(r=>[r.lat,r.lon])),{maxZoom:11,padding:[18,18],animate:false});
}

function searchControls(){
  const input=$('query'), list=$('suggestions'), group=input.parentElement;
  const available=new Set(data.lights.map(r=>r.colour));
  for(const [key,label] of Object.entries(colours)){
    if(available.has(key)) $('colour').add(new Option(label,key));
  }
  if([...available].some(c=>!colours[c])) $('colour').add(new Option('Other / sectors','multiple'));
  function hide(){list.hidden=true;}
  function suggest(){
    list.replaceChildren();
    list.hidden=!input.value.trim();
    if(list.hidden) return;
    if(!results.length)list.append(make('p','No matches. Try a shorter name or reset the filters.'));
    for(const r of results.slice(0,5)){
      const row=resultButton(r);
      row.onclick=()=>{
        input.value='LL '+r.number;
        $('coast').value=data.sections[r.section].volume;
        hide();filter(false);select(r,true);exercise();
        if(matchMedia('(max-width:790px)').matches) showSignal();
        else input.focus({preventScroll:true});
      };
      list.append(row);
    }
    if(results.length>5){
      const more=make('a','Browse all '+results.length.toLocaleString('en-CA')+' results ↓');
      more.href='#directory';more.onclick=hide;list.append(more);
    }
  }
  input.oninput=()=>{filter(true);suggest();};
  input.onclick=suggest;
  group.onfocusout=e=>{if(!group.contains(e.relatedTarget)) hide();};
  document.addEventListener('pointerdown',e=>{if(!group.contains(e.target))hide();});
  group.onkeydown=e=>{
    if(e.key==='Escape' && !list.hidden){e.preventDefault();hide();input.focus();return;}
    if(e.key==='ArrowDown' && list.hidden) suggest();
    if(list.hidden)return;
    const choices=[input,...list.querySelectorAll('button,a')];
    if(e.key==='Enter' && e.target===input && choices[1]){e.preventDefault();choices[1].click();}
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault();
      choices[(choices.indexOf(e.target)+(e.key==='ArrowDown'?1:-1)+choices.length)%choices.length].focus();
    }
  };
  $('coast').onchange=()=>{filter(true);exercise();};
  $('colour').onchange=()=>filter(true);
  $('fit').onclick=fitResults;
  $('reset').onclick=()=>{
    clearFilters();
    select(data.lights.find(r=>r.id==='atl-487')||data.lights[0],true);
    input.focus();
  };
}

function resultButton(r){
  const button=make('button',null,'row');button.type='button';
  button.setAttribute('aria-pressed',String(r.id===selected?.id));
  const name=make('span',r.name);
  name.append(make('small',data.sections[r.section].area+' · LL '+r.number));
  button.append(name,make('span',signature(r)));
  return button;
}

function records(){
  const list=$('rows');list.replaceChildren();
  for(const r of results.slice(0,limit)){
    const button=resultButton(r);
    button.onclick=()=>{select(r,true);showSignal();};list.append(button);
  }
  $('more').hidden=limit>=results.length;
  $('listcount').textContent=results.length?'Showing '+Math.min(limit,results.length)+' of '+results.length.toLocaleString()+' matching lights.':'No matches. Try a shorter name or another coast.';
}

function select(light,focusMap,updateAddress=focusMap) {
  stopPlayback();selected=light;
  const section=data.sections[light.section];
  $('name').textContent=light.name;$('volume').textContent=section.volume+' · LL '+light.number;
  $('map-light').textContent=light.name;
  const colour=colours[light.colour] || light.colour;
  $('map-pattern').textContent=[colour, family(light.rhythm), light.period ? light.period+'-second cycle' : ''].filter(Boolean).join(' · ');
  $('area').textContent=section.area;$('signal').textContent=signature(light);
  $('preview').replaceChildren();renderSignal($('preview'),light,true);
  const facts=[['Light character',family(light.rhythm)],['Colour',colours[light.colour]||light.colour],
    ['Focal height',light.height==null?'Unlisted':light.height+' m'],['Nominal range',light.range==null?'Unlisted':light.range+' NM'],
    ['Latitude',light.lat.toFixed(5)+'° N'],['Longitude',(-light.lon).toFixed(5)+'° W']];
  $('facts').replaceChildren(...facts.map(([k,v])=>{const d=make('div'); d.append(make('dt',k),make('dd',v));return d;}));
  $('source').href=section.url;$('sectiondate').textContent='Section correction '+section.correction+' · see LL '+light.number;
  const hash='#light='+encodeURIComponent(light.id);
  $('deep').href=hash;
  $('profile').href=profileLink(light);
  if(updateAddress) history.replaceState(null,'',hash);
  if(map){
    if(marker)marker.remove();
    if(focusMap)map.setView([light.lat,light.lon],Math.max(map.getZoom(),11),{animate:false});
    marker=L.circleMarker([light.lat,light.lon],{radius:10,color:'#0c293a',fillColor:'#e8ad34',fillOpacity:.96,weight:3}).addTo(map);
    marker.bindTooltip(make('span',light.name)).openTooltip();
  }
  for(const stop of $('stops').children) stop.setAttribute('aria-pressed',String(stop.dataset.light===light.id));
  comparisonChoices(light);
  compare();records();
}

function mapPoints(){
  if(!map)return;
  layer.clearLayers();
  const bounds=map.getBounds().pad(.05);
  const visible=results.filter(r=>bounds.contains([r.lat,r.lon]));
  // Sample when looking at an entire coast; individual stations expand as you zoom.
  const step=Math.max(1,Math.ceil(visible.length/650));
  for(let i=0;i<visible.length;i+=step){
    const r=visible[i];
    L.circleMarker([r.lat,r.lon],{radius:4,color:'#183b43',weight:1.5,fillColor:swatches[r.colour]||'#e4ba79',fillOpacity:.95})
      .bindTooltip(make('span',r.name)).on('click',()=>select(r,true)).addTo(layer);
  }
  if(marker)marker.bringToFront();
}
function filter(move){
  results=search(data.lights,data.sections,$('query').value,$('coast').value,$('colour').value);limit=35;
  $('fit').disabled=!results.length || !map;
  $('matches').textContent=results.length ? results.length.toLocaleString('en-CA')+(results.length===1?' light':' lights')+' · gold marks selection' : 'No matches. Previous selection kept.';records();
  if(move && results.length){
    fitResults();
    if(!results.includes(selected) || $('query').value.trim())select(results[0],false,true);
  }
  mapPoints();
}

function exercise(){
  stopPlayback();
  guess=challenge(data.lights.filter(r=>!$('coast').value || data.sections[r.section].volume===$('coast').value));
  $('clue').replaceChildren();$('options').replaceChildren();$('answer').textContent='';
  if(!guess)return;
  const r=guess.target;
  $('clue').append(make('p',(colours[r.colour]||r.colour)+' · '+family(r.rhythm)+' · one cycle every '+r.period+' s'));
  renderSignal($('clue'),r,true);
  for(const light of guess.choices){
    const option=make('button',light.name+' · '+signature(light));option.type='button';
    option.onclick=()=>{
      if(light.id!==r.id){option.disabled=true;$('answer').textContent='Try another light. Compare the colour, flash group and period.';return;}
      for(const b of $('options').children)b.disabled=true;
      option.classList.add('correct');
      $('answer').textContent='Correct. '+r.name+' shows '+signature(r)+'. ';
      const link=make('button','Open this record');link.onclick=()=>{if(!results.includes(r))clearFilters();select(r,true);showSignal();};$('answer').append(link);
    };
    $('options').append(option);
  }
}

function restoreView(params) {
  const view=params.get('view');
  if(view==='signal') showSignal();
  if(view==='map') $('map-light').scrollIntoView({block:'start'});
  if(view==='compare') {
    const other=data.lights.find(r=>r.id===params.get('compare'));
    if(other && other.id!==selected.id && $('near').value!==other.id) {
      const control=$('near');
      if(!Array.from(control.options).some(o=>o.value===other.id)) {
        control.add(new Option(other.name+' · '+distance(selected,other).toFixed(1)+' km',other.id));
      }
      control.value=other.id;
      compare();
    }
    $('compare').scrollIntoView({block:'start'});
  }
}

async function open(){
  const response=await fetch('./data/lights.json');
  if(!response.ok)throw Error('Unable to load index');
  data=await response.json();
  const initial=data.lights.find(r=>r.id===new URLSearchParams(location.hash.slice(1)).get('light'))
    ||data.lights.find(r=>r.id==='atl-487')||data.lights[0];
  if(window.L){
    map=L.map('map',{preferCanvas:true,scrollWheelZoom:false}).setView([initial.lat,initial.lon],11);
    const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map);
    let loaded=false;
    tiles.on('loading',()=>{loaded=false;});
    tiles.on('tileload',()=>{loaded=true;$('map-note').hidden=true;});
    tiles.on('load',()=>{
      $('map-note').hidden=loaded;
      $('map-note').textContent='Map tiles unavailable. You can still choose lights from the directory.';
    });
    layer=L.layerGroup().addTo(map);map.on('moveend',mapPoints);
    // The adjacent signal panel sets the map height after the data and fonts
    // arrive. Leaflet's window resize listener misses these layout changes.
    if(window.ResizeObserver){
      const resize=new ResizeObserver(()=>map.invalidateSize({animate:false,debounceMoveend:true}));
      resize.observe($('map'));
    }
  }
  $('coverage').textContent=data.lights.length.toLocaleString('en-CA')+' lights · 3 volumes';
  $('dates').textContent=(data.retrieved ? 'Index retrieved '+data.retrieved : 'Retrieval date unrecorded')+'. Covers '+Object.keys(data.sections).length+' sections. '+data.omitted+' source rows lack a usable characteristic, position or identifier and are excluded.';
  $('show-signal').onclick=showSignal;
  for(const jump of document.querySelectorAll('a[href="#compare"]')){
    jump.dataset.clock='';
    jump.addEventListener('click',e=>{
      if(e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      if(location.hash!==jump.hash) history.pushState(null,'',jump.hash);
      $('compare').scrollIntoView({block:'start'});
      $('compare-heading').focus({preventScroll:true});
    });
  }
  installStops();searchControls();
  $('near').onchange=()=>{
    compare();
    if(!$('pair-link').hidden) history.replaceState(null,'',$('pair-link').hash);
  };
  $('copy-pair').onclick=async()=>{
    const href=$('pair-link').href;
    try{
      await navigator.clipboard.writeText(href);
      if(href===$('pair-link').href) $('copied').textContent='Link copied';
    }catch{
      $('copied').textContent='Copy the link above.';
    }
  };
  $('more').onclick=()=>{limit+=35;records();};$('new').onclick=exercise;
  window.addEventListener('hashchange',()=>{
    const params=new URLSearchParams(location.hash.slice(1));
    const light=data.lights.find(r=>r.id===params.get('light'));
    if(light) {
      if(!results.includes(light))clearFilters();
      if(light!==selected) select(light,true,false);
      restoreView(params);
    }
  });
  filter(false);select(initial,false);exercise();
  map?.invalidateSize({animate:false});
  restoreView(new URLSearchParams(location.hash.slice(1)));
}
open().catch(error=>{console.error(error);$('index-error').hidden=false;});
