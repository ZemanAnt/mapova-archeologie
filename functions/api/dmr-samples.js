// Read-only, bounded broker for numeric DMR 5G profile samples.
const UPSTREAM="https://ags.cuzk.gov.cz/arcgis2/rest/services/dmr5g/ImageServer/getSamples";
const MAX_RESPONSE_BYTES=300000;
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{
  "Content-Type":"application/json; charset=utf-8",
  "Cache-Control":status===200?"private, max-age=300":"no-store",
  "X-Content-Type-Options":"nosniff"
}});
const error=(message,status)=>reply({error:{message}},status);

async function readJson(response){
  const declared=Number(response.headers.get("content-length"));
  if(declared>MAX_RESPONSE_BYTES) throw Error("Unexpected upstream response size");
  const reader=response.body?.getReader();
  if(!reader) throw Error("Missing upstream body");
  const decoder=new TextDecoder("utf-8",{fatal:true});
  let bytes=0,text="";
  try{
    while(true){
      const {done,value}=await reader.read();
      if(done)break;
      bytes+=value.byteLength;
      if(bytes>MAX_RESPONSE_BYTES){await reader.cancel();throw Error("Unexpected upstream response size");}
      text+=decoder.decode(value,{stream:true});
    }
    text+=decoder.decode();
    return JSON.parse(text);
  }finally{reader.releaseLock();}
}

export async function onRequestGet({request}){
  let pts;
  try{
    const url=new URL(request.url),raw=url.searchParams.get("geometry");
    if(!raw||raw.length>4500)return error("Missing or oversized geometry",400);
    const a=JSON.parse(raw);
    pts=a?.points;
    if(a?.spatialReference?.wkid!==4326||!Array.isArray(pts)||pts.length<1||pts.length>40||
      !pts.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=11.9&&p[0]<=19.05&&p[1]>=48.49&&p[1]<=51.12))
      return error("Expected 1–40 WGS84 points in Czech coverage",400);
    const [x0,y0]=pts[0];
    if(pts.some(([x,y])=>Math.hypot((x-x0)*Math.cos(y0*Math.PI/180),y-y0)>0.065))
      return error("Profile extent exceeds limit",400);
  }catch{return error("Invalid geometry JSON",400);}

  const geometry=JSON.stringify({points:pts.map(p=>p.map(x=>+x.toFixed(8))),spatialReference:{wkid:4326}});
  const q=new URLSearchParams({f:"json",geometryType:"esriGeometryMultipoint",geometry,returnFirstValueOnly:"true",
    interpolation:"RSP_BilinearInterpolation",pixelSize:JSON.stringify({x:2,y:2,spatialReference:{wkid:5514}})});
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
  try{
    const r=await fetch(UPSTREAM+"?"+q,{signal:controller.signal,redirect:"error",headers:{Accept:"application/json"}});
    if(!r.ok)return error("ČÚZK HTTP "+r.status,502);
    const data=await readJson(r);
    if(data?.error||!Array.isArray(data?.samples)||
       data.samples.some(s=>!s||typeof s!=="object"))
      return error("ČÚZK did not return valid samples",502);
    return reply({samples:data.samples.map(s=>({location:s.location,value:s.value,resolution:s.resolution}))});
  }catch(e){return controller.signal.aborted?error("ČÚZK response timed out",504):error("ČÚZK upstream unavailable or invalid response",502);}
  finally{clearTimeout(timer);}
}
