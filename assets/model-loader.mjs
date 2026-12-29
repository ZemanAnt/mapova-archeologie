// Shared loader for immutable LiDAR exports. No terrain data are modified.
export async function fetchModel(config, {fetcher = fetch, cryptoImpl = globalThis.crypto, onProgress = () => {}, timeoutMs = 45000} = {}) {
  if (!cryptoImpl?.subtle) throw Error('Kontrola SHA-256 vyžaduje bezpečné připojení (HTTPS nebo localhost).');
  const controller = new AbortController();
  const chunks = new Array(config.parts.length);
  let next = 0, count = 0;
  try {
    async function worker() {
      while (next < config.parts.length) {
        const i = next++, part = config.parts[i];
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
          const response = await fetcher(part.path, {signal: controller.signal, credentials: 'same-origin'});
          if (!response.ok) throw Error(part.path + ' – HTTP ' + response.status);
          const data = await response.arrayBuffer();
          if (data.byteLength !== part.bytes) throw Error('Neplatná délka části ' + (i + 1));
          chunks[i] = data;
          onProgress(++count, config.parts.length);
        } finally { clearTimeout(timer); }
      }
    }
    await Promise.all(Array.from({length: Math.min(4, chunks.length)}, worker));
    const blob = new Blob(chunks, {type: 'text/html;charset=utf-8'});
    if (blob.size !== config.bytes) throw Error('Neplatná délka 3D exportu.');
    const buffer = await blob.arrayBuffer();
    const digest = Array.from(new Uint8Array(await cryptoImpl.subtle.digest('SHA-256', buffer)), b => b.toString(16).padStart(2, '0')).join('');
    if (digest !== config.sha256) throw Error('Kontrolní součet SHA-256 nesouhlasí.');
    const html = new TextDecoder('utf-8', {fatal:true}).decode(buffer);
    if (!/^<!doctype html>/i.test(html) || !html.includes('window.__GLB_B64') || !html.includes('</html>')) throw Error('Neúplný 3D export.');
    return {blob, html};
  } catch (error) {
    controller.abort();
    throw error;
  }
}
export function extractGLB(html) {
  const marker = 'window.__GLB_B64="';
  const start = html.indexOf(marker);
  if (start < 0) throw Error('Model GLB není v exportu.');
  const from = start + marker.length, to = html.indexOf('"', from);
  if (to < 0) throw Error('Data GLB nejsou úplná.');
  const bytes = Uint8Array.from(atob(html.slice(from,to)), c => c.charCodeAt(0));
  if (bytes.length < 20) throw Error('GLB je neúplný.');
  const header = new DataView(bytes.buffer);
  if (header.getUint32(0,true) !== 0x46546c67 || header.getUint32(4,true) !== 2 || header.getUint32(8,true) !== bytes.length) throw Error('Neplatná hlavička GLB.');
  return new Blob([bytes], {type:'model/gltf-binary'});
}
function download(blob, name) {
  const a = document.createElement('a'), url = URL.createObjectURL(blob);
  a.href = url; a.download = name;
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
export function boot(config) {
  const get = id => document.getElementById(id);
  const frame=get('viewer'), loading=get('loading'), status=get('status'), detail=get('detail'),
    progress=get('progress'), htmlButton=get('html'), glbButton=get('glb'), retry=get('retry-model');
  let model=null, pageURL='', busy=false;
  async function start() {
    if (busy) return;
    busy=true; retry.hidden=true; progress.value=0; progress.max=config.parts.length;
    loading.style.display='flex'; status.textContent='Načítám a ověřuji 3D model…';
    htmlButton.disabled=glbButton.disabled=true;
    try {
      model=await fetchModel(config,{onProgress:(count,total)=>{
        progress.value=count; detail.textContent='Staženo '+count+' z '+total+' částí';
      }});
      htmlButton.disabled=glbButton.disabled=false;
      // Preserve verified downloads even on devices without usable WebGL.
      let gl=null;
      try {
        const canvas=document.createElement('canvas');
        gl=canvas.getContext('webgl2') || canvas.getContext('webgl');
        if(gl) gl.getExtension('WEBGL_lose_context')?.loseContext();
      } catch(_) { /* Browser may have disabled WebGL. */ }
      if(!gl){
        status.textContent='3D zobrazení vyžaduje WebGL';
        detail.textContent='Export je ověřen. Stáhněte HTML nebo GLB, případně povolte hardwarovou akceleraci v prohlížeči.';
        retry.hidden=false;
        return;
      }
      if (pageURL) URL.revokeObjectURL(pageURL);
      pageURL=URL.createObjectURL(model.blob);
      frame.addEventListener('load',()=>{loading.style.display='none';},{once:true});
      frame.src=pageURL;
      detail.textContent='Export ověřen. Spouštím 3D prohlížeč.';
    } catch (e) {
      model=null; status.textContent='Model se nepodařilo načíst';
      detail.textContent=e.name==='AbortError'?'Přenos překročil časový limit. Zkuste to znovu.':e.message;
      retry.hidden=false; console.error('LiDAR:', e);
    } finally { busy=false; }
  }
  retry.addEventListener('click', start);
  htmlButton.addEventListener('click',()=>{if(model)download(model.blob,config.htmlName);});
  glbButton.addEventListener('click',()=>{
    try { if(model)download(extractGLB(model.html), config.glbName); }
    catch(e){alert('GLB se nepodařilo stáhnout: '+e.message);}
  });
  // Keep the Blob URL alive when the page moves into the back/forward cache.
  window.addEventListener('pagehide',e=>{if(!e.persisted&&pageURL)URL.revokeObjectURL(pageURL);});
  start();
}
if (typeof document !== 'undefined') {
  const config = document.getElementById('model-config');
  if(config) boot(JSON.parse(config.textContent));
}
