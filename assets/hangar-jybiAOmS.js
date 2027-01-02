import{Cn as e,Dn as t,Dt as n,En as r,Gt as i,Ht as a,It as o,Lt as s,Mt as c,Nt as l,Ot as u,Pt as d,Qt as f,Rt as p,Sn as m,Tn as h,Ut as g,Wt as _,Xt as v,Zt as y,an as ee,bn as b,cn as x,ct as te,dn as S,en as ne,hn as C,jt as re,kt as ie,ln as ae,lt as oe,mn as se,nn as w,pn as ce,vn as T,xn as E,yn as D,zt as O}from"./index-r7pcE2u4.js";import{a as le,r as k}from"./texturas-Bl2hRX1I.js";var A={z:4,radio:15},j={x:15,z:-19.4,ancho:31,alto:9,fondo:8},M={bajo:9.3,alto:24.3},N=4183295,P=0xa45cff,F=e=>Number(e).toFixed(3),I=e=>{let t=new d(e);return`vec3(${F(t.r)}, ${F(t.g)}, ${F(t.b)})`},L=`
  uniform float uTiempo;
  uniform vec3 uHoyo; uniform vec3 uX; uniform vec3 uY; uniform vec4 uForma;
  const vec3 CIAN = ${I(N)};
  const vec3 VIOLETA = ${I(P)};
  const vec3 FRIA = vec3(0.78, 0.89, 1.0);
  const vec3 CALIDA = vec3(1.0, 0.56, 0.24);

  // Un tubo largo que pasa a la distancia d (medida de través).
  float tubo(vec2 d, vec2 n) { return max(0.0, dot(d, n) + 0.12 * length(d)) / (dot(d, d) + 0.5); }
  // Distancia al contorno de la boca: negativa adentro.
  float contorno(vec2 p) {
    vec2 q = vec2(abs(p.x) - ${F(29)}, p.y - ${F(20)});
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - ${F(11)};
  }
  // Una lámpara del techo cada 15 × 12: cuánto cae en g, borrosa en b.
  float lampara(vec2 p, float b) {
    vec2 g = abs(vec2(mod(p.x + 7.5, 15.0) - 7.5, mod(p.y + 8.0, 12.0) - 6.0));
    vec2 m = vec2(3.9, 0.85);
    vec2 k = smoothstep(m + b, m - b, g);
    return k.x * k.y * min(1.0, 1.4 / (0.6 + b));
  }
  float raya(float d, float b) { return exp(-d * d / (b * b)) * min(1.0, 0.5 / b); }
  // ¿El rayo sale por la boca?
  float porLaBoca(vec3 p, vec3 r, float b) {
    if (r.z > -0.02) return 0.0;
    vec2 q = p.xy + r.xy * ((${F(-48)} - p.z) / r.z);
    return smoothstep(b, -b, contorno(q)) * smoothstep(-b, b, q.y);
  }

  // Toda la luz que le llega a un punto mate.
  vec3 luzDeHangar(vec3 p, vec3 n) {
    vec3 e = mix(vec3(0.16, 0.18, 0.23), vec3(0.32, 0.36, 0.43), 0.5 + 0.5 * n.y);
    vec2 c = vec2(mod(p.x + 7.5, 15.0) - 7.5, mod(p.z + 8.0, 12.0) - 6.0) * vec2(0.17, 0.27);
    e += FRIA * max(0.0, n.y) * (0.06 + 0.46 * exp(-dot(c, c)));
    float s = sign(p.x);
    vec2 pared = vec2(${F(44.1)} * s - p.x, 0.0);
    e += CIAN * 1.5 * tubo(vec2(pared.x, ${F(M.bajo)} - p.y), n.xy);
    e += VIOLETA * 1.5 * tubo(vec2(pared.x, ${F(M.alto)} - p.y), n.xy);
    // El marco de la boca y el aro de la plataforma.
    vec2 m = vec2(contorno(p.xy) - 1.0, p.z - ${F(-47.1)});
    e += CIAN * (0.95 / (dot(m, m) + 1.3));
    vec2 a = vec2(length(p.xz - vec2(0.0, ${F(A.z)})) - ${F(A.radio+.7)}, p.y);
    e += CIAN * (0.16 / (dot(a, a) + 0.5)) * (1.0 - 0.6 * smoothstep(0.0, -1.5, a.x));
    // La tira de luz bajo el andén.
    float bajo = step(p.y, ${F(j.alto-.85)}) * smoothstep(${F(j.ancho/2+2)}, ${F(j.ancho/2-1)}, abs(p.x - ${F(j.x)}));
    e += mix(CIAN, FRIA, 0.75) * 1.7 * bajo * tubo(vec2(${F(j.alto-1.2)} - p.y, ${F(j.z+j.fondo/2-.6)} - p.z), n.yz);
    // El agujero negro: entra por la boca y pega de frente.
    float cara = dot(n, uHoyo) + 0.1;
    if (cara > 0.0) e += CALIDA * 1.15 * cara * porLaBoca(p + n * 0.2, uHoyo, 5.0);
    return e;
  }

  // Lo que se ve reflejado: se sigue el rayo hasta el techo, la pared y la boca, y se mira qué luces
  // hay allá. Cada plano se apaga suave en sus bordes: así no quedan cortes en el piso.
  vec3 reflejo(vec3 p, vec3 r, float ru) {
    vec3 c = vec3(0.045, 0.058, 0.08) * (0.9 + 0.7 * r.y);
    if (r.y > 0.01) {
      float t = (${F(44)} - p.y) / r.y, b = 0.5 + ru * t * 0.55;
      vec2 q = p.xz + r.xz * t;
      c += FRIA * 2.4 * lampara(q, b) * smoothstep(b, -b, abs(q.x) - ${F(45)}) * smoothstep(-b, b, q.y - ${F(-48)});
    }
    float rx = abs(r.x) < 1e-3 ? 1e-3 : r.x;
    float t = (sign(rx) * ${F(45)} - p.x) / rx, b = 0.4 + ru * t * 0.55;
    vec2 q = p.yz + r.yz * t;
    c += (CIAN * 3.2 * raya(q.x - ${F(M.bajo)}, b) + VIOLETA * 3.2 * raya(q.x - ${F(M.alto)}, b)) * smoothstep(-b, b, q.y - ${F(-48)}) * smoothstep(-b, b, q.x);
    if (r.z < -0.01) {
      t = (${F(-48)} - p.z) / r.z;
      b = 0.4 + ru * t * 0.55;
      q = p.xy + r.xy * t;
      float d = contorno(q), piso = smoothstep(-b, b, q.y);
      c += (CIAN * 3.4 * raya(d - 0.9, b) + VIOLETA * 2.4 * raya(d - 4.4, b)) * piso;
      // El disco y el resplandor del agujero, como los dibuja el cielo.
      vec2 ab = vec2(dot(r, uX), dot(r, uY)) / uForma.x;
      float bo = 1.0 + ru * 9.0;
      float anillo = exp(-pow((length(ab) - 7.0) / (2.0 + bo), 2.0)) + exp(-pow(ab.y / (1.0 + bo), 2.0) - pow(ab.x / 15.0, 2.0));
      c += CALIDA * (2.8 * anillo / (1.0 + ru * 2.0) + 0.55 * exp(-length(ab) / 17.0)) * smoothstep(b, -b, d) * piso;
    }
    return min(c, vec3(2.2));
  }`;function ue(e,{fino:t=!0,cuantos:n=0,seVe:r=null,...i}={}){let a=new w({vertexColors:!0,...i}),{aparte:o,metales:s,tiempo:c,cielo:l}=e;return t&&(a.defines={FINO:``}),a.onBeforeCompile=e=>{Object.assign(e.uniforms,{uTiempo:c,uAparte:o,uMetales:{value:s},uHoyo:l.uHoyo,uX:l.uX,uY:l.uY,uForma:l.uForma}),e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>
attribute float luz; attribute float mueble; attribute vec3 tela; uniform vec4 uAparte; varying float vLuz; varying vec3 vSitio; varying vec3 vTela;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>
        if (mueble > 91.0 - 0.5) transformed += uAparte.xyz;
        vLuz = luz; vTela = tela; vSitio = (modelMatrix * vec4(transformed, 1.0)).xyz;`).replace(`#include <project_vertex>`,`#include <project_vertex>
        if (uAparte.w > 0.5 && abs(mueble - 90.0) < 0.5) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>\nuniform mediump sampler2DArray uMetales; varying float vLuz; varying vec3 vSitio; varying vec3 vTela;\n${L}`).replace(`#include <color_fragment>`,`#include <color_fragment>
        vec4 metal = texture(uMetales, vTela);
        bool lampara_ = vLuz >= 1.0;
        float acero = smoothstep(0.4, 0.66, metal.a);   // cuánto es metal desnudo
        if (!lampara_) {
          // Donde la pintura saltó se ve el acero de abajo.
          if (abs(vTela.z - 6.0) < 0.5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.24, 0.26, 0.28), acero);
          diffuseColor.rgb *= 0.25 + 1.5 * metal.b;
        }`).replace(`#include <normal_fragment_maps>`,`#include <normal_fragment_maps>
        #ifdef FINO
        if (!lampara_) {
          // El relieve, puesto sobre la cara con lo que cambia la textura de un punto al siguiente.
          vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition);
          vec2 ux = dFdx(vTela.xy), uy = dFdy(vTela.xy);
          vec3 px = cross(normal, dx), py = cross(dy, normal);
          vec3 T = py * ux.x + px * uy.x, B = py * ux.y + px * uy.y;
          float esc = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-12));
          vec2 rel = (metal.rg - 0.50196) * 2.0;
          normal = normalize(normal + (T * rel.x + B * rel.y) * esc);
        }
        #endif`).replace(`#include <emissivemap_fragment>`,`float brillo = vLuz;
        if (lampara_) {
          float vuelta = atan(vSitio.z - ${F(A.z)}, vSitio.x);
          if (brillo >= 20.0) brillo = (brillo - 20.0) * (0.45 + 1.4 * pow(0.5 + 0.5 * cos(vuelta * 2.0 + uTiempo * 1.3), 10.0));
          else if (brillo >= 10.0) brillo = (brillo - 10.0) * (0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTiempo * 2.4 - vuelta * 3.0), 2.0));
          // Las más fuertes tienen el centro casi blanco, como un tubo de verdad.
          totalEmissiveRadiance += diffuseColor.rgb * brillo + vec3(0.42) * max(0.0, brillo - 1.9);
          diffuseColor.rgb *= 0.2;
        } else {
          vec3 N = inverseTransformDirection(normal, viewMatrix);
          // Los rincones son más oscuros: contra el piso, contra el techo y contra las paredes.
          float rincon = mix(mix(0.42, 1.0, smoothstep(-1.0, 7.0, vSitio.y)) * mix(0.45, 1.0, smoothstep(${F(45)}, ${F(32)}, vSitio.y)), mix(0.5, 1.0, smoothstep(${F(46)}, ${F(37)}, abs(vSitio.x))), step(0.7, abs(N.y)));
          totalEmissiveRadiance += diffuseColor.rgb * (1.0 - 0.45 * acero) * luzDeHangar(vSitio, N) * rincon * (0.35 + 2.2 * brillo);
          #ifdef FINO
          vec3 V = normalize(cameraPosition - vSitio);
          // Donde el relieve cambia mucho de un punto al siguiente, el reflejo se abre: si no, titila.
          float ru = clamp(0.6 - 0.6 * metal.a + min(0.5, 1.2 * length(fwidth(N))), 0.06, 1.0);
          float fr = pow(1.0 - max(0.0, dot(N, V)), 4.0);
          vec3 f0 = mix(vec3(0.035), vec3(0.2) + diffuseColor.rgb * 1.1, acero);
          // Adentro del andén no se ven las luces de afuera.
          float tapado = 1.0 - 0.85 * step(0.25, vSitio.y) * step(vSitio.y, ${F(j.alto-.9)}) * step(abs(vSitio.x - ${F(j.x)}), ${F(j.ancho/2)}) * step(abs(vSitio.z - ${F(j.z)}), ${F(j.fondo/2-.05)});
          // En la pintura y el caucho vistos de frente casi no hay reflejo: no se calcula.
          float cuanto = smoothstep(0.05, 0.16, acero + fr);
          if (cuanto > 0.0) totalEmissiveRadiance += cuanto * reflejo(vSitio, reflect(-V, N), ru) * (f0 + (1.0 - f0) * fr * (0.15 + 0.6 * acero)) * rincon * tapado;
          diffuseColor.rgb *= 1.0 - 0.4 * acero;
          #endif
        }`).replace(`#include <lights_fragment_end>`,`#include <lights_fragment_end>
