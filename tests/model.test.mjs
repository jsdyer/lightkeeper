import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {segments,phaseAt,search,nearest,challenge,signature} from '../web/model.mjs';
const data=JSON.parse(readFileSync(new URL('../web/data/lights.json',import.meta.url)));
const peggy=data.lights.find(r=>r.id==='atl-487');
test('official source examples preserve exact group order and intervals',()=>{
 assert.deepEqual(segments(peggy).bars,[1.5,3.5]);
 assert.deepEqual(segments(data.lights.find(r=>r.id==='pac-386')).bars,[.25,.75,.25,3.75]);
 assert.equal(phaseAt([1.5,3.5],1.6).on,false);
 assert.equal(phaseAt([1.5,3.5],5.2).on,true);
});
test('illustrations preserve period; unsupported sector and composite lights omit playback',()=>{
 const bars=segments({rhythm:'Fl(3)',colour:'W',period:12}).bars;
 assert.equal(bars.length,6);assert.equal(bars.reduce((a,b)=>a+b,0),12);
 assert.deepEqual(segments({rhythm:'Q(6) + LFl',colour:'W',period:15}).bars,[]);
 assert.deepEqual(segments({rhythm:'F',colour:'W R G'}).bars,[]);
});
test('search ignores curly apostrophes; nearest excludes selected and orders by distance',()=>{
 assert.deepEqual(search(data.lights,data.sections,'Peggy’s Point','Atlantic').map(r=>r.id),[peggy.id]);
 const near=nearest(data.lights,peggy,3);
 assert.ok(near.every((r,i)=>r.light.id!==peggy.id && (!i || r.km>=near[i-1].km)));
});
test('each question has three distinct signals and one valid answer',()=>{
 const q=challenge(data.lights);assert.equal(new Set(q.choices.map(signature)).size,3);
 assert.ok(q.choices.includes(q.target));assert.equal(challenge([peggy]),null);
});

test('a prefixed light number is exact and can be combined with a volume or name', () => {
  const ids = (q, coast = '') => search(data.lights, data.sections, q, coast).map(light => light.id);
  for (const query of ['LL881', 'll 881', 'Atlantic LL-881', 'LL881 Henry Island']) {
    assert.deepEqual(ids(query), ['atl-881']);
  }
  assert.deepEqual(ids('LL 881.1'), ['atl-881.1']);
  assert.deepEqual(ids('LL881', 'Pacific'), []);
});

import {timeStrip} from '../web/model.mjs';
test('an exact common scale counts flash starts and excludes its right boundary',()=>{
  const point=data.lights.find(x=>x.id==='atl-487'), wharf=data.lights.find(x=>x.id==='atl-486');
  assert.deepEqual(timeStrip(point,5),[{start:0,end:1.5,on:true},{start:1.5,end:5,on:false}]);
  assert.deepEqual([point,wharf].map(x=>timeStrip(x,15).filter(i=>i.on).length),[3,5]);
  assert.equal(timeStrip({...point,period:7},15),null);
  assert.equal(timeStrip({...point,durations:null},15),null);
  assert.equal(timeStrip({...point,colour:'WR'},5),null);
  assert.equal(timeStrip({colour:'W',rhythm:'Iso',period:4},5).at(-1).end,5);
  assert.deepEqual(timeStrip({colour:'W',rhythm:'F'},30),[{start:0,end:30,on:true}]);
});

import {matchingCycles} from '../web/model.mjs';
test('matches full exact intervals across volumes and colours, excluding illustrations and fixed lights',()=>{
 const chatham=data.lights.find(r=>r.id==='pac-518');
 const atkinson=data.lights.find(r=>r.id==='pac-386');
 const invented={...peggy,id:'illustrated',durations:null};
 const sector={...peggy,id:'sector',colour:'W G'};
 const closer={...peggy,id:'same',lon:-64};
 const lights=[chatham,peggy,atkinson,invented,sector,closer];
 const matches=matchingCycles(lights,peggy);
 assert.deepEqual(matches.map(x=>x.light.id),['pac-518','same']);
 assert.ok(matches[0].km>matches[1].km);
 for(const r of [invented,sector,{...peggy,rhythm:'F'},{...peggy,period:12}]){
   assert.deepEqual(matchingCycles(lights,r),[]);
 }
});
test('colour filters are exact and a name has priority over a chart area',()=>{
 const green=search(data.lights,data.sections,'Peggy','Atlantic','G');
 assert.ok(green.length && green.every(r=>r.colour==='G'));
 assert.ok(green.some(r=>r.id==='atl-486'));
 assert.ok(!green.includes(peggy));
 assert.equal(search(data.lights,data.sections,'LL 487','Atlantic','multiple').length,0);
 const other={...peggy,id:'other',name:'New Light',section:'place'};
 assert.equal(search([other,peggy],{...data.sections,place:{area:peggy.name,volume:'Atlantic'}},peggy.name,'')[0],peggy);
});
