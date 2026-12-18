import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseTiming, rhythmIndex, matchingRhythms, nextDifference} from '../web/tap/match.mjs';

const data = JSON.parse(readFileSync(new URL('../web/data/lights.json',import.meta.url)));
const archive = rhythmIndex(data.lights);

test('only finite, positive, alternating cycles that cover a whole period qualify', () => {
  const base = {rhythm:'Fl', period:5, colour:'R'};
  const invalid = [
    base, {...base,rhythm:'F'}, {...base,colour:'RW',durations:[1,4]},
    {...base,period:'5',durations:[1,4]}, {...base,period:Infinity,durations:[1,4]},
    ...[[], [1,4,0], [0,5], [1,3], [1,4,-1,1], [NaN,5], [1,3,1]].map(durations=>({...base,durations}))
  ];
  assert.equal(rhythmIndex(invalid).length,0);
  const equal = rhythmIndex([{...base, rhythm:'Iso'}]);
  assert.deepEqual(equal[0].bars,[2.5,2.5]);
});

test('any flash can start a group, including near a wrap, with no guessed end', () => {
  const data = [[1,2,1,8],[1,8,1,2]].map(durations=>({rhythm:'Fl(2)',period:12,colour:'W',durations}));
  const index = rhythmIndex(data);
  assert.equal(index.length,1);
  const matches = matchingRhythms(index,[1,8,1,2,1,8,1],0);
  assert.equal(matches[0].lights.length,2);
  assert.deepEqual(matches[0].bars,[1,8,1,2]);
  assert.deepEqual(matches[0].next,[2]);
  assert.deepEqual(matchingRhythms(index,[8,1,2],0.4),[]);
  assert.deepEqual(matchingRhythms(index,[1,8,1,2.201],0.2),[]);
  assert.equal(matchingRhythms(index,[1,8,1,2.2],0.2).length,1);
});

test('every eligible archived light recovers its own exact cycle from each flash', () => {
  assert.ok(archive.length>50);
  for (const group of archive) {
    for (let i=0; i<group.bars.length; i+=2) {
      const bars = [...group.bars.slice(i), ...group.bars.slice(0,i)];
      const matches = matchingRhythms(archive,bars,0);
      assert.ok(matches.some(item=>item.lights===group.lights));
    }
  }
});

test('wharf interval sequence admits different cycles and phases, Point timing stays tied', () => {
  const matches = matchingRhythms(archive,[1,2],0);
  assert.ok(matches.some(m=>m.lights.some(l=>l.id==='atl-486')));
  assert.deepEqual(nextDifference(matches,2),{index:3,values:[2,5,8]});
  const sample = matchingRhythms(archive,[1,2,1],0);
  assert.deepEqual(sample.find(m=>m.bars.length===6).next,[2,5]);
  assert.deepEqual(nextDifference(sample,3),{index:3,values:[2,5,8]});
  const extended = matchingRhythms(archive,[1,2,1,8],0);
  assert.ok(extended.some(m=>m.lights.some(l=>l.id==='atl-193')));
  assert.ok(!extended.some(m=>m.lights.some(l=>l.id==='atl-486')));
  const point = matchingRhythms(archive,[1.5,3.5,1.5,3.5],0);
  assert.ok(point[0].lights.some(l=>l.id==='atl-487'));
  assert.ok(point[0].lights.some(l=>l.id==='pac-518'));
});

test('reject malformed, empty, excessive, partial and ambiguous sequences', () => {
  for (const text of ['', ' ','1,,,2', '1,2,', '0,1', '.0001,1', '60.1 2', '1 -2', '1x 2','NaN', '1e3', '1 '.repeat(17)])
    assert.equal(parseTiming(text),null,text);
  assert.deepEqual(parseTiming(' .5 , 1.25 2 '),[0.5,1.25,2]);
  for (const taps of [[1],[],null,[1,Infinity],[1,0],[NaN,1]]) assert.deepEqual(matchingRhythms(archive,taps,0.2),[]);
  assert.deepEqual(matchingRhythms(archive,[1,2],5),[]);
});