reflectedLight.directDiffuse *= 0.58; reflectedLight.indirectDiffuse *= 0.5;`).replace(`#include <envmap_fragment>`,`#include <envmap_fragment>
        // Aire de la nave: con la distancia todo se va a un azul oscuro, cálido cerca de la boca.
        if (!lampara_) {
          float aire = 1.0 - exp(-max(0.0, distance(cameraPosition, vSitio) - 30.0) * 0.0065);
          outgoingLight = mix(outgoingLight, mix(vec3(0.03, 0.055, 0.1), vec3(0.15, 0.085, 0.06), smoothstep(0.0, -50.0, vSitio.z) * 0.6), aire);
        }`),r&&(e.uniforms.uSeVe=r,e.vertexShader=e.vertexShader.replace(`#include <common>`,`#include <common>\nuniform float uSeVe[${n}]; varying float vSeVe;`).replace(`#include <begin_vertex>`,`#include <begin_vertex>\nvSeVe = mueble > ${n-1}.5 ? 1.0 : uSeVe[int(mueble + 0.5)];`),e.fragmentShader=e.fragmentShader.replace(`#include <common>`,`#include <common>
varying float vSeVe;`).replace(`#include <clipping_planes_fragment>`,`#include <clipping_planes_fragment>
        if (vSeVe < 0.999 && vSeVe < fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) + 0.004) discard;`))},a.customProgramCacheKey=()=>r?`hangar|muebles`:`hangar`,a}function de(){let e=[],t=[],n=[],i=[],a=new d,o=new r,s=(r,s)=>{for(let l of[0,1,2,0,2,3])e.push(...r[l]),t.push(...s[l],+!!c.anden),n.push(a.r,a.g,a.b),i.push(o.x,o.y,o.z)},c={anden:!1,cinta(e,t,n,r,i,c,l=1){o.set(...i),a.set(c).multiplyScalar(l);for(let i=0;i+1<e.length;i++)s([e[i],t[i],t[i+1],e[i+1]],[[0,n],[0,r],[0,r],[0,n]])},linea(e,t,n,i,c,l=1){o.set(...i),a.set(c).multiplyScalar(l);let[u,d,f]=[e,t,n].map(e=>new r(...e)),p=d.clone().sub(u).setLength(f.length()),m=(e,t,n)=>e.clone().addScaledVector(p,t).addScaledVector(f,n).toArray();for(let[e,t,n,r]of[[u,u,-1,0],[u,d,0,0],[d,d,0,1]])s([m(e,n,-1),m(t,r,-1),m(t,r,1),m(e,n,1)],[[n,-1],[r,-1],[r,1],[n,1]])},aro(e,t,n,r,i,a,o=1,s=96){let l=r=>Array.from({length:s+1},(i,a)=>[e+Math.cos(a/s*Math.PI*2)*r,t,n+Math.sin(a/s*Math.PI*2)*r]);c.cinta(l(r-i),l(r+i),-1,1,[0,1,0],a,o)},malla(){let r=new ie;r.setAttribute(`position`,new g(e,3)),r.setAttribute(`lejos`,new g(t,3)),r.setAttribute(`color`,new g(n,3)),r.setAttribute(`mira`,new g(i,3));let a=new T({uniforms:{uAnden:{value:1}},vertexColors:!0,transparent:!0,depthWrite:!1,blending:2,side:2,vertexShader:`uniform float uAnden; attribute vec3 lejos; attribute vec3 mira; varying vec2 vL; varying vec3 vC;
          void main() {
            vL = lejos.xy;
            vC = color * mix(1.0, uAnden, lejos.z) * smoothstep(0.0, 0.12, dot(mira, normalize(cameraPosition - position)));
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,fragmentShader:`varying vec2 vL; varying vec3 vC;
          void main() {
            float d = min(1.0, length(vL));
            float k = exp(-d * 4.2) * (1.0 - d) * (1.0 - d);
            gl_FragColor = vec4(vC * k, 1.0);
            #include <colorspace_fragment>
          }`}),o=new ne(r,a);return o.renderOrder=11,o}};return c}function fe({tiempo:e},t=110){let n=new Float32Array(t*3);for(let e=0;e<n.length;e++)n[e]=Math.sin(e*127.1+3.7)*43758.5453%1;for(let e=0;e<n.length;e++)n[e]=Math.abs(n[e]);let r=new ie;r.setAttribute(`position`,new u(n,3));let i=new T({uniforms:{uTiempo:e,uAlto:{value:800}},transparent:!0,depthWrite:!1,blending:2,vertexShader:`uniform float uTiempo; uniform float uAlto; varying vec3 vC;
      void main() {
        float k = fract(position.z + uTiempo * (0.006 + 0.01 * position.x));
        float cae = k * k;   // al final van más rápido
        vec3 p = vec3((position.x - 0.5) * 84.0 * (1.0 - 0.45 * cae), 2.0 + position.y * 34.0 + sin(uTiempo * 0.3 + position.x * 40.0) * 0.8, mix(34.0, ${F(-54)}, cae));
        // Delante de lo que se está armando no pasa ninguna.
        float libre = smoothstep(13.0, 20.0, distance(p.xz, vec2(0.0, ${F(A.z+4)})));
        vC = mix(vec3(0.5, 0.8, 1.0), vec3(1.0, 0.66, 0.36), smoothstep(-5.0, -45.0, p.z)) * smoothstep(0.0, 0.1, k) * smoothstep(1.0, 0.93, k) * libre * (0.35 + 0.35 * sin(uTiempo * (0.7 + position.y) + position.z * 30.0));
        vec4 v = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * v;
        gl_PointSize = clamp(uAlto * (0.09 + 0.1 * position.y) / -v.z, 1.5, 9.0);
      }`,fragmentShader:`varying vec3 vC;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(vC * exp(-d * d * 3.5) * step(d, 1.0), 1.0);
      }`}),a=new ae(r,i);a.frustumCulled=!1,a.renderOrder=12;let o=new h;return a.onBeforeRender=e=>i.uniforms.uAlto.value=e.getDrawingBufferSize(o).y,a}var R=24;function pe(e,t){let n=new Uint16Array(e*t),r=2*Math.PI/((t-1)*8),a=e=>-e+3*e*e;for(let i=1;i<e;i++){let o=i/(e-1)*R,s=0,c=1/o,l=-1;for(let u=0;u<t;u++){n[u*e+i]=O.toHalfFloat((l>=0?l:s)*o);for(let e=0;e<8&&l<0;e++){let[e,t]=[c,a(s)],[n,i]=[c+r/2*t,a(s+r/2*e)],[o,u]=[c+r/2*i,a(s+r/2*n)],[d,f]=[c+r*u,a(s+r*o)];s+=r/6*(e+2*n+2*o+d),c+=r/6*(t+2*i+2*u+f),s>=.5?l=.5:s<=0&&(l=0)}}}let o=new p(n,e,t,ce,i);return o.minFilter=o.magFilter=v,o.needsUpdate=!0,o}function me(e){let t=20270101,n=()=>{t=t+0x6d2b79f5|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296},r=(e,t)=>{let r=Float32Array.from({length:e*t},n),i=e=>e*e*(3-2*e);return(n,a)=>{let[o,s]=[n*e,a*t],[c,l]=[Math.floor(o),Math.floor(s)],[u,d]=[i(o-c),i(s-l)],f=(n,i)=>r[i%t*e+n%e];return(f(c,l)*(1-u)+f(c+1,l)*u)*(1-d)+(f(c,l+1)*(1-u)+f(c+1,l+1)*u)*d}},i=t=>{let n=t.map(([e,t,n])=>[r(e,t),n]),i=new Float32Array(e*e),[a,o]=[1/0,-1/0];for(let t=0;t<e;t++)for(let r=0;r<e;r++){let s=0;for(let[i,a]of n)s+=i(r/e,t/e)*a;i[t*e+r]=s,a=Math.min(a,s),o=Math.max(o,s)}return i.map(e=>(e-a)/(o-a))},a=i([[6,40,1],[14,96,.6],[30,200,.35]]),o=i([[3,3,1],[7,7,.5],[16,16,.25]]),s=new Uint8Array(e*e*4);for(let t=0;t<e*e;t++)s[t*4]=a[t]*255,s[t*4+2]=o[t]*255,s[t*4+3]=128;let c=Math.round(e*e/900);for(let t=0;t<c;t++){let[t,r]=[n()*e,n()*e],i=.16+.84*n()**5,a=.55+i*.75,o=n()*255;for(let n=-3;n<=3;n++)for(let c=-3;c<=3;c++){let[l,u]=[Math.floor(t)+c,Math.floor(r)+n],d=(l+.5-t)**2+(u+.5-r)**2,f=(u+e)%e*e+(l+e)%e,p=i*Math.exp(-d/(a*a))*255;p<=s[f*4+1]||(s[f*4+1]=p,s[f*4+3]=o)}}let l=new p(s,e,e,S);return l.wrapS=l.wrapT=se,l.minFilter=y,l.magFilter=v,l.generateMipmaps=!0,l.needsUpdate=!0,l}var he=`
  uniform sampler2D uRuido;
  uniform sampler2D uRayos;
  uniform vec2 uTabla;
  uniform vec3 uHoyo;   // hacia dónde queda, y los dos ejes de su imagen
  uniform vec3 uX;
  uniform vec3 uY;
  uniform vec4 uForma;  // radianes por cada masa, seno y coseno de la inclinación del disco, tiempo
  varying vec3 vDir;
  const float PI = 3.14159265;
  const float VUELTA = 6.2831853;
  const float R0 = 4.8;
  const float R1 = 17.0;
  const float BMAX = ${R.toFixed(1)};

  // A qué distancia del agujero cruza el disco un rayo, después de girar psi a su alrededor.
  float cruce(float psi, float b) {
    vec2 st = (vec2(min(b, BMAX) / BMAX, psi / VUELTA) * (uTabla - 1.0) + 0.5) / uTabla;
    return b / max(textureLod(uRayos, st, 0.0).r, 1e-4);
  }
  // Las vetas del gas. Lo de adentro da la vuelta más rápido que lo de afuera, así que el dibujo se
  // iría enrollando sin fin: van dos copias a destiempo, y cada una se borra antes de enrollarse.
  // corre: todo se va acercando al agujero.
  float vetas(float fi, float k, float r, float lod) {
    float w = 0.05 * pow(R0 / r, 1.5);
    float corre = uForma.w * 0.022;
    #if FINO > 0
    vec2 fase = fract(vec2(uForma.w / 16.0, uForma.w / 16.0 + 0.5));
    vec2 g = fi - w * 16.0 * (fase - 0.5);
    vec2 v1 = vec2(textureLod(uRuido, vec2(g.x * 2.0, k * 0.8 + corre), lod).r, textureLod(uRuido, vec2(g.y * 2.0 + 0.37, k * 0.8 + corre + 0.21), lod).r);
    #if FINO < 2
    vec2 v2 = v1;
    #else
    vec2 v2 = vec2(textureLod(uRuido, vec2(g.x * 4.0 + 0.31, k * 1.7 + corre * 1.6), lod + 1.0).r, textureLod(uRuido, vec2(g.y * 4.0 + 0.83, k * 1.7 + corre * 1.6 + 0.4), lod + 1.0).r);
    #endif
    float m = abs(fase.x * 2.0 - 1.0);
    float a = mix(v1.x, v1.y, m), c = mix(v2.x, v2.y, m);
    // Al mezclar dos copias se pierde contraste: se le devuelve.
    float suma = (a * 0.62 + c * 0.38 - 0.5) * (1.0 + 0.5 * (1.0 - m) * m * 4.0) + 0.5;
    #else
    float suma = 0.62 * textureLod(uRuido, vec2(fi * 2.0 - uForma.w * 0.02, k * 0.8 + corre), lod).r + 0.38 * textureLod(uRuido, vec2(fi * 4.0 - uForma.w * 0.03, k * 1.7 + corre), lod).r;
    #endif
    return smoothstep(0.24, 0.78, suma);
  }

  // El gas del disco donde lo cruza el rayo. r: a qué distancia; ancho: cuánto cambia r de un punto
  // de la pantalla al siguiente (para no dibujar vetas más finas que eso).
  vec4 gas(float r, float ancho, float psi, vec2 bh) {
    if (r < 2.05 || r > 23.0) return vec4(0.0);
    float s = sin(psi);
    vec2 q = vec2(s * bh.x, s * bh.y * uForma.z - cos(psi) * uForma.y);   // el punto, en el plano del disco
    float ang = atan(q.y, q.x);
    float k = (r - R0) / (R1 - R0);
    float lod = clamp(log2(ancho / (R1 - R0) * 0.8 * float(textureSize(uRuido, 0).x)), 0.0, 5.0);
    float v = vetas(ang / VUELTA, k, r, lod);
    float perfil = smoothstep(R0 - 0.2, R0 + 1.0, r) * pow(R0 / r, 1.5) * (1.0 - smoothstep(R1 * 0.55, R1, r));
    // El lado del gas que viene hacia acá se ve más brillante.
    float doppler = 1.0 / pow(1.0 + 0.24 * sqrt(R0 / r) * q.x * uForma.y, 3.0);
    float luz = perfil * (0.1 + 1.9 * v * v) * 2.9;

    // La luz que cae: dos brazos en espiral que llegan desde afuera del disco, cruzan su borde de
    // adentro y se pierden en la sombra. Por ellos bajan pulsos, cada vez más rápido.
    float lr = log(r);
    float brazo = cos(2.0 * (ang + 2.3 * lr) - uForma.w * 0.5);
    float cae = exp((brazo - 1.0) * mix(5.0, 12.0, smoothstep(15.0, 5.0, r)));
    float pulso = pow(0.5 + 0.5 * sin(r * r * 0.05 + 7.0 * lr + uForma.w * 2.6 + v * 2.0), 3.0);
    float borde = smoothstep(2.05, 3.6, r) * (1.0 - smoothstep(11.0, 19.0, r));
    float caida = cae * (0.22 + 1.5 * pulso) * borde * pow(6.0 / (r + 2.0), 0.8) * (0.6 + 0.8 * v);

    luz *= doppler;
    vec3 c = mix(vec3(0.85, 0.16, 0.02), vec3(1.0, 0.47, 0.12), smoothstep(0.02, 0.5, luz));
    c = mix(c, vec3(1.0, 0.82, 0.55), smoothstep(0.5, 2.4, luz));
    vec3 total = c * luz + mix(vec3(1.0, 0.5, 0.16), mix(vec3(1.0, 0.6, 0.26), vec3(1.0, 0.88, 0.7), smoothstep(3.6, 5.5, r)), pulso * smoothstep(13.0, 6.0, r)) * caida * 1.35 * sqrt(doppler);
    return vec4(total, clamp(smoothstep(0.0, 0.22, perfil * (0.25 + v)) + caida * 0.5, 0.0, 1.0));
  }

  float azar(float n) { return fract(sin(n * 91.345 + 4.7) * 47453.5453); }
  // Chispas sueltas que el agujero se traga: nacen lejos, tuercen el camino y aceleran; mientras
  // más cerca, más larga la estela.
  vec3 chispas(float ang, float b, float n, float semilla) {
    float lb = log(b / 5.2);
    float a = (ang / VUELTA + lb * 0.17 + semilla * 0.37) * n;
    float id = mod(floor(a), n) + semilla * 57.0;
    float az = azar(id);
    float fase = fract(az + uForma.w * (0.05 + 0.06 * azar(id + 0.5)));
    float cabeza = 1.5 * (1.0 - fase * fase);          // dónde va (en logaritmo: parejo se ve acelerado)
    float atras = lb - cabeza;
    float estela = exp(-max(atras, 0.0) * mix(26.0, 6.0, fase)) * smoothstep(-0.02, 0.0, atras);
    float deLado = (fract(a) - 0.5 + 0.3 * (azar(id + 0.25) - 0.5)) / n * VUELTA * b;
    float fino = exp(-pow(deLado / 0.055, 2.0));
    return mix(vec3(0.6, 0.8, 1.0), vec3(1.0, 0.72, 0.4), smoothstep(0.35, 0.85, fase)) * estela * fino * smoothstep(0.0, 0.35, fase) * (0.2 + 1.3 * fase * fase) * smoothstep(0.1, 0.42, lb); // sobre el anillo se verían como rayones
  }

  void main() {
    vec3 d = normalize(vDir);
    float frente = dot(d, uHoyo);
    vec2 ab = vec2(dot(d, uX), dot(d, uY)) / (max(frente, 0.05) * uForma.x);
    float b = length(ab);
    vec2 bh = ab / max(b, 1e-3);
    float cerca_ = smoothstep(0.3, 0.55, frente);

    // La gravedad dobla la luz de las estrellas: cerca del agujero se corren y se estiran en arco.
    vec3 e = d;
    if (frente > 0.3) e = normalize(d - (uX * ab.x + uY * ab.y) * (uForma.x * frente * cerca_ * min(46.0 / max(b * b, 1.0), 1.7)));
    vec2 uv = vec2(atan(e.x, -e.z) / VUELTA, asin(clamp(e.y, -1.0, 1.0)) / PI);
    vec4 cerca = textureLod(uRuido, uv * vec2(8.0, 4.0) + vec2(0.13, 0.4), 0.0);
    vec4 lejos = textureLod(uRuido, uv * vec2(22.0, 11.0) + vec2(0.37, 0.11), 0.0);
    float nube = textureLod(uRuido, uv * vec2(2.0, 1.0) + vec2(0.2, 0.55), 0.0).b;
    float otra = textureLod(uRuido, uv * vec2(3.0, 2.0) + vec2(0.6, 0.05), 0.0).b;
    float humo = textureLod(uRuido, uv * vec2(7.0, 5.0) + vec2(0.1, 0.3), 0.0).b;
    vec3 col = mix(vec3(0.005, 0.009, 0.024), vec3(0.01, 0.02, 0.05), 0.5 + 0.5 * d.y);
    col += vec3(0.015, 0.085, 0.12) * pow(nube, 2.4) * (0.45 + 0.9 * humo) + vec3(0.13, 0.035, 0.13) * pow(otra, 2.6) * nube * (0.5 + humo);
    float titila = 0.8 + 0.2 * sin(uForma.w * 1.7 + cerca.a * 40.0);
    vec3 estrellas = mix(vec3(1.0, 0.84, 0.66), vec3(0.72, 0.86, 1.0), cerca.a) * pow(cerca.g, 1.5) * 2.4 * titila;
    estrellas += mix(vec3(1.0, 0.88, 0.74), vec3(0.78, 0.9, 1.0), lejos.a) * pow(lejos.g, 1.6) * 0.9;

    // Dónde cruza el disco cada rayo: de frente, y con media vuelta más (por debajo de la sombra).
    // Va por fuera de las condiciones para poder medir cuánto cambia de un punto al siguiente.
    float psi = atan(uForma.z, -bh.y * uForma.y);
    float r1 = cruce(psi, b), r2 = cruce(psi + PI, b);
    float a1 = min(fwidth(r1), 4.0), a2 = min(fwidth(r2), 4.0);

    if (frente > 0.3) {
      // Cerca del agujero casi no se ven estrellas, y adentro de su sombra no se ve nada.
      estrellas *= smoothstep(5.3, 8.5, b);
      col *= 0.3 + 0.7 * smoothstep(5.2, 12.0, b);
      float afuera = smoothstep(5.05, 5.3, b);
      float late = 1.0 + 0.07 * sin(uForma.w * 0.9) + 0.04 * sin(uForma.w * 2.3);
      vec3 calido = vec3(1.0, 0.46, 0.14);
      #if FINO > 0
      if (b > 5.0 && b < 30.0) {
        float ang = atan(ab.y, ab.x);
        col += chispas(ang, b, 37.0, 0.0);
        #if FINO > 1
        col += chispas(ang, b, 29.0, 1.0);
        #endif
      }
      #endif
      col *= afuera;
      if (b < BMAX && b > 0.05) {
        // Anillo de fotones: la luz que le dio la vuelta entera al agujero.
        col += vec3(1.0, 0.8, 0.52) * 1.9 * exp(-pow((b - 5.27) / 0.12, 2.0)) * (1.0 - 0.35 * bh.x) * late;
        // El disco se ve dos veces: de frente (lo de atrás queda doblado por encima de la
        // sombra) y por debajo, con la luz que dio media vuelta más.
        // Donde el disco entero cabe en menos de un punto de la pantalla no se dibuja: saldría punteado.
        vec4 g2 = gas(r2, a2, psi + PI, bh) * (1.0 - smoothstep(1.2, 3.0, a2));
        vec4 g1 = gas(r1, a1, psi, bh) * (1.0 - smoothstep(2.4, 4.0, a1));
        col = col * (1.0 - g2.a) + g2.rgb * 0.9;
        col = col * (1.0 - g1.a) + g1.rgb;
      }
      // Resplandor, como el de un lente: pegado al anillo, ancho alrededor de todo y a lo largo del
      // disco. Va encima del gas, y un velo apenas entra en la sombra.
      float aro = exp(-abs(b - 6.6) / 1.5) * 0.3 + exp(-abs(b - 7.0) / 5.0) * 0.17 + 0.07 / (1.0 + pow(b / 15.0, 2.0));
      float raya = exp(-abs(ab.y) / 1.1 - pow(ab.x / 15.0, 2.0)) * 0.3 + exp(-abs(ab.y) / 0.5 - abs(ab.x) / 20.0) * 0.14;
      col += (calido * aro + vec3(1.0, 0.6, 0.28) * raya) * late * mix(0.07 * smoothstep(2.5, 5.2, b), 1.0, afuera) * cerca_;
    }
    gl_FragColor = vec4(col + estrellas, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;function ge(e,n){let i=e.nivel!==`minimo`,a=me(i?512:256),o=pe(i?512:256,i?256:128),s=1.465,c={uRuido:{value:a},uRayos:{value:o},uTabla:{value:new h(o.image.width,o.image.height)},uHoyo:{value:new r(0,0,-1)},uX:{value:new r(1,0,0)},uY:{value:new r(0,1,0)},uForma:{value:new t(.012,Math.sin(s),Math.cos(s),0)}},l=new T({defines:{FINO:{completo:2,ahorro:1}[e.nivel]??0},uniforms:c,vertexShader:`varying vec3 vDir;
      void main() {
        gl_Position = vec4(position.xy, 1.0, 1.0);
        vec4 p = inverse(projectionMatrix) * vec4(position.xy, 1.0, 1.0);
        vDir = transpose(mat3(viewMatrix)) * (p.xyz / p.w);
      }`,fragmentShader:he,depthWrite:!1});l.userData.lejos=!0,l.allowOverride=!1;let u=new x(2,2),d=new ne(u,l);d.frustumCulled=!1,d.renderOrder=10,d.matrixAutoUpdate=!1;let p=new r(0,10,40),m=new r,g=new r(0,1,0),_=-.14;return d.onBeforeRender=(e,t,r)=>{p.copy(r.position),r.getWorldDirection(m);let i=Math.atan2(-m.x,-m.z),a=2*Math.atan(1/r.projectionMatrix.elements[0]),o=Math.asin(m.set(0,1,.5).unproject(r).sub(p).normalize().y),s=f.clamp(a*.68,.33,.41)/36,l=.1+.5*Math.tanh((i-.1)/.5),u=f.clamp(o-9.5*s-.02,-.09,.17),d=p.z- -48;if(d>8){let e=9*s,[t,n]=[Math.atan2(p.x-40,d)+e,Math.atan2(p.x+40,d)-e];l=t<n?f.clamp(l,t,n):(t+n)/2,u=Math.min(u,Math.atan2(31-p.y,d/Math.cos(l))-7.5*s)}let h=c.uHoyo.value.set(-Math.sin(l)*Math.cos(u),Math.sin(u),-Math.cos(l)*Math.cos(u)),v=m.crossVectors(h,g).normalize(),y=c.uY.value.crossVectors(v,h);c.uX.value.copy(v).multiplyScalar(Math.cos(_)).addScaledVector(y,Math.sin(_)),y.multiplyScalar(Math.cos(_)).addScaledVector(v,-Math.sin(_)),c.uForma.value.x=s,c.uForma.value.w=n.value},{malla:d,uniforms:c,ojo:p,destruir(){[u,l,a,o].forEach(e=>e.dispose())}}}var _e={placa:{capa:0,mide:[26,26],relieve:2.6,brillo:.52},losa:{capa:1,mide:null,relieve:2.2,brillo:.66},rombos:{capa:2,mide:null,relieve:1.5,brillo:.56},cepillado:{capa:3,mide:[22,8],relieve:.8,brillo:.72,veta:!0},rejilla:{capa:4,mide:[6,6],relieve:2.2,brillo:.4},tecnica:{capa:5,mide:[22,22],relieve:2.6,brillo:.5},pintada:{capa:6,mide:[11,11],relieve:1.6,brillo:.26,pelada:!0},goma:{capa:7,mide:[11,11],relieve:.7,brillo:.12}},ve=Object.values(_e),ye=(e,t,n=0)=>k(e,_e[t],n);function be(e=512,t=4){let n=new s(new Uint8Array(e*e*4*ve.length).fill(128),e,e,ve.length);return n.wrapS=n.wrapT=se,n.minFilter=y,n.magFilter=v,n.generateMipmaps=!0,n.anisotropy=t,n.needsUpdate=!0,{textura:n,listo:xe(n.image.data,e).then(()=>n.needsUpdate=!0,e=>console.warn(`Los metales del hangar no cargaron; sigue con colores lisos.`,e))}}async function xe(e,t){let n=new Image;n.src=new URL(`/Kids-construcction-game-/assets/metales-PluQLLpU.jpg`,``+import.meta.url).href,await n.decode();let r=document.createElement(`canvas`);r.width=t*2,r.height=t;let i=r.getContext(`2d`,{willReadFrequently:!0}),a=n.naturalWidth/2,o=t-1;ve.forEach(({relieve:r,brillo:s,pelada:c},l)=>{i.drawImage(n,0,l*a,a*2,a,0,0,t*2,t);let u=i.getImageData(0,0,t*2,t).data,d=(e,n)=>u[((n&o)*t*2+(e&o))*4],f=r*t/512/2;for(let n=0,r=l*t*t*4;n<t;n++)for(let i=0;i<t;i++,r+=4){let a=u[(n*t*2+t+i)*4];e[r]=128+Math.max(-120,Math.min(120,(d(i-1,n)-d(i+1,n))*f)),e[r+1]=128+Math.max(-120,Math.min(120,(d(i,n-1)-d(i,n+1))*f)),e[r+2]=a,e[r+3]=Math.max(0,Math.min(255,c?s*255+Math.max(0,138-d(i,n))*6:s*255+(a-128)*.9))}}),r.width=r.height=0}var Se=40,z=100,Ce=-27,we=-198,Te=7306635,B=9280167,V=5003365,H=3554888,U=0xd3d9dd,W=0xc6a64c,G=8747883,K=0xb27b6d,q=6262423,Ee=3034210,De=0xd6eaff,J=0xffb04a,Y=8381695,Oe={[Te]:`cepillado`,[B]:`cepillado`,[V]:`cepillado`,[H]:`goma`};function ke(e=.3){let t=[],r=new d,i=new d,a=new d,s={mueble:0,poner(n,o,{x:c=0,y:l=0,z:d=0,rx:f=0,ry:p=0,rz:m=0,luz:h=e,color2:g=null,tela:_=Oe[o]??`pintada`}={}){let v=n.index?n.toNonIndexed():n;v.deleteAttribute(`uv`),v.computeBoundingBox(),ye(v,_,t.length+1),f&&v.rotateX(f),m&&v.rotateZ(m),p&&v.rotateY(p),v.computeBoundingBox();let{min:y,max:ee}=v.boundingBox,b=v.attributes.position,x=new Float32Array(b.count*3);r.set(o),i.set(g??o);for(let e=0;e<b.count;e++)a.lerpColors(r,i,g===null?0:(b.getY(e)-y.y)/Math.max(1e-6,ee.y-y.y)),x.set([a.r,a.g,a.b],e*3);return v.setAttribute(`color`,new u(x,3)),v.setAttribute(`luz`,new u(new Float32Array(b.count).fill(h),1)),v.setAttribute(`mueble`,new u(new Float32Array(b.count).fill(s.mueble),1)),v.translate(c,l,d),t.push(v),s},caja(e,t,r,i,a,o,c,{r:l=.3,fina:u=!1,...d}={}){let f=Math.min(l,e/2.1,t/2.1,r/2.1),p=l?new oe(e,t,r,u?2:1,f):new n(e,t,r);return s.poner(p,i,{x:a,y:o+t/2,z:c,...d})},tubo(e,t,n,r,i,a,{r2:c=e,lados:l=16,...u}={}){return s.poner(new o(c,e,t,l),n,{x:r,y:i+t/2,z:a,...u})},junto(e,{x:n=0,y:r=0,z:i=0,ry:a=0}={}){let o=t.length;e();for(let e of t.slice(o))e.rotateY(a).translate(n,r,i);return s},malla(e,n){let r=te(t.reverse());t.forEach(e=>e.dispose()),t.length=0;let i=new ne(r,e);return i.castShadow=n,i.receiveShadow=!0,i}};return s}var Ae=(e,t=40)=>new l(e,t).rotateX(-Math.PI/2),X=(e,t,n=96)=>new C(e,t,n).rotateX(-Math.PI/2),Z=(e,t)=>new x(e,t).rotateX(-Math.PI/2);function je(e,t,n,r=12){let i=[[-e,0]];for(let a=0;a<=r;a++){let o=Math.PI-a/r*(Math.PI/2);i.push([-e+n+Math.cos(o)*n,t-n+Math.sin(o)*n])}for(let a=0;a<=r;a++){let o=Math.PI/2-a/r*(Math.PI/2);i.push([e-n+Math.cos(o)*n,t-n+Math.sin(o)*n])}return i.push([e,0]),i.map(([e,t])=>new h(e,t))}var Me=(e,t)=>new b(new D([...je(40+e,31+e,11+e),...je(40+e+t,31+e+t,11+e+t).reverse()])),Ne=[-31,-7,17],Q={y:11,ancho:15,alto:11};function Pe(e,t){let n=-50.5;e.poner(Z(94,z-n),1844011,{z:(z+n)/2,luz:.2,tela:`goma`});let r=[6713983,6253432,7042948,5990260],[i,a]=[90/8,9.25],o=0;for(let t=-48;t<99;t+=a){for(let n=0;n<8;n++)e.poner(Z(i-.14,a-.14),r[(o*3+n*5+(n>>1))%4],{x:-45+(n+.5)*i,y:.01,z:t+a/2,tela:(o*5+n*3)%7<2||n===0||n===7?`rombos`:`losa`});o++}let s=.02,c=(t,n,r,i,a=W,o=.5)=>e.poner(Z(Math.abs(r-t)+o,Math.abs(i-n)+o),a,{x:(t+r)/2,y:s,z:(n+i)/2,luz:.32}),l=(t,n,r=Y,i=2.6)=>e.poner(Ae(.34,12),r,{x:t,y:.04,z:n,luz:i}),u=(n,r,i,a,o=N)=>{c(n,r,i,a,1909804,.62),e.poner(Z(Math.abs(i-n)+.2,Math.abs(a-r)+.2),o,{x:(n+i)/2,y:.035,z:(r+a)/2,luz:2.6}),t.linea([n,.07,r],[i,.07,a],n===i?[3.4,0,0]:[0,0,3.4],[0,1,0],o,.5)};for(let t=0;t<30;t++)e.poner(Z(3,2.2),t%2?H:W,{x:-43.5+t*3,y:s,z:-46.9,luz:.32,tela:`pintada`});u(-44,-45.1,44,-45.1),c(-45,-26.4,45,-26.4),c(-24,-26.4,-24,31),c(31,-26.4,31,31),c(-24,31,31,31),u(-25.4,-24,-25.4,32.4),u(32.4,-24,32.4,32.4),u(-25.4,32.4,32.4,32.4);for(let n of[-26,34])e.poner(X(7.2,7.7,48),W,{x:n,y:s,z:-37.5,luz:.32}),e.poner(Ae(6.9,48),5661295,{x:n,y:.015,z:-37.5,tela:`rombos`}),e.poner(X(8.3,8.55,64),P,{x:n,y:.03,z:-37.5,luz:2.6}),t.aro(n,.07,-37.5,8.42,2.6,P,.55,48);for(let[e,t,n,r]of[[33.6,.4,41.4,.4],[33.6,20.6,41.4,20.6],[33.6,.4,33.6,20.6]])c(e,t,n,r,9407094,.34);let d=new D([[0,2.4],[2.2,.9],[2.2,0],[0,1.5],[-2.2,0],[-2.2,.9]].map(([e,t])=>new h(e,t)));for(let t of[22.4,25.2,28])e.poner(new b(d).rotateX(-Math.PI/2),W,{y:s,z:t+2.4,luz:.32});for(let[t,n]of[[-14,47],[19,56],[-30,70]]){e.poner(Z(10.4,7.4),8029843,{x:t,y:s,z:n,tela:`cepillado`}),e.poner(Z(9.8,6.8),5069158,{x:t,y:.025,z:n,tela:`rejilla`});for(let[e,r]of[[-4,-2.5],[4,-2.5],[-4,2.5],[4,2.5]])l(t+e,n+r)}let{z:f,radio:p}=A;e.poner(X(p-.1,p+1.9),4015954,{y:s,z:f,tela:`cepillado`}),e.poner(Ae(p,96),G,{y:.03,z:f,luz:.42,tela:`goma`}),e.poner(X(p-1.5,p-.8),W,{y:.04,z:f,luz:.36}),e.poner(X(p-5.6,p-5.2),7300695,{y:.04,z:f,luz:.36,tela:`goma`}),e.poner(X(4.2,4.5,64),7300695,{y:.04,z:f,luz:.36,tela:`goma`});for(let t=0;t<8;t++){let n=t*Math.PI/4;e.poner(Z(t%2?.32:.5,t%2?1.6:2.6),t%2?7300695:W,{ry:-n+Math.PI/2,x:Math.cos(n)*(p-3.4),y:.04,z:f+Math.sin(n)*(p-3.4),luz:.36})}e.poner(X(p+.5,p+.9,128),N,{y:.035,z:f,luz:21.7}),t.aro(0,.07,f,p+.7,3,N,.55,128);for(let t=0;t<24;t++){let n=(t+.5)*Math.PI/12;e.poner(Ae(.2,8),B,{x:Math.cos(n)*(p+1.4),y:.035,z:f+Math.sin(n)*(p+1.4)})}}function Fe(e,t){for(let n of[-1,1]){let r=n<0?.42:.3,i=(t,i,a,o,s,c)=>e.poner(new x(i-t,o-a),s,{ry:-n*Math.PI/2,x:n*(45-(c?.d??0)),y:(a+o)/2,z:(t+i)/2,luz:r,tela:`placa`,...c}),[a,o]=[Q.y,Q.y+Q.alto];i(-48,z,0,a,6253690),i(-48,z,o,o+11,5661295,{tela:`tecnica`}),i(-48,z,o+11,44,5924724);let s=[-48,...Ne.flatMap(e=>[e-Q.ancho/2,e+Q.ancho/2]),z];for(let e=0;e<s.length;e+=2)i(s[e],s[e+1],a,o,6714239);i(-48,z,0,1.6,V,{d:.05,tela:`rejilla`}),i(-48,z,1.6,1.85,B,{d:.06,tela:`cepillado`});for(let[e,r]of[[M.bajo,N],[M.alto,P]])i(-48,z,e-.75,e+.75,2699578,{d:.05,tela:`cepillado`}),t.linea([n*44.88,e,-48],[n*44.88,e,z],[0,5.5,0],[-n,0,0],r,.6);let c=[Y,J,9306032,De];for(let t=0;t<44;t++){let r=Math.floor(t/4),i=-41+r*37%90,a=[4.6,27.2,29.4][r%3];e.poner(new l(.16,8),c[(t*7+r)%4],{ry:-n*Math.PI/2,x:n*44.92,y:a,z:i+t%4*.62,luz:t*5%3?1.8:11.8})}}let n=new D([new h(-45,0),...je(40,31,11),new h(45,0),new h(45,44),new h(-45,44)]);e.poner(new b(n),6253690,{z:-48,luz:.36,tela:`placa`}),e.poner(Me(0,.45),B,{z:-47.96,luz:.4});for(let[n,r,i,a]of[[.7,.5,N,3.2],[4.2,.34,P,2.8]]){e.poner(Me(n-.3,r+.6),2370355,{z:-47.95,luz:.3,tela:`cepillado`}),e.poner(Me(n,r),i,{z:-47.93,luz:a});let o=e=>je(40+e,31+e,11+e).map(e=>[e.x,e.y,-47.88]),s=n+r/2;t.cinta(o(s-3.6),o(s+3.6),-1,1,[0,0,1],i,.6)}for(let t=-42;t<=30;t+=12)e.poner(new x(6.4,1.5),4805727,{x:t+6,y:41,z:-47.95,tela:`rejilla`});let r=(t,n,r,i,a,o,s)=>e.poner(new x(t,n),r,{ry:Math.PI,x:i,y:a+n/2,z:Se-o,luz:.36,...s});r(90,44,6253690,0,0,0,{tela:`placa`});for(let e=0;e<6;e++)r(56,4.8,6122103,0,e*5,.05,{tela:e%2?`cepillado`:`tecnica`});r(.3,30,2962750,0,0,.08),r(58,1,V,0,30,.1);for(let e=0;e<14;e++)r(4,1.6,e%2?H:W,-26+e*4,0,.1,{tela:`pintada`});for(let e of[-34,34])r(6,12,6122103,e,0,.06,{tela:`cepillado`}),r(2.6,.5,N,e,13,.08,{luz:2.6}),t.linea([e-1.3,13.25,39.88],[e+1.3,13.25,39.88],[0,2.4,0],[0,0,-1],N,.5);r(90,.4,P,0,33.4,.07,{luz:2.6}),t.linea([-45,33.6,39.88],[45,33.6,39.88],[0,5,0],[0,0,-1],P,.5)}function Ie(e){let t=z- -48,r=(z+-48)/2;e.poner(new x(90,t).rotateX(Math.PI/2),4872294,{y:44,z:r,tela:`tecnica`});for(let t=-44;t<z;t+=12)e.poner(new n(90,2.6,1.3),6582911,{y:42.7,z:t,tela:`cepillado`});for(let i of[-30,-15,0,15,30])e.poner(new n(.9,1.6,t),5924981,{x:i,y:43.2,z:r,tela:`cepillado`}),i%30&&e.poner(new x(.3,t).rotateX(Math.PI/2),P,{x:i,y:42.38,z:r,luz:2.4});for(let t=-38;t<z;t+=12)for(let r=-37.5;r<45;r+=15)e.poner(new n(8.6,.5,2.5),5595759,{x:r,y:43.25,z:t,tela:`cepillado`}),e.poner(new x(7.8,1.7).rotateX(Math.PI/2),De,{x:r,y:42.98,z:t,luz:3.2})}var Le=[{id:`nada`},{id:`boca`,caja:[-45,-51,45,-46]},{id:`izquierda`,caja:[-46,-48,-43.5,60]},{id:`derecha`,caja:[43.5,-48,46,60]},{id:`repisa`,caja:[j.x-j.ancho/2-2.4,j.z-j.fondo/2,j.x+j.ancho/2,j.z+j.fondo/2]},{id:`barrera`,caja:[-45,-27.6,45,-26.4]},{id:`grua`,caja:[-45,-37,45,-31]},{id:`lanzadera`,caja:[-34,-45,-18,-30]},{id:`carguero`,caja:[27,-45,42,-30]},{id:`tanque`,caja:[-41,-11,-26,13]},{id:`cajas`,caja:[-42,16,-32,27]},{id:`carrito`,caja:[33,0,41,24]}],$=e=>Le.findIndex(t=>t.id===e);function Re(e){for(let t of[-1,1]){e.mueble=$(t<0?`izquierda`:`derecha`);let n=t<0?.42:.3,r=t*44.5;for(let t of Ne){let{y:i,ancho:a,alto:o}=Q;e.caja(1,.9,a+1.8,B,r,i-.9,t,{luz:n,r:0}),e.caja(1,.9,a+1.8,B,r,i+o,t,{luz:n,r:0});for(let s of[-1,0,1])e.caja(s?1:.6,o,s?.9:.5,B,r,i,t+s*(a+.9)/2,{luz:n,r:0})}for(let r=-43;r<Se;r+=24){e.caja(2.2,44,3.4,6253689,t*43.9,0,r,{luz:n,r:0,tela:`cepillado`});for(let i of[-1,1])e.caja(2.6,44,.5,5003107,t*43.8,0,r+i*1.9,{luz:n,r:0,tela:`cepillado`});e.caja(1.8,17,2.6,6253689,t*38,28.6,r,{luz:n,r:0,rz:t*.72,tela:`cepillado`}),e.caja(.3,8,.6,De,t*42.7,11.5,r,{luz:2.4,r:0});for(let i of[3,25])e.caja(.5,3,2.2,V,t*42.7,i,r,{luz:n,r:0,tela:`rejilla`})}for(let[n,r]of[[M.bajo,N],[M.alto,P]])e.caja(.34,.42,z- -48,r,t*44.45,n-.21,(z+-48)/2,{luz:3,r:0});for(let[r,i,a]of[[34.5,.55,8226964],[36.3,.38,0x9a8458],[32.9,.3,8226964]])e.poner(new o(i,i,Se- -48,10),a,{rx:Math.PI/2,x:t*42.1,y:r,z:(Se+-48)/2,luz:n,tela:`cepillado`})}e.mueble=$(`boca`);let t=je(40,31,11),n=[];for(let e=0;e+1<t.length;e++){let[r,i]=[t[e],t[e+1]];n.push(r.x,r.y,0,i.x,i.y,0,i.x,i.y,-3,r.x,r.y,0,i.x,i.y,-3,r.x,r.y,-3)}let r=new ie;r.setAttribute(`position`,new g(n,3)),r.computeVertexNormals(),e.poner(r,5661295,{z:-48,luz:.4,tela:`cepillado`}),e.caja(5,1.6,1.4,6253689,0,38.6,-47.3,{r:0,tela:`cepillado`}),e.poner(new E(.75,12,8),J,{y:38.1,z:-47,luz:12.6})}function ze(e,t,n){let{x:r,z:i,ancho:a,alto:o,fondo:s}=j,c=r-a/2;e.caja(a+.8,.9,s+.6,9080983,r,o-.9,i,{luz:.34,fina:!0,tela:`cepillado`}),e.caja(a,.8,s,Te,r,.3,i);for(let t=0;t<=3;t++)e.caja(.8,o-1,s,Te,c+.4+t*(a-.8)/3,.3,i);e.poner(new x(a,o-1),6713983,{x:r,y:o/2,z:i-s/2+.3,tela:`tecnica`}),e.caja(a-1,.16,.3,Y,r,o-1.06,i+s/2-.6,{luz:1.5,r:0}),e.caja(a+.6,.13,.1,N,r,o-.52,i+s/2+.28,{luz:2.3,r:0}),n.anden=!0,n.linea([c-.2,o-.45,i+s/2+.36],[c+a+.2,o-.45,i+s/2+.36],[0,.95,0],[0,0,1],N,.42),n.anden=!1;let l=(a-.8)/3,u=e=>c+.4+l*(e+.5),d=(t,n,r,i,a,o)=>{e.caja(t,n,r,i,a,1.1,o,{r:.22,fina:!0});for(let i of[-1,1])e.caja(.5,n+.12,r+.12,V,a+i*(t/2-.2),1.05,o,{r:.12}),e.caja(.55,.8,.24,B,a+i*t*.22,1.1+n*.66,o+r/2+.05,{r:.06});e.caja(t+.06,.2,r+.06,3752782,a,1.1+n*.72,o,{r:0,tela:`cepillado`}),e.caja(t*.3,.26,.3,B,a,1.1+n*.4,o+r/2+.1,{r:.08})};d(4.6,4.6,5.6,q,u(0)-1.9,i+.3),d(3.4,3.4,4.6,G,u(0)+2.5,i+.6),[[-2.9,K],[0,8819616],[2.9,W]].forEach(([t,n],r)=>{let[a,o]=[u(1)+t,i+.4+r%2*.8];e.tubo(1.3,5.2,n,a,1.1,o,{lados:28});for(let t of[1.1,2.7,4.4,6.1])e.tubo(1.37,.2,t===1.1||t===6.1?B:n,a,t,o,{lados:28});e.tubo(1.12,.06,5595501,a,6.28,o,{lados:28,tela:`cepillado`}),e.tubo(.26,.16,B,a+.6,6.3,o+.3,{lados:12})}),e.caja(l-2,6.4,s-1.6,8819616,u(2),1.1,i+.2,{r:.25,tela:`cepillado`});for(let t=0;t<3;t++)e.caja(l-2.8,1.7,.3,7635342,u(2),1.5+t*2,i+s/2-.65,{r:0,tela:`cepillado`}),e.caja(2.2,.32,.3,U,u(2),2.5+t*2,i+s/2-.45,{r:0});for(let t of[-1.1,1.1])e.caja(.36,o+.6,.36,W,c-1.1,0,i+t,{r:0});for(let t=1.2;t<o;t+=1.5)e.caja(.26,.26,2.2,W,c-1.1,t,i,{r:0});t.mueble([a/2+.4,o/2,s/2+.3],[r,o/2,i])}function Be(e,t){e.caja(89,.4,2.8,W,0,33.2,-34,{r:0}),e.caja(89,2.6,.7,0x9d8440,0,33.5,-34,{r:0}),e.caja(89,.4,2.8,W,0,36,-34,{r:0});for(let t=-40;t<=40;t+=8)e.caja(.4,2.4,2.5,W,t,33.6,-34,{r:0});for(let t=-43;t<=43;t+=3)e.caja(1.3,.34,.06,H,t,33.23,-32.59,{r:0,tela:`pintada`});for(let t of[-1,1])e.caja(2.2,3.6,5,V,t*43.4,32.6,-34,{r:0});if(e.caja(5,1.8,3.6,V,31,31.6,-34),e.poner(new E(.5,10,8),J,{x:31,y:31.2,z:-32.1,luz:12.2}),t){for(let t of[-1.5,1.5])e.tubo(.09,3.4,H,31+t,28.3,-34,{lados:6});e.caja(5,.5,1,V,31,27.9,-34,{r:0}),e.caja(6,3.2,3.2,K,31,24.7,-34,{r:.3});for(let t of[-2,0,2])e.caja(.3,2.9,3.3,0x9a695c,31+t,24.85,-34,{r:0})}}function Ve(e){for(let t=-40;t<=40;t+=8)e.tubo(.5,1.9,V,t,0,Ce,{r2:.4,lados:18}),e.tubo(.47,.16,B,t,1.9,Ce,{lados:18}),e.poner(new E(.42,18,8,0,Math.PI*2,0,Math.PI/2),J,{x:t,y:2.05,z:Ce,luz:1.9})}function He(e){let t=(t,n,r,i,a,o,s,c,l)=>e.poner(new E(t,20,14).scale(n,r,i),a,{x:o,y:s,z:c,...l});e.junto(()=>{t(2.9,1,.66,2.1,U,0,3.5,0),t(1.75,1,.78,1.5,Ee,0,4.55,2.6,{luz:.5}),e.poner(new m(2.78,.2,8,28).scale(1,.66,1),K,{y:3.5,z:-.9});for(let t of[-1,1])e.caja(5.4,.42,3.6,U,t*4.4,2.7,-1.6,{r:.2,rz:t*.13,ry:-t*.3}),e.caja(.9,.5,3.7,K,t*7,3.05,-2.3,{r:.2,rz:t*.13,ry:-t*.3}),e.poner(new o(.95,1.1,3.2,16),8029843,{rx:Math.PI/2,x:t*1.75,y:3.4,z:-5.2}),e.poner(new l(.8,16),Y,{ry:Math.PI,x:t*1.75,y:3.4,z:-6.82,luz:1.8}),e.tubo(.2,1.7,V,t*2,.2,-2.4,{lados:8}),e.caja(1.1,.24,2,V,t*2,0,-2.4,{r:.1});t(1,.2,1,1.8,K,0,5,-4.1),e.tubo(.2,1.9,V,0,.2,3.4,{lados:8}),e.caja(1.1,.24,1.6,V,0,0,3.4,{r:.1})},{x:-26,z:-37.5,ry:.55})}function Ue(e){e.junto(()=>{e.caja(6,4,8.4,q,0,1.6,-.6,{r:1.1}),e.poner(new E(2.5,20,14).scale(1,.8,1),Ee,{y:3.9,z:3.2,luz:.5}),e.caja(6.3,.7,8.6,W,0,3.1,-.6,{r:.3}),e.caja(4,2,3.6,G,0,5.6,-2.4,{r:.35});for(let t of[-1,1])e.poner(new re(1.15,5,6,14),8029843,{rx:Math.PI/2,x:t*4,y:2.7,z:-1}),e.poner(new l(.8,16),Y,{ry:Math.PI,x:t*4,y:2.7,z:-4.67,luz:1.8}),e.tubo(.2,1.5,V,t*2.2,.2,-2.8,{lados:8}),e.caja(1.1,.24,1.8,V,t*2.2,0,-2.8,{r:.1}),e.tubo(.2,1.5,V,t*2.2,.2,2,{lados:8}),e.caja(1.1,.24,1.8,V,t*2.2,0,2,{r:.1});e.tubo(.08,2.6,V,1.6,7.6,-3.4,{lados:6}),e.poner(new E(.3,8,6),J,{x:1.6,y:10.3,z:-3.4,luz:2})},{x:34,z:-37.5,ry:-.6})}function We(t,n,i){let[a,s]=[-37,-3];t.poner(new re(2.5,5.4,8,18),U,{rx:Math.PI/2,x:a,y:3.7,z:s});for(let e of[-2,2])t.poner(new o(2.58,2.58,.5,18),q,{rx:Math.PI/2,x:a,y:3.7,z:s+e}),t.caja(4.6,1.5,.8,V,a,0,s+e*1.3,{r:.2});t.caja(1.6,2.6,2.2,7635342,a+3,0,s+2.6,{r:.25}),t.poner(new l(.5,14),Y,{ry:Math.PI/2,x:a+3.82,y:1.9,z:s+2.6,luz:1.6}),n.mueble([3,3.2,5.2],[a,3.2,s]);let u=new c([[a+3.8,.9,s+2.6],[a+5,.3,s+3.4],[a+7.5,.28,s+1],[a+10,.28,s+3.6],[a+13,.28,s+6.4],[a+15.6,.28,s+5]].map(e=>new r(...e)));if(t.poner(new e(u,40,.26,6),0x9a8458),t.poner(new o(.2,.36,1.3,10),B,{rz:-Math.PI/2+.25,ry:.5,x:a+16.1,y:.42,z:s+4.7}),[[-1.2,9,q],[1.8,10.4,K],[-.6,12,8819616]].forEach(([e,n,r])=>{t.tubo(1.4,3.6,r,a+e,0,n);for(let r of[.9,2.5])t.tubo(1.48,.26,5595501,a+e,r,n);t.tubo(1.1,.1,5595501,a+e,3.56,n)}),n.mueble([3,1.8,2.9],[a+.2,1.8,10.5]),!i)return;let[d,f]=[-29.5,8.5];t.junto(()=>{t.tubo(1.1,2.1,U,0,.5,0,{r2:1.25}),t.tubo(1.27,.34,W,0,1.5,0),t.poner(new E(1.2,18,12,0,Math.PI*2,0,Math.PI/2),U,{y:2.8}),t.caja(1.7,.6,.3,Ee,0,3,.95,{r:.14});for(let e of[-1,1])t.poner(new l(.17,10),Y,{x:e*.42,y:3.3,z:1.12,luz:2.4}),t.poner(new o(.55,.55,.4,12),H,{rz:Math.PI/2,x:e*1.2,y:.55});t.tubo(.06,1.1,V,.5,3.8,-.2,{lados:6}),t.poner(new E(.2,8,6),J,{x:.5,y:5,z:-.2,luz:2.2})},{x:d,z:f,ry:1.05}),n.mueble([1.3,2,1.3],[d,2,f])}function Ge(e,t){let[n,r]=[-37.5,21.5],i=(t,i,a,o,s,c=0)=>{e.junto(()=>{e.caja(t,t,t,i,0,0,0,{r:.3});for(let n of[-1,1])e.caja(t+.08,.5,t+.08,5595501,0,t/2-.25+n*(t/2-.55),0,{r:.12})},{x:n+a,y:o,z:r+s,ry:c})};i(4.4,G,0,0,-2.3,.08),i(3.6,q,.3,0,2.2,-.12),i(3,K,-.1,4.4,-2.1,.3),t.mueble([2.4,3.7,2.4],[n,3.7,r-2.3]),t.mueble([2,1.8,2],[n+.3,1.8,r+2.2])}function Ke(e,t){let n=(t,n)=>e.poner(new o(.85,.85,.7,14),H,{rz:Math.PI/2,x:37+t,y:.85,z:n});e.caja(4.4,1.7,7,W,37,.75,5,{r:.5}),e.caja(4,2.1,1,0x9d8440,37,2.3,7.6,{r:.35}),e.caja(3.4,.5,2.4,H,37,2.4,5.6,{r:.2}),e.tubo(.1,1.6,V,37,2.4,3.3,{lados:6,rx:-.4}),e.poner(new m(.6,.12,6,14),H,{rx:-.4,x:37,y:4.1,z:3.5});for(let t of[-1,1]){e.poner(new l(.32,10),De,{ry:Math.PI,x:37+t*1.4,y:1.7,z:1.48,luz:2});for(let e of[2.8,7.2,13.2,17.6])n(t*2.2,e)}e.tubo(.09,2.4,V,38.7,4.3,7.6,{lados:6}),e.poner(new E(.34,10,8),J,{x:38.7,y:6.8,z:7.6,luz:12}),e.caja(.3,.3,3,V,37,1,10.2,{r:.1}),e.caja(4.6,.6,7.4,7635342,37,1.1,15.4,{r:.2}),e.caja(3.4,3.4,3.4,q,36.7,1.7,13.6,{r:.3,ry:.1}),e.caja(2.6,2.6,2.6,G,37.4,1.7,17.2,{r:.3,ry:-.2}),t.mueble([2.5,2,3.7],[37,2,5]),t.mueble([2.5,2.6,3.9],[37,2.6,15.4])}function qe(e,t){let n=e.attributes.position,r=new Float32Array(n.count*3),i=new d;for(let e=0;e<n.count;e+=3){i.set(t((n.getX(e)+n.getX(e+1)+n.getX(e+2))/3,(n.getY(e)+n.getY(e+1)+n.getY(e+2))/3,(n.getZ(e)+n.getZ(e+1)+n.getZ(e+2))/3));for(let t=0;t<3;t++)r.set([i.r,i.g,i.b],(e+t)*3)}return e.setAttribute(`color`,new u(r,3)),e}var Je=(...e)=>new Float32Array(e.flatMap(e=>[...e.attributes.position.array]));function Ye(e,i,s={}){let c=s.nivel!==`minimo`,f=new _,p={value:0},m={value:new t},g=ge(s,p),v=be(c?512:256,s.nivel===`completo`?8:4),y={tiempo:p,aparte:m,metales:v.textura,cielo:g.uniforms},te={fino:c,side:2},S=le(ue(y,te)),C={value:Le.map(()=>1)},re=le(ue(y,{...te,seVe:C,cuantos:Le.length})),ie=le(ue(y,{fino:c})),ae=ue(y,te),se=[],w=e=>(se.push(e.geometry),e.matrixAutoUpdate=!1,e.updateMatrix(),f.add(e),e),ce=e.background;e.background=new d(395796),f.add(g.malla);let T=de(),O=ke();Pe(O,T),Fe(O,T),O.mueble=90,Ie(O),w(O.malla(ie,!1)).renderOrder=5;let k=ke();Re(k),k.mueble=$(`repisa`),ze(k,i,T),k.mueble=$(`grua`),Be(k,c),k.mueble=$(`barrera`),Ve(k),k.mueble=$(`lanzadera`),He(k),k.mueble=$(`carguero`),Ue(k),k.mueble=$(`tanque`),We(k,i,c),k.mueble=$(`cajas`),Ge(k,i),k.mueble=$(`carrito`),Ke(k,i),k.mueble=91,k.junto(()=>{k.poner(new E(1,12,8).scale(2.6,.8,1),U,{luz:.5}),k.poner(new E(.6,10,6).scale(1.4,.8,1),Ee,{x:1.2,y:.45,luz:.5}),k.caja(1.6,.16,4.4,K,-.8,-.1,0,{r:0,luz:.5}),k.poner(new E(.42,8,6),Y,{x:-2.6,luz:3})},{z:we}),w(k.malla(S,!0)).renderOrder=4;let A=w(T.malla()),M=c?w(fe(y)):null,N=i.limites,P=(Ce+N.fondo/2)/2;P>0&&i.mueble([N.ancho/2,N.alto/2,P],[0,N.alto/2,Ce-P]),N.alto>44&&i.mueble([N.ancho/2,(N.alto-44)/2+1,N.fondo/2],[0,(N.alto+44)/2-1,0]);let F=[],I=(e,t,n,r,{sombra:a=!0,...o})=>{t.setAttribute(`luz`,new u(new Float32Array(t.attributes.position.count).fill(.38),1)),t.attributes.tela||(t.computeBoundingBox(),ye(t,`goma`)),t.attributes.mueble||t.setAttribute(`mueble`,new u(new Float32Array(t.attributes.position.count),1));let s=new ne(t,S);s.castShadow=a,s.receiveShadow=!0,s.position.set(...r),se.push(t),f.add(s),F.push({malla:s,cuerpo:i.cuerpo([{forma:n}],{pos:r,...o}),partes:[],datos:{juguete:!0,tipo:e}})},L=e=>{let t=ke();return e(t),t.malla(S,!0).geometry},R=(e,t,n=10)=>new l(e,n).rotateX(-Math.PI/2).translate(0,t,0),pe=(e,t,n)=>I(`pelota`,e,{tipo:`bola`,radio:t},n,{rebote:.72,friccion:.6,densidad:.12});((e,t)=>{let n=[K,0xd8c9a6,G,0xe2d6bb,0xc08f6c,0xd8c9a6,G,K];pe(qe(new E(e,24,16).toNonIndexed(),(t,r)=>n[Math.min(7,Math.floor(Math.acos(r/e)/Math.PI*8))]),e,t)})(2.6,[-14,2.7,-6]),c&&((e,t)=>{let n=[[.5,.6,.62,.3],[-.7,.2,.68,.22],[.1,-.8,.59,.26],[-.3,.5,-.81,.3],[.8,-.3,-.52,.24],[-.6,-.6,-.53,.2],[.15,.1,1,.14]],i=L(t=>{t.poner(new E(e,24,16),0xc9d0d5);for(let[i,a,o,s]of n)t.poner(new E(e*1.006,14,3,0,Math.PI*2,0,s).rotateX(Math.PI/2).lookAt(new r(i,a,o)),0x98a3ad)});pe(i,e,t)})(1.5,[17.5,1.6,15]);let me=(e,t,n)=>n>.55&&Math.abs(t-.15)<.85&&Math.abs(e)<1.25?Ee:U,he=L(e=>{e.poner(new E(1.9,24,16),U,{y:.45}),e.tubo(1.5,.7,K,0,-1.75,0,{r2:1.62});for(let t of[-1,1])e.poner(new o(.5,.5,.3,12),K,{rz:Math.PI/2,x:t*1.92,y:.4})});if(qe(he,(e,t,n)=>t<-1.04||Math.abs(e)>1.84?K:me(e,t-.45,n)),I(`casco`,he,{tipo:`puntos`,puntos:Je(new E(1.9,8,6).translate(0,.45,0),R(1.5,-1.75))},[-17.5,1.9,13],{densidad:.2,rebote:.3}),((e,t,n)=>{let r=e=>[[-e,-e],[e,-e],[e,e],[-e,e]].map(([e,t])=>new h(e,t)),i=new D(r(e*.43));i.holes.push(new ee(r(e*.36)));let a=L(n=>{n.poner(new oe(e,e,e,2,.32),0xc3c9cd);for(let[r,a]of[[0,0],[0,Math.PI/2],[0,Math.PI],[0,-Math.PI/2],[-Math.PI/2,0],[Math.PI/2,0]])n.poner(new b(i).translate(0,0,1.72),t,{rx:r,ry:a}),n.poner(new x(e*.5,e*.12).translate(0,0,1.72),t,{rx:r,ry:a})});I(`caja`,a,{tipo:`caja`,medio:[e/2,e/2,e/2],centro:[0,0,0]},n,{densidad:.35,rebote:.2})})(3.4,5209996,[15,1.75,-7]),I(`cono`,L(e=>{e.caja(2.4,.3,2.4,0xc27a4b,0,-1.4,0,{r:.12}),e.tubo(.95,2.55,0xc27a4b,0,-1.15,0,{r2:.27,lados:20}),e.tubo(.75,.5,U,0,-.45,0,{r2:.6,lados:20})}),{tipo:`puntos`,puntos:Je(new n(2.4,.3,2.4).translate(0,-1.25,0),R(.27,1.4,8))},[-19,1.5,19],{densidad:.25,rebote:.25}),I(`barril`,L(e=>{e.tubo(1.3,3.3,5212806,0,-1.65,0,{lados:20});for(let t of[-1,.75])e.tubo(1.38,.26,W,0,t,0,{lados:20});e.tubo(1,.08,4025192,0,1.62,0,{lados:20})}),{tipo:`puntos`,puntos:Je(R(1.34,-1.65,14),R(1.34,1.65,14))},[19.5,1.7,7],{densidad:.3,rebote:.2}),c){let e=new D([[-1.9,-.38],[1.9,-.38],[1.9,.38],[-1.9,.38]].map(([e,t])=>new h(e,t))),t=new D().absarc(2.45,0,.95,0,Math.PI*2,!1);t.holes.push(new ee().absarc(2.45,0,.46,0,Math.PI*2,!0));let n=new D().absarc(-2.45,0,1.02,Math.PI+.52,Math.PI-.52,!1);n.lineTo(-2.2,.5).lineTo(-2.2,-.5);let r=(e,t)=>new a(e,{depth:t,bevelEnabled:!0,bevelThickness:.12,bevelSize:.12,bevelSegments:2,curveSegments:10}).translate(0,0,-t/2).rotateX(-Math.PI/2);I(`llave`,L(i=>[e,t,n].forEach(e=>i.poner(r(e,.4),0xc9a24a))),{tipo:`caja`,medio:[3.4,.32,1],centro:[0,0,0]},[-21,.5,5.5],{densidad:.5,rebote:.15,sombra:!1});let i=Array.from({length:10},(e,t)=>{let n=t%2?.95:2;return new h(Math.sin(t*Math.PI/5)*n,Math.cos(t*Math.PI/5)*n)});I(`estrella`,L(e=>e.poner(r(new D(i),.7),0xdcc06a)),{tipo:`puntos`,puntos:new Float32Array(i.flatMap(e=>[e.x,.47,-e.y,e.x,-.47,-e.y]))},[12.5,.6,20.5],{densidad:.3,rebote:.35,sombra:!1})}e.add(f);let _e=f.children.filter(e=>e.material===S),ve={x:j.x,ancho:j.ancho,y:j.alto,z:j.z+.4,frente:j.z+j.fondo/2,ver:1},xe=Le.map(()=>!1);return{juguetes:F,materialLejano:ae,materiales:[re],despejar(e,t){Le.forEach(({caja:n},r)=>{xe[r]=!!e&&!!n&&e(n);let i=C.value[r];C.value[r]=i+Math.max(-t*4,Math.min(t*4,+!xe[r]-i))}),ve.ver=A.material.uniforms.uAnden.value=C.value[$(`repisa`)];let n=C.value.some(e=>e<1)?re:S;if(_e[0].material!==n)for(let e of _e)e.material=n},listo:v.listo,repisa:ve,actualizar(e){p.value+=e;let t=p.value%70/34;m.value.set(-140+t*280,t<1?34-t*9:-900,0,+(g.ojo.y>41))},destruir(){e.remove(f),e.background=ce,se.forEach(e=>e.dispose()),g.destruir(),[S,re,ie,ae,v.textura,A.material,M?.material].forEach(e=>e?.dispose())}}}export{Ye as crearHangar};