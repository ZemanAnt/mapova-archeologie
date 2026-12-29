(()=>{"use strict";
const manifest={"OrbitControls.js":{"parts":["OrbitControls.js"],"bytes":26660,"sha256":"b4c6e53f98538535b11fd6655627d47fb5877b3ad972568bff0a7026c4b6d5c4"},"geometrie.js":{"parts":["data/geometrie-00.txt","data/geometrie-01.txt","data/geometrie-02.txt"],"bytes":1218330,"sha256":"6f0b3d9005050ab7c6c7dc556dccb6970fd0928c134822799a997e8df71c2ed3"},"gotika.js":{"parts":["gotika.js"],"bytes":149630,"sha256":"effe02c0a43a438ff20c8e89286a4d90c9da839b2e623bcab4e0e8a8ad052fef"},"kapitula.js":{"parts":["data/kapitula-00.txt","data/kapitula-01.txt","data/kapitula-02.txt"],"bytes":1271342,"sha256":"7b26d6a727dc2f50be4ba05376a1db6d67f1df5729afe771d9a18684b43b5e01"},"malby.js":{"parts":["data/malby-00.txt","data/malby-01.txt","data/malby-02.txt","data/malby-03.txt","data/malby-04.txt","data/malby-05.txt","data/malby-06.txt","data/malby-07.txt","data/malby-08.txt","data/malby-09.txt"],"bytes":4378709,"sha256":"3b7b5d955d76cb79eba625ecaed9fedca88189f036b45604f11b754fec45f4e7"},"martin.js":{"parts":["data/martin-20261230-00.txt","data/martin-20261230-01.txt","data/martin-20261230-02.txt"],"bytes":1213490,"sha256":"d127a31f68afdea0e9f38b1891a9c7663f1f99fbdf2a884e0941ef8bf069e682"},"teren.js":{"parts":["data/teren-00.txt","data/teren-01.txt","data/teren-02.txt","data/teren-03.txt"],"bytes":1487680,"sha256":"e9f70a8297330b19c6c770587abfddabc1452d6e7508171135fc46854b77967b"},"three.min.js":{"parts":["data/three.min-00.txt","data/three.min-01.txt"],"bytes":607784,"sha256":"f34446bf875b5fb0dcd93819ffe1d9e182d46634ee855f5d904c6c4ac7cdbc95"},"vavrinec.js":{"parts":["data/vavrinec-00.txt","data/vavrinec-01.txt","data/vavrinec-02.txt"],"bytes":916272,"sha256":"95a664d420de779d0316b2895977c219c42f8eae33449667ec133591411d7848"}};
const libraries=["three.min.js","OrbitControls.js"], data=["geometrie.js","teren.js","vavrinec.js","martin.js","kapitula.js","gotika.js"];
const globals={"three.min.js":()=>window.THREE,"OrbitControls.js":()=>window.THREE?.OrbitControls,"geometrie.js":()=>window.GEO,"teren.js":()=>window.TER,"vavrinec.js":()=>window.VAV,"martin.js":()=>window.MAR,"kapitula.js":()=>window.KAP,"gotika.js":()=>window.GOT,"malby.js":()=>window.MAL};
const initial=[...libraries,...data],total=initial.reduce((n,k)=>n+manifest[k].bytes,0),base=new URL("./",document.baseURI);
let done=0;
const progress=()=>{const el=document.getElementById("load");if(el)el.textContent=done>=total?"Připravuji scénu…":"Načítám model… "+Math.min(99,Math.round(done/total*100))+" %";};
window.vysWarning=text=>{
  const load=document.getElementById("load");
  if(load){load.textContent=text;load.setAttribute("role","alert");return;}
  let box=document.getElementById("vys-warning");
  if(!box){box=document.createElement("div");box.id="vys-warning";box.setAttribute("role","status");box.style.cssText="position:fixed;top:10px;right:10px;z-index:2000;max-width:90vw;background:#fff9ea;color:#2b2118;padding:12px;border:1px solid #8e2f1c;border-radius:6px;cursor:pointer";box.addEventListener("click",()=>box.remove());document.body.append(box);}
  box.textContent=text+" (klepnutím zavřete)";
};
let active=0,waiting=[];
async function get(path){
  if(active>=6)await new Promise(resolve=>waiting.push(resolve));else active++;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),45000);
  try{const r=await fetch(new URL(path,base),{signal:controller.signal});if(!r.ok)throw Error(path+" – HTTP "+r.status);return new Uint8Array(await r.arrayBuffer());}
  finally{clearTimeout(timer);const next=waiting.shift();if(next)next();else active--;}
}
const prepared=new Map(),loaded=new Map();
async function checked(k){
  if(!globalThis.crypto?.subtle)throw Error("Ověření SHA-256 vyžaduje HTTPS nebo localhost.");
  const f=manifest[k];if(!f)throw Error("Neznámý soubor "+k);
  const chunks=await Promise.all(f.parts.map(get)),size=chunks.reduce((a,b)=>a+b.length,0);
  if(size!==f.bytes)throw Error("Neplatná délka: "+k);
  const all=new Uint8Array(size);let offset=0;for(const c of chunks){all.set(c,offset);offset+=c.length;}
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",all)),x=>x.toString(16).padStart(2,"0")).join("");
  if(digest!==f.sha256)throw Error("Neplatný kontrolní součet: "+k);
  if(initial.includes(k)){done+=size;progress();}
  return all;
}
function prepare(k){
  if(!prepared.has(k)){const task=checked(k);prepared.set(k,task);task.catch(()=>{if(prepared.get(k)===task)prepared.delete(k);});}
  return prepared.get(k);
}
function run(k){
  if(loaded.has(k))return loaded.get(k);
  const task=(async()=>{const buf=await prepare(k);const url=URL.createObjectURL(new Blob([buf],{type:"text/javascript"}));
    try{await new Promise((ok,no)=>{const s=document.createElement("script");s.src=url;s.onload=ok;s.onerror=()=>no(Error("Nepodařilo se spustit "+k));document.body.append(s);});if(!globals[k]?.())throw Error("Chybí očekávaná data "+k);}
    finally{URL.revokeObjectURL(url);prepared.delete(k);}
  })();
  loaded.set(k,task);task.catch(()=>{if(loaded.get(k)===task)loaded.delete(k);});return task;
}
window.vysLoad=run;
// Fetch the required data concurrently, execute Three.js then its controls, and
// only release the user's original bootstrap when all six geometry sources exist.
window.DATAOK=(async()=>{initial.forEach(prepare);for(const k of libraries)await run(k);await Promise.all(data.map(run));progress();})();
window.DATAOK.catch(e=>window.vysWarning("Model se nepodařilo načíst: "+e.message+". Zkuste obnovit stránku."));
window.addEventListener("error",e=>{if(document.getElementById("load")&&e.message)window.vysWarning("Model se nepodařilo spustit: "+e.message);});
})();
