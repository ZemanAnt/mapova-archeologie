import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash, webcrypto} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {fetchModel, extractGLB} from '../assets/model-loader.mjs';
import {onRequestGet} from '../functions/api/dmr-samples.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const read=path=>readFile(join(root,path));
const sites=['divoka-sarka','stara-kourim','marin','levy-hradec','osek-sekerice'];
for(const site of sites) test(site+' – původní data, SHA-256, GLB',async()=>{
  const text=await read('lokality/'+site+'.html');
  const config=JSON.parse(text.toString().match(/<script type="application\/json" id="model-config">([^<]+)<\/script>/)[1]);
  let peak=0,active=0,progress=0;
  const fetcher=async path=>{
    peak=Math.max(peak,++active);
    try{return new Response(await read(path.slice(1)))}finally{active--}
  };
  const model=await fetchModel(config,{fetcher,cryptoImpl:webcrypto,onProgress:(count,total)=>{
    progress=count;assert.equal(total,config.parts.length);
  }});
  assert.equal(sha(Buffer.from(await model.blob.arrayBuffer())),config.sha256);
  assert.equal(progress,config.parts.length);
  assert.ok(peak<=4);
  const glb=extractGLB(model.html);
  assert.ok(glb.size>20);
});

test('Poškozená, neúplná nebo nedostupná část se neotevře',async()=>{
  const bytes=Buffer.from('<!doctype html><script>window.__GLB_B64="x"</script></html>');
  const config={parts:[{path:'/test',bytes:bytes.length}],bytes:bytes.length,sha256:sha(bytes)};
  const options={cryptoImpl:webcrypto};
  await assert.rejects(fetchModel(config,{...options,fetcher:async()=>new Response('x')}),/délka/);
  const corrupt=Buffer.from(bytes);corrupt[5]=0;
  await assert.rejects(fetchModel(config,{...options,fetcher:async()=>new Response(corrupt)}),/SHA-256/);
  await assert.rejects(fetchModel(config,{...options,fetcher:async()=>new Response('',{status:404})}),/HTTP 404/);
  await assert.rejects(fetchModel(config,{...options,cryptoImpl:{}}),/HTTPS/);
  assert.throws(()=>extractGLB('window.__GLB_B64="eA=="'),/neúplný/);
});

test('Tiskový ZIP Levého Hradce, Osek DEM a deset souborů Vyšehradu',async()=>{
  const dir='assets/downloads/levy-hradec/';
  const manifest=JSON.parse(await read(dir+'manifest.json'));
  const zip=Buffer.concat(await Promise.all(manifest.parts.map(p=>read(dir+p))));
  assert.equal(zip.length,manifest.bytes);assert.equal(sha(zip),manifest.sha256);
  const dem=Buffer.concat(await Promise.all(['00','01'].map(n=>read('assets/osek-sekerice/dem-'+n+'.bin'))));
  assert.equal(sha(dem),'eb090d785034281deb790bbdce8a6fa0dd2798a8a20172b5da15e9c53df50126');
  const loader=(await read('vysehrad/loader.js')).toString();
  const files=JSON.parse(loader.split('const manifest=')[1].split(', initial=')[0]);
  assert.equal(Object.keys(files).length,10);
  for(const [name,info] of Object.entries(files)){
    const bytes=Buffer.concat(await Promise.all(info.parts.map(p=>read('vysehrad/'+p))));
    assert.equal(bytes.length,info.bytes,name);assert.equal(sha(bytes),info.sha256,name);
  }
});

const request=geometry=>({request:new Request('https://example.test/api/dmr-samples?'+new URLSearchParams({geometry}))});
const valid=JSON.stringify({points:[[14.4,50.1]],spatialReference:{wkid:4326}});
test('DMR – neplatný požadavek nevolá ČÚZK, platný používá pouze povolenou adresu',async()=>{
  const original=globalThis.fetch;
  try{
    let calls=0;
    globalThis.fetch=async (url,opts)=>{
      calls++;assert.match(url,/^https:\/\/ags\.cuzk\.gov\.cz\/arcgis2\/rest\/services\/dmr5g\/ImageServer\/getSamples\?/);
      assert.equal(opts.redirect,'error');
      return Response.json({samples:[{location:{x:14.4,y:50.1},value:'321.4',resolution:2}]});
    };
    for(const input of ['','not json','null',JSON.stringify({points:[[500,50]],spatialReference:{wkid:4326}}),
      JSON.stringify({points:[[14.4,50.1],[16,49]],spatialReference:{wkid:4326}})]) {
      assert.equal((await onRequestGet(request(input))).status,400);
    }
    assert.equal(calls,0);
    const ok=await onRequestGet(request(valid)); assert.equal(ok.status,200);
    assert.equal((await ok.json()).samples[0].value,'321.4'); assert.equal(calls,1);
    assert.match(ok.headers.get('cache-control'),/^private/);
    for(const mock of [async()=>new Response('',{status:503}),async()=>{throw Error('offline')},
      async()=>new Response('invalid json'),async()=>Response.json({samples:[null]}),
      async()=>new Response('x'.repeat(300001))]){
      globalThis.fetch=mock;
      const r=await onRequestGet(request(valid));assert.equal(r.status,502);assert.equal(r.headers.get('cache-control'),'no-store');
    }
  }finally{globalThis.fetch=original;}
});
