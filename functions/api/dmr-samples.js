// Narrow, read-only broker for numeric DMR 5G profile samples.
// No arbitrary upstream URL, no credentials, no user notes or raster uploads.
const UPSTREAM="https://ags.cuzk.gov.cz/arcgis2/rest/services/dmr5g/ImageServer/getSamples";
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{"Content-Type":"application/json; charset=utf-8","Cache-Control":status===200?"public, max-age=300":"no-store","X-Content-Type-Options":"nosniff"}});
export async function onRequestGet({request}){
 try{
  const url=new URL(request.url),raw=url.searchParams.get("geometry");
  if(!raw||raw.length>4500)return reply({error:{message:"Missing or oversized geometry"}},400);
  const a=JSON.parse(raw),pts=a.points;
  if(a.spatialReference?.wkid!==4326||!Array.isArray(pts)||pts.length<1||pts.length>40||!pts.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>=11.9&&p[0]<=19.05&&p[1]>=48.49&&p[1]<=51.12))return reply({error:{message:"Expected 1–40 WGS84 points in Czech coverage"}},400);
  const [x0,y0]=pts[0];
  if(pts.some(([x,y])=>Math.hypot((x-x0)*Math.cos(y0*Math.PI/180),y-y0)>0.065))return reply({error:{message:"Profile extent exceeds limit"}},400);
  const geometry=JSON.stringify({points:pts.map(p=>p.map(x=>+x.toFixed(8))),spatialReference:{wkid:4326}});
  const q=new URLSearchParams({f:"json",geometryType:"esriGeometryMultipoint",geometry,returnFirstValueOnly:"true",interpolation:"RSP_BilinearInterpolation",pixelSize:JSON.stringify({x:2,y:2,spatialReference:{wkid:5514}})});
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);
  try{
   const r=await fetch(UPSTREAM+"?"+q,{signal:controller.signal,redirect:"error",headers:{Accept:"application/json"}});
   if(!r.ok)return reply({error:{message:"ČÚZK HTTP "+r.status}},502);
   const txt=await r.text();if(txt.length>300000)return reply({error:{message:"Unexpected upstream response"}},502);
   const data=JSON.parse(txt);if(data.error||!Array.isArray(data.samples))return reply({error:{message:"ČÚZK did not return samples"}},502);
   return reply({samples:data.samples.map(s=>({location:s.location,value:s.value,resolution:s.resolution}))});
  }finally{clearTimeout(timer)}
 }catch(e){return reply({error:{message:"Invalid request or upstream unavailable"}},400)}
}
