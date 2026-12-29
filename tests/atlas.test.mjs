import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {manifest,parseTable,merge,time,stamp,unpack} from '../feed.mjs';
import {graphic} from '../graphic.mjs';

const data=JSON.parse(readFileSync(new URL('../summary.json',import.meta.url)));
const key='20260101121500';
const entry=(id='10',ts=key)=>Array.from({length:61},(_,i)=>i===0?id:i===59?ts:'x').join('\t');
test('only quarter-hour event exports on the expected host are accepted',()=>{
  const index='123 '+ 'a'.repeat(32)+' http://data.gdeltproject.org/gdeltv2/'+key+'.export.CSV.zip';
  assert.deepEqual(manifest(index,time(key)),{key,bytes:123});
  assert.throws(()=>manifest(index+'\n'+index));
  assert.throws(()=>manifest(index.replace('gdeltproject.org','invalid.example')));
  assert.throws(()=>manifest(index,time(key)-3600000));
  assert.throws(()=>time('20260230121500'));
  assert.throws(()=>time('20260201121800'));
  assert.equal(stamp(time(key)),key);
});
test('IDs are counted once within a batch, with no records in the result',()=>{
  assert.deepEqual(parseTable([entry(),entry(),entry('11')].join('\n'),key),{rows:3,distinct:2});
  for(const bad of ['x',entry('x'),entry('9','20260101120000'),'']){
    assert.throws(()=>parseTable(entry()+'\n'+bad+' ',key),bad?'invalid row':'empty line');
  }
});
test('invalid archive rejected before use',async()=>{
  await assert.rejects(unpack(new Uint8Array(42),key));
});
test('same batch is idempotent, changed content cannot overwrite it',()=>{
  const v={key,hash:'abc',received:42};
  const existing=merge([],v);
  assert.equal(merge(existing,{...v,received:100}),existing);
  assert.throws(()=>merge(existing,{...v,hash:'other'}));
  assert.deepEqual(existing,[v]);
});
test('older inserts never demote latest, retention is bounded',()=>{
  let history=[];
  for(let i=0;i<100;i++)history=merge(history,{key:stamp(time(key)-i*900000),hash:'A'});
  assert.equal(history.length,96);
  assert.equal(history[0].key,key);
});
test('mixed-source accounting and fixed denominators',()=>{
  assert.equal(data.releases.length,36);
  for(const r of data.releases){
    assert.equal(r.mix.reduce((x,y)=>x+y),r.pool);
    assert.ok(r.pool>=r.active && r.active>=r.clusters && r.categories<=36);
  }
  assert.deepEqual(data.rates.reduce(([n,d],[i,j])=>[n+i,d+j],[0,0]),[304,4181]);
});
test('all 72 figures retain original observation month and separate fixed assessment',()=>{
  for(const [i,r] of data.releases.entries())for(const en of [true,false]){
    const svg=graphic(data,i,en);
    assert.ok(svg.includes(r.month.slice(0,4)+'-'+r.month.slice(4)));
    assert.match(svg,/width="1600" height="900"/);
    assert.match(svg,/v1\.0/);
    assert.match(svg,/4\/854/);
    assert.doesNotMatch(svg,/NaN|undefined|Infinity|<script/);
  }
});
