// obloha, světlo okolí a závěrečné zpracování obrazu (stínění koutů, záře oken, barevnost)
(function () {
const T = THREE;
const NOISE = 'float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n2(p);p=p*2.03+17.;a*=.5;}return s;}';
function sky() {
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, toneMapped: false, uniforms: { sun: { value: new T.Vector3(0, 1, 0) } },
    vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: NOISE + `varying vec3 d;uniform vec3 sun;void main(){vec3 v=normalize(d);float h=max(v.y,0.),s=max(dot(v,normalize(sun)),0.),low=1.-smoothstep(.05,.45,normalize(sun).y);
      vec3 c=mix(vec3(.62,.74,.84),vec3(.13,.27,.5),pow(h,.55));c=mix(c,vec3(1.,.66,.42),low*pow(1.-h,5.)*.6);
      vec2 p=v.xz/(v.y+.16)*1.15;float f=fb(p+3.),g=fb(p*2.3+f*1.4),k=smoothstep(.47,.78,f*.72+g*.36)*smoothstep(.015,.2,v.y);
      vec3 w=mix(vec3(.58,.63,.7),vec3(1.12,1.08,1.02),smoothstep(.35,.75,g+.12));c=mix(c,w,k*.86);c+=vec3(1.,.82,.55)*(pow(s,350.)*3.+pow(s,14.)*.16);
      if(v.y<0.)c=mix(c,vec3(.2,.2,.14),smoothstep(0.,-.06,v.y));gl_FragColor=vec4(c,1.);}` });
  const o = new T.Mesh(new T.SphereGeometry(620, 48, 32), m); o.frustumCulled = false; o.renderOrder = -10; return o;
}
// stárnutí povrchů podle polohy ve světě; mode 1 omítka venku, 2 kámen, 3 vnitřní omítka, 4 střecha, 5 tráva
function weather(m, mode) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', '#include <project_vertex>\nvWp=(modelMatrix*vec4(transformed,1.)).xyz;');
    const body = { 1: `float a=fb(vec2(vWp.x+vWp.z,vWp.y)*.42),b=fb(vec2((vWp.x-vWp.z)*3.1,vWp.y*.55));diffuseColor.rgb*=.74+.52*a;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.22,1.28,1.2)+.035,smoothstep(.55,.72,a)*.5);
        float d=smoothstep(1.5,.0,vWp.y+b*.8);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.2,.17,.13),d*.42);float q=smoothstep(1.7,0.,8.-vWp.y)*step(vWp.y,7.99)+smoothstep(2.,0.,12.2-vWp.y)*step(vWp.y,12.19);diffuseColor.rgb*=1.-.34*q*smoothstep(.38,.7,b);`,
      2: `float a=fb(vec2(vWp.x-vWp.z,vWp.y)*1.1),b=fb(vWp.xy*2.+vWp.zz);diffuseColor.rgb*=.68+.6*a;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.13,.13,.095),smoothstep(.5,.75,b)*.35+smoothstep(.9,0.,vWp.y)*.3);`,
      3: `float a=fb(vec2(vWp.x+vWp.z,vWp.y)*.6);diffuseColor.rgb*=.86+.26*a;diffuseColor.rgb*=1.-.13*smoothstep(1.2,0.,abs(vWp.y-.0))-.1*smoothstep(.6,0.,abs(vWp.y-8.3));`,
      4: `float a=fb(vWp.xz*.7+vWp.y*.5),b=fb(vWp.xz*3.);diffuseColor.rgb*=.66+.66*a;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.135,.06),smoothstep(.56,.76,b)*.34);`,
      5: `float a=fb(vWp.xz*.09),b=fb(vWp.xz*.8);diffuseColor.rgb*=.62+.5*a+.3*b;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.21,.19,.07),smoothstep(.5,.74,a)*.35);` }[mode];
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;' + NOISE).replace('#include <map_fragment>', '#include <map_fragment>\n{' + body + '}');
  }; m.customProgramCacheKey = () => 'w' + mode; return m;
}
function pipeline(R) {
  const big = R.capabilities.isWebGL2, q = new T.Mesh(new T.PlaneGeometry(2, 2)), qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); q.frustumCulled = false; qs.add(q);
  if (!big) return { render: (S, c) => R.render(S, c), size() {} };
  const vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', U = { tC: { value: null }, tD: { value: null }, tA: { value: null }, iP: { value: new T.Matrix4() }, res: { value: new T.Vector2() }, ar: { value: new T.Vector2() }, f: { value: 1 }, rad: { value: 1 }, bl: { value: .1 } };
  const posf = 'uniform sampler2D tD;uniform mat4 iP;vec3 vp(vec2 t){vec4 p=iP*vec4(t*2.-1.,texture2D(tD,t).x*2.-1.,1.);return p.xyz/p.w;}';
  const ao = new T.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: vs, fragmentShader: posf + `varying vec2 u;uniform vec2 ar;uniform float f,rad;
    void main(){if(texture2D(tD,u).x>.99999){gl_FragColor=vec4(1.);return;}vec3 P=vp(u);vec2 px=1./ar;vec3 a=vp(u+vec2(px.x,0.))-P,b=P-vp(u-vec2(px.x,0.)),c=vp(u+vec2(0.,px.y))-P,d=P-vp(u-vec2(0.,px.y));
      vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));float h=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,sum=0.,asp=ar.y/ar.x;
      for(int k=0;k<2;k++){float RW=k==0?rad:rad*.32,rr=clamp(RW*f*.5/-P.z,.004,.22),s=0.;for(int i=0;i<11;i++){float t=(float(i)+.6)/11.,an=h+float(i)*2.39996;vec3 v=vp(u+vec2(cos(an)*asp,sin(an))*rr*t)-P;float vv=dot(v,v),vn=dot(v,N)-.012-.0011*-P.z,g=max(RW*RW-vv,0.)/(RW*RW);s+=g*g*max(vn,0.)/(sqrt(vv)+.02);}sum+=s/11.;}
      gl_FragColor=vec4(vec3(clamp(1.-sum*1.45,0.,1.)),1.);}` });
  const fin = new T.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: vs, fragmentShader: posf + `varying vec2 u;uniform sampler2D tC,tA;uniform vec2 res,ar;uniform float bl;
    void main(){vec4 c=texture2D(tC,u);float z=vp(u).z,s=0.,w=0.;for(int x=-3;x<=3;x++)for(int y=-3;y<=3;y++){vec2 t=u+vec2(x,y)/ar;float k=1./(.16+abs(vp(t).z-z)*(6./(1.-z*.12)));s+=texture2D(tA,t).x*k;w+=k;}float a=s/w;
      vec3 col=c.rgb*mix(vec3(a*a*.7+a*.3,a*a*.8+a*.2,a),vec3(a),.35);
      vec3 b=vec3(0.);float n=0.;for(int i=0;i<24;i++){float r=sqrt((float(i)+.5)/24.),an=float(i)*2.39996;vec3 t=texture2DLodEXT(tC,u+vec2(cos(an)*res.y/res.x,sin(an))*r*.085,4.).rgb;float k=1.-r*.7;b+=max(t-.95,0.)*k;n+=k;}col+=b/n*bl*vec3(1.,.95,.86);
      vec2 v=u-.5;col*=1.-dot(v,v)*.42;gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      float l=dot(gl_FragColor.rgb,vec3(.3,.59,.11));gl_FragColor.rgb=mix(vec3(l),gl_FragColor.rgb,1.03);gl_FragColor.rgb+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5)-.5)/255.;}`.replace(/texture2DLodEXT/g, 'textureLod') });
  let C, A;
  return { U, size(w, h) { C && (C.dispose(), A.dispose(), C.depthTexture.dispose()); const d = new T.DepthTexture(w, h, T.UnsignedInt248Type); d.format = T.DepthStencilFormat;
      C = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, stencilBuffer: true, depthTexture: d, samples: 4 }); const aw = Math.ceil(w * .6), ah = Math.ceil(h * .6); A = new T.WebGLRenderTarget(aw, ah, { depthBuffer: false }); U.tC.value = C.texture; U.tD.value = d; U.tA.value = A.texture; U.res.value.set(w, h); U.ar.value.set(aw, ah); },
    render(S, cam) { U.iP.value.copy(cam.projectionMatrixInverse); U.f.value = cam.projectionMatrix.elements[5]; R.setRenderTarget(C); R.clear(); R.render(S, cam); q.material = ao; R.setRenderTarget(A); U.tA.value = null; R.render(qs, qc); U.tA.value = A.texture; q.material = fin; R.setRenderTarget(null); R.render(qs, qc); } };
}
window.OBRAZ = { sky, weather, pipeline, NOISE };
})();
