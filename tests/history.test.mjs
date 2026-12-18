import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {index,find,series,initial,changes,signal,explain,runs,csv} from '../web/history/model.mjs'

const data=JSON.parse(readFileSync(new URL('../web/history/atlantic.json',import.meta.url)))
const list=index(data)
test('Every historical number restores only the PDF pages actually indexed',()=>{
  assert.equal(list.length,3509)
  const totals=data.editions.map(()=>0)
  for(const {number} of list) {
    const rows=series(data,number)
    const covered=rows.filter(r=>r.page)
    assert.equal(rows.length,33)
    for(const r of covered) {
      assert.ok(r.correction)
      assert.ok(explain(r.version))
      totals[r.i]++
    }
    assert.deepEqual(initial(rows),[covered[0],covered.at(-1)])
    assert.equal(runs(rows).reduce((n,g)=>n+g.last.i-g.first.i+1,0),covered.length)
  }
  assert.deepEqual(totals,data.editions.map(e=>e.observations))
  assert.equal(totals.reduce((n,m)=>n+m,0),89696)
})
test('Scan, name and signal filters preserve historical names and list numbers',()=>{
  assert.equal(find(list,'','scan').length,13)
  assert.equal(find(list,'','signal').length,71)
  assert.equal(find(list,'','nameChange').length,397)
  for(const [query,number] of [['LL 507','507'],['LL486','486'],['H3632','507'],
    ['Harbour Smart Buoy','98.8'],['Peggy’s Cove Wharf','486']]) {
    assert.equal(find(list,query)[0].number,number)
  }
  assert.equal(find(list,'H3632','signal').length,0)
  assert.deepEqual(series(data,'constructor'),[])
  assert.equal(find(list,'<img src=x>').length,0)
})
test('No interpolation over scan gaps or conflicting LL 110 rows',()=>{
  const single=series(data,'501')
  assert.equal(single.filter(r=>r.page).length,1)
  assert.equal(initial(single)[0],initial(single)[1])
  assert.equal(series(data,'110').at(-1).page,null)
  const rows=series(data,'487')
  assert.equal(runs(rows).length,2)
  assert.equal(initial(rows,'2009','2013'),null)
  assert.equal(initial(rows,'2023-08','2023-08'),null)
  assert.equal(initial(rows,'2026-01','2025-12'),null)
})
test('Published comparisons preserve decimal heights, corrections and printed signal codes',()=>{
  const rows=series(data,'486')
  const [a,b]=initial(rows)
  assert.equal(a.page,68)
  assert.equal(a.correction,'2009-05')
  assert.equal(b.page,75)
  assert.equal(explain(a.version),'Steady green')
  assert.equal(signal(b.version),'Fl G 3s')
  assert.deepEqual(changes(a.version,b.version),['rhythm','period','focal height','nominal range'])
  assert.deepEqual(runs(rows).map(x=>x.first.edition.issue),['2009','2023-08','2026-01'])
  assert.equal(series(data,'507').at(-2).correction,'2025-11')
  assert.deepEqual(initial(series(data,'545')).map(r=>signal(r.version)),['Fl W 10s','LFl R 6s'])
  assert.deepEqual(initial(series(data,'523'),'2024-12','2025-01').map(r=>signal(r.version)),['Fl G 4s','Q G 1s'])
})
test('CSV separates blanks, licence, corrections, original URLs and selected observations',()=>{
  const lines=csv(data,'486',series(data,'486')).trim().split('\r\n')
  assert.equal(lines.length,34)
  assert.match(lines[1],/"2001","front matter","",""/)
  assert.match(lines[2],/"2009","indexed","68","2009-05"/)
  assert.match(lines[3],/"2013","front matter","",""/)
  assert.match(lines[4],/Fs151-9-2023-08-eng.pdf/)
  assert.ok(lines.slice(1).every(s=>s.includes('Never use for navigation') && s.includes(data.attribution)))
})
