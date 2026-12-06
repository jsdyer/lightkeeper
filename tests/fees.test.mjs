import test from 'node:test';
import assert from 'node:assert/strict';
import {quote} from '../web/navigation-fees/model.mjs';
test('port calls and regional entries have separate limits',()=>{
 const q=quote(100000,5);
 assert.equal(q.east.total,554313);assert.equal(q.east.next,0);
 assert.equal(q.west.total,1944175);assert.equal(q.west.next,388835);
 assert.equal(quote(100000,13).west.total,12*388835);
 assert.equal(quote(100000,12).west.next,0);
});
test('inclusive size boundaries and optional annual rate',()=>{
 assert.equal(quote(150,1).east.rate,36954);
 assert.equal(quote(160,1).east.rate,61590);
 assert.equal(quote(22500,1).east.rate,61590);
 assert.equal(quote(22510,1).east.rate,184771);
 assert.equal(quote(990,1).annual,36954+1169*990);
 assert.equal(quote(1000,1).annual,null);
});
test('invalid size or count never becomes a zero fee',()=>{
 for(const args of [[0,1],[101,1],[100,0],[100,1.2],[100,17]])assert.equal(quote(...args),null);
});
