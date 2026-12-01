// =====================================================================
//  MOTOR DE ARMADO (Phaser)
//  El tablero del juego guiado se dibuja con Phaser en un lienzo transparente que cubre la pantalla
//  (sin tocar: los toques pasan a la bandeja y botones HTML de abajo).
//  12-juego.js decide QUÉ pasa (puntos, sobres, errores, guardado) y le dice al motor qué mostrar:
//    Motor.sync(vista)          dibuja el tablero: fichas puestas, siluetas, la que sigue, cámara
//    Motor.fly(ficha,F,de,fin)   la ficha vuela de la bandeja a su lugar
//    Motor.pop / look / guide / shake / sparks / shine / go   efectos
//    Motor.stepRect(i) / boardRect()   dónde está una ficha o el tablero en la pantalla
// =====================================================================

// ---------- curvas de animación (las mismas cubic-bezier que usaba el CSS) ----------
function bezier(x1,y1,x2,y2){
  const cx=3*x1,bx=3*(x2-x1)-cx,ax=1-cx-bx,cy=3*y1,by=3*(y2-y1)-cy,ay=1-cy-by;
  const sx=t=>((ax*t+bx)*t+cx)*t,sy=t=>((ay*t+by)*t+cy)*t,dx=t=>(3*ax*t+2*bx)*t+cx;
  return x=>{if(x<=0)return 0;if(x>=1)return 1;let t=x;
    for(let i=0;i<8;i++){const e=sx(t)-x;if(Math.abs(e)<1e-5)return sy(t);const d=dx(t);if(Math.abs(d)<1e-6)break;t-=e/d}
    let lo=0,hi=1;t=x;for(let i=0;i<30;i++){const v=sx(t);if(Math.abs(v-x)<1e-5)break;if(v<x)lo=t;else hi=t;t=(lo+hi)/2}
    return sy(t)}}
const EASE={cam:bezier(.4,0,.2,1),fly:bezier(.35,.1,.3,1),inOut:bezier(.42,0,.58,1),out:bezier(0,0,.58,1),
  drive:bezier(.55,0,.85,.35),launch:bezier(.6,0,.9,.4),spark:bezier(.2,.7,.4,1),lin:t=>t};

// ---------- dibujo de cada ficha en un lienzo 2D (equivale a pieceEl de 08-dibujo-fichas.js) ----------
const PieceArt=(()=>{
  let cv=c=>c;                                     // filtro de color: normal o gris (siluetas)
  const gray=h=>{if(typeof h!=='string'||h[0]!=='#')return h;
    const r=parseInt(h.substr(1,2),16),g=parseInt(h.substr(3,2),16),b=parseInt(h.substr(5,2),16);
    const y=Math.round(.2126*r+.7152*g+.0722*b).toString(16).padStart(2,'0');return '#'+y+y+y+h.substr(7)};
  function rr(ctx,x,y,w,h,r){r=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);
    ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath()}
  // linear-gradient(<deg>, ...) de CSS sobre la caja x,y,W,H
  function lin(ctx,deg,x,y,W,H,stops){const a=deg*Math.PI/180,dx=Math.sin(a),dy=-Math.cos(a),L=Math.abs(W*dx)+Math.abs(H*dy),cx=x+W/2,cy=y+H/2;
    const g=ctx.createLinearGradient(cx-dx*L/2,cy-dy*L/2,cx+dx*L/2,cy+dy*L/2);stops.forEach(([o,c])=>g.addColorStop(o,cv(c)));return g}
  const far=(W,H,fx,fy)=>Math.max(...[[0,0],[W,0],[0,H],[W,H]].map(([a,b])=>Math.hypot(a-fx*W,b-fy*H)));
  function shade(ctx,W,H,u,dk,top='rgba(255,255,255,.35)'){const b=Math.max(1,u*.08),t=Math.max(1,u*.05),s=Math.max(1,u*.025);
    ctx.fillStyle=dk;ctx.fillRect(0,H-b,W,b);ctx.fillStyle=top;ctx.fillRect(0,0,W,t);ctx.fillStyle='rgba(0,0,0,.18)';ctx.fillRect(0,0,s,H);ctx.fillRect(W-s,0,s,H)}
  function stud(ctx,i,u,col,dk){const w=u*STUD_W,h=u*STUD_H,x=i*u+u*(1-STUD_W)/2,y=-h+.5,r=Math.min(u*.05,h);
    const g=ctx.createLinearGradient(x,0,x+w,0);[[0,dk],[.3,col],[.45,'#ffffff55'],[.6,col],[1,dk]].forEach(([o,c])=>g.addColorStop(o,cv(c)));
    ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(x,y+h);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h);ctx.closePath();ctx.fill()}
  // part: 'all' | 'base' (rueda sin el disco) | 'disc' (solo el disco de la rueda, para que gire)
  function draw(ctx,s,u,part='all'){
    const T=CAT[s.k],col=cv(COL[s.c][0]),dk=cv(COL[s.c][1]),W=s.w*u,H=s.h*u*PL,small=u<7;
    const studs=(n,from=0,c1=col,d1=dk)=>{if(!small)for(let i=from;i<from+n;i++)stud(ctx,i,u,c1,d1)};
    const box=(fill,r=u*.03)=>{ctx.save();rr(ctx,0,0,W,H,r);ctx.fillStyle=fill;ctx.fill();ctx.clip();shade(ctx,W,H,u,dk);ctx.restore()};
    const poly=(pts,fill)=>{ctx.beginPath();pts.forEach(([a,b],i)=>i?ctx.lineTo(a*W,b*H):ctx.moveTo(a*W,b*H));ctx.closePath();ctx.fillStyle=fill;ctx.fill()};
    const circ=(x,y,r,fill)=>{ctx.beginPath();ctx.arc(x,y,Math.max(0,r),0,Math.PI*2);ctx.fillStyle=cv(fill);ctx.fill()};
    switch(T.kind){
      case 'brick':box(col);studs(s.w);break;
      case 'tile':ctx.save();rr(ctx,0,0,W,H,u*.03);ctx.fillStyle=col;ctx.fill();ctx.clip();
        ctx.fillStyle=lin(ctx,180,0,0,W,H,[[0,'rgba(255,255,255,.4)'],[.35,'rgba(255,255,255,0)']]);ctx.fillRect(0,0,W,H);shade(ctx,W,H,u,dk);ctx.restore();break;
      case 'slopeI':poly([[0,1],[0,.67],[.5,0],[1,0],[1,1]],lin(ctx,135,0,0,W,H,[[0,col],[.4,col],[1,dk]]));if(!small)stud(ctx,1,u,col,dk);break;
      case 'slopeD':poly([[0,0],[.5,0],[1,.67],[1,1],[0,1]],lin(ctx,225,0,0,W,H,[[0,col],[.4,col],[1,dk]]));if(!small)stud(ctx,0,u,col,dk);break;
      case 'ridge':poly([[0,1],[0,.67],[.45,0],[.55,0],[1,.67],[1,1]],lin(ctx,180,0,0,W,H,[[0,col],[.5,col],[1,dk]]));break;
      case 'cheeseI':poly([[0,1],[0,.75],[1,0],[1,1]],lin(ctx,135,0,0,W,H,[[0,col],[.5,col],[1,dk]]));break;
      case 'cheeseD':poly([[0,0],[1,.75],[1,1],[0,1]],lin(ctx,225,0,0,W,H,[[0,col],[.5,col],[1,dk]]));break;
      case 'round':{const x0=W*.06,w=W*.88;rr(ctx,x0,0,w,H,u*.12);ctx.fillStyle=lin(ctx,90,x0,0,w,H,[[0,dk],[.3,col],[.48,'#ffffff70'],[.65,col],[1,dk]]);ctx.fill();
        if(!small)stud(ctx,0,u,col,dk)}break;
      case 'eye':{box(col);if(!small)stud(ctx,0,u,col,dk);
        const ew=W*.72,eh=W*.72,ex=W*.14,ey=(H-eh)/2,lw=Math.max(1,u*.05);
        ctx.beginPath();ctx.ellipse(ex+ew/2,ey+eh/2,ew/2+lw,eh/2+lw,0,0,Math.PI*2);ctx.fillStyle='rgba(0,0,0,.55)';ctx.fill();
        ctx.beginPath();ctx.ellipse(ex+ew/2,ey+eh/2,ew/2,eh/2,0,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill();
        const pw=ew*.46,ph=eh*.46,px=ex+ew*.3,py=ey+eh*.26;
        ctx.beginPath();ctx.ellipse(px+pw/2,py+ph/2,pw/2,ph/2,0,0,Math.PI*2);ctx.fillStyle='#222';ctx.fill();
        ctx.beginPath();ctx.ellipse(px+pw*.33,py+ph*.31,pw*.15,ph*.15,0,0,Math.PI*2);ctx.fillStyle='#fff';ctx.fill()}break;
      case 'arch':{ctx.save();rr(ctx,0,0,W,H,0);ctx.fillStyle=col;ctx.fill();ctx.clip();shade(ctx,W,H,u,dk);
        ctx.globalCompositeOperation='destination-out';ctx.beginPath();ctx.ellipse(W/2,H,W*.25,H*.67,0,0,Math.PI*2);ctx.fill();ctx.restore();studs(4)}break;
      case 'invI':poly([[0,0],[1,0],[1,1],[.5,1],[0,.33]],lin(ctx,45,0,0,W,H,[[0,dk],[.55,col],[1,col]]));studs(2);break;
      case 'invD':poly([[0,0],[1,0],[1,.33],[.5,1],[0,1]],lin(ctx,-45,0,0,W,H,[[0,dk],[.55,col],[1,col]]));studs(2);break;
      case 'curveI':ctx.beginPath();ctx.moveTo(0,H);ctx.ellipse(W,H,W,H,0,Math.PI,Math.PI*1.5);ctx.lineTo(W,H);ctx.closePath();
        ctx.fillStyle=lin(ctx,160,0,0,W,H,[[0,'#ffffff55'],[.4,col],[1,dk]]);ctx.fill();break;
      case 'curveD':ctx.beginPath();ctx.moveTo(0,H);ctx.lineTo(0,0);ctx.ellipse(0,H,W,H,0,Math.PI*1.5,Math.PI*2);ctx.closePath();
        ctx.fillStyle=lin(ctx,200,0,0,W,H,[[0,'#ffffff55'],[.4,col],[1,dk]]);ctx.fill();break;
      case 'dome':{const b=Math.min(W,H)*.04;ctx.beginPath();ctx.moveTo(0,H*.9);ctx.ellipse(W/2,H*.9,W/2,H*.9,0,Math.PI,Math.PI*2);
        ctx.lineTo(W,H-b);ctx.quadraticCurveTo(W,H,W-b,H);ctx.lineTo(b,H);ctx.quadraticCurveTo(0,H,0,H-b);ctx.closePath();
        const g=ctx.createRadialGradient(W*.35,H*.3,0,W*.35,H*.3,far(W,H,.35,.3));[[0,'#ffffff88'],[.35,col],[1,dk]].forEach(([o,c])=>g.addColorStop(o,cv(c)));
        ctx.fillStyle=g;ctx.fill()}break;
      case 'cone':poly([[.3,0],[.7,0],[1,1],[0,1]],lin(ctx,90,0,0,W,H,[[0,dk],[.35,col],[.5,'#ffffff70'],[.65,col],[1,dk]]));break;
      case 'window':{box(col);studs(s.w);const ix=W*.14,iy=H*.1,iw=W*.72,ih=H*.8;
        ctx.fillStyle=lin(ctx,135,ix,iy,iw,ih,[[0,'#e8f6ff'],[.6,'#8cc8f0'],[1,'#bfe4ff']]);ctx.fillRect(ix,iy,iw,ih);
        ctx.fillStyle=col;ctx.fillRect(ix+iw*.47,iy,iw*.06,ih);ctx.fillRect(ix,iy+ih*.47,iw,ih*.06)}break;
      case 'door':{box(col);studs(s.w);const ix=W*.12,iy=H*.05,iw=W*.76,ih=H*.95,r=Math.min(u*.25,iw/2);
        ctx.beginPath();ctx.moveTo(ix,iy+ih);ctx.lineTo(ix,iy+r);ctx.quadraticCurveTo(ix,iy,ix+r,iy);ctx.lineTo(ix+iw-r,iy);ctx.quadraticCurveTo(ix+iw,iy,ix+iw,iy+r);ctx.lineTo(ix+iw,iy+ih);ctx.closePath();
        ctx.fillStyle=lin(ctx,90,ix,iy,iw,ih,[[0,dk],[.2,col],[.8,col],[1,dk]]);ctx.fill();
        const lh=Math.max(1,u*.05);ctx.fillStyle=dk;ctx.fillRect(ix+iw*.15,iy+(ih-lh)*.12,iw*.7,lh);ctx.fillRect(ix+iw*.15,iy+(ih-lh)*.42,iw*.7,lh);
        circ(ix+iw*.8,iy+ih*.55,u*.19,'#ffd84d')}break;
      case 'fence':ctx.fillStyle=col;ctx.fillRect(0,0,W,H*.3);ctx.fillRect(0,H*.574,W,H*.18);
        for(let i=0;i<s.w;i++)ctx.fillRect(i*u+u*.32,0,u*.36,H);studs(s.w);break;
      case 'face':box(col);studs(s.w);ctx.save();ctx.scale(W/40,H/24);ctx.fillStyle='#1b1b1b';
        ctx.beginPath();ctx.arc(13,9,2.6,0,Math.PI*2);ctx.arc(27,9,2.6,0,Math.PI*2);ctx.fill();
        ctx.beginPath();ctx.moveTo(11,14);ctx.quadraticCurveTo(20,22,29,14);ctx.strokeStyle='#1b1b1b';ctx.lineWidth=2.4;ctx.lineCap='round';ctx.stroke();ctx.restore();break;
      case 'flower':{const gr=cv('#2d9a3a');ctx.fillStyle=gr;ctx.fillRect(W*.42,0,W*.16,H);
        const lw=W*.45,lh=H*.18,lx=W*.5,ly=H-H*.15-lh;ctx.beginPath();ctx.moveTo(lx,ly);ctx.ellipse(lx,ly+lh,lw,lh,0,Math.PI*1.5,Math.PI*2);
        ctx.ellipse(lx+lw,ly,lw,lh,0,Math.PI*.5,Math.PI);ctx.closePath();ctx.fill();
        const r=W*.95,hx=(W-r)/2,cx=hx+r/2,cy=r/2;ctx.save();ctx.beginPath();ctx.arc(cx,cy,r/2,0,Math.PI*2);ctx.clip();
        [[.5,.12],[.88,.4],[.74,.85],[.26,.85],[.12,.4]].forEach(([a,b])=>circ(hx+a*r,b*r,r*.27,col));circ(cx,cy,r*.156,'#ffd84d');ctx.restore()}break;
      case 'bush':ctx.fillStyle=dk;ctx.fillRect(0,H*.6,W,H*.4);
        [[.5,.34,.34],[.75,.62,.3],[.25,.62,.3]].forEach(([a,b,p])=>circ(a*W,b*H,p*far(W,H,a,b),col));circ(.4*W,.3*H,.1*far(W,H,.4,.3),'#ffffff40');break;
      case 'flag':{ctx.fillStyle=cv('#9a9ea2');ctx.fillRect(W*.12,0,W*.14,H);const fx=W*.26,fy=H*.04,fw=W*1.6,fh=H*.42;
        ctx.beginPath();ctx.moveTo(fx,fy);ctx.lineTo(fx+fw,fy+fh/2);ctx.lineTo(fx,fy+fh);ctx.closePath();ctx.fillStyle=lin(ctx,180,fx,fy,fw,fh,[[0,col],[1,dk]]);ctx.fill()}break;
      case 'wheel':{const hc=cv('#6f7478'),hd=cv('#4b4f53'),hh=H*.42,D=Math.min(W*.94,H*.9);
        if(part!=='disc'){ctx.save();rr(ctx,W*.04,0,W*.92,hh,u*.03);ctx.fillStyle=hc;ctx.fill();ctx.clip();
          ctx.fillStyle=hd;const b=Math.max(1,u*.08);ctx.fillRect(0,hh-b,W,b);ctx.fillStyle='rgba(255,255,255,.3)';ctx.fillRect(0,0,W,Math.max(1,u*.05));ctx.restore();
          const ax=W/2-u*.18;ctx.fillStyle=lin(ctx,90,ax,0,u*.36,1,[[0,hd],[.5,'#9a9ea2'],[1,hd]]);ctx.fillRect(ax,hh*.5,u*.36,(H-D)/2+D/2-hh*.5);
          studs(s.w,0,hc,hd)}
        if(part!=='base'){const cx=W/2,cy=H-D/2,R=D/2*Math.SQRT2,g=ctx.createRadialGradient(cx,cy,0,cx,cy,R);
          [[0,'#5c6064'],[.09,'#5c6064'],[.1,'#d8dadc'],[.2,'#d8dadc'],[.21,'#9a9ea2'],[.31,'#9a9ea2'],[.32,'#d8dadc'],[.41,'#d8dadc'],[.43,'#1c1d1f'],[1,'#1c1d1f']].forEach(([o,c])=>g.addColorStop(o,cv(c)));
          circ(cx,cy,D/2,'#000');ctx.beginPath();ctx.arc(cx,cy,Math.max(0,D/2-Math.max(1,u*.05)),0,Math.PI*2);ctx.fillStyle=g;ctx.fill()}}break;
    }
  }
  // tamaño del lienzo de una ficha: caja + botones arriba + margen para el brillo (y la bandera, que sobresale)
  function geom(s,u){const W=s.w*u,H=s.h*u*PL,sh=u*STUD_H,pad=Math.ceil(u*.3)+3,extra=CAT[s.k].kind==='flag'?Math.ceil(W*.9):0;
    return {W,H,sh,pad,cw:Math.ceil(W+2*pad+extra),ch:Math.ceil(H+sh+2*pad)}}
  // v: 'n' normal · 'd' disco de rueda · 'g' silueta gris · 'gn' silueta con brillo (con ayuda) · 'gs' silueta con borde (sin ayuda) · 'f' volando (con sombra)
  function canvasFor(s,u,v){
    const G=geom(s,u),cnv=document.createElement('canvas');cnv.width=G.cw;cnv.height=G.ch;const ctx=cnv.getContext('2d');
    const paint=(c,part)=>{c.save();c.translate(G.pad,G.pad+G.sh);draw(c,s,u,part);c.restore()};
    const wheel=CAT[s.k].kind==='wheel';
    if(v==='n'){cv=x=>x;paint(ctx,wheel?'base':'all')}
    else if(v==='d'){cv=x=>x;paint(ctx,'disc')}
    else if(v==='g'){cv=gray;paint(ctx,'all')}
    else if(v==='gn'||v==='gs'){cv=gray;const t=document.createElement('canvas');t.width=G.cw;t.height=G.ch;paint(t.getContext('2d'),'all');
      const k=Math.max(1,u/40),inner=v==='gn'?2*k:1.5*k,outer=v==='gn'?8*k:10*k;
      ctx.shadowColor='#ff6a00';ctx.shadowBlur=inner;ctx.drawImage(t,0,0);ctx.drawImage(t,0,0);if(v==='gs')ctx.drawImage(t,0,0);
      ctx.shadowColor=v==='gn'?'#ffcf33':'#ffb000';ctx.shadowBlur=outer;ctx.drawImage(t,0,0)}
    else if(v==='f'){cv=x=>x;const t=document.createElement('canvas');t.width=G.cw;t.height=G.ch;paint(t.getContext('2d'),'all');
      ctx.shadowColor='rgba(0,0,0,.25)';ctx.shadowBlur=Math.max(2,u*.12);ctx.shadowOffsetY=Math.max(2,u*.16);ctx.drawImage(t,0,0)}
    cv=x=>x;return {cnv,G};
  }
  return {canvasFor,geom,gray};
})();

// ---------- el motor ----------
const Motor=(()=>{
  let game=null,scene=null,ready=false,last=null,speed=1,dpr=1;
  let root,plateG,shakeC,animC,maskG,overlay,rootTw=null;
  let pieces=[],built='',texKeys=new Set(),goTweens=[];
  const has=()=>ready&&scene;

  function boot(){
    if(game||typeof Phaser==='undefined')return;
    dpr=Math.min(window.devicePixelRatio||1,3);
    // lienzo 2D (no WebGL): con pocas fichas casi quietas es más liviano, no se queda sin memoria de video en iPad viejos
    // y no traba los relojes del juego (con WebGL a 3x el candado de 1,5 s tras un error se atrasaba ~0,3 s)
    game=new Phaser.Game({type:Phaser.CANVAS,parent:document.body,width:Math.round(innerWidth*dpr),height:Math.round(innerHeight*dpr),
      transparent:true,banner:false,autoFocus:false,disableContextMenu:false,audio:{noAudio:true},
      input:{keyboard:false,mouse:false,touch:false,gamepad:false,wheel:false},
      scale:{mode:Phaser.Scale.NONE,zoom:1/dpr},render:{antialias:true,powerPreference:'low-power'},
      scene:{key:'armado',create(){scene=this;setup()}}});
    window.addEventListener('resize',fit);
  }
  function fit(){
    if(!game||!game.canvas)return;
    const w=Math.round(innerWidth*dpr),h=Math.round(innerHeight*dpr);
    if(game.scale.width!==w||game.scale.height!==h)game.scale.resize(w,h);
    Object.assign(game.canvas.style,{width:innerWidth+'px',height:innerHeight+'px'});
  }
  function setup(){
    const c=game.canvas;c.id='motor';c.setAttribute('aria-hidden','true');fit();
    const cam=scene.cameras.main;cam.setOrigin(0,0);cam.setZoom(dpr);   // el mundo se mide en px de CSS, como la página
    root=scene.add.container(0,0);plateG=scene.add.graphics();shakeC=scene.add.container(0,0);animC=scene.add.container(0,0);
    shakeC.add(animC);root.add([plateG,shakeC]);
    maskG=scene.make.graphics({add:false});root.setMask(maskG.createGeometryMask());
    overlay=scene.add.container(0,0);
    scene.tweens.timeScale=speed;scene.time.timeScale=speed;
    ready=true;
    setVisible(typeof screen!=='undefined'&&screen==='game');
    if(last)sync(last);
  }
  function setVisible(on){
    if(!game||!game.canvas)return;
    game.canvas.style.display=on?'':'none';
    if(on)game.loop.wake();else{if(has())clearOverlay();game.loop.sleep()}
  }

  // ---- texturas ----
  function texKey(s,v,u){return `pz:${s.k}:${s.c}:${COL[s.c][0]}:${v}:${u}`}
  function tex(s,v,u){const k=texKey(s,v,u);
    if(!scene.textures.exists(k)){const {cnv}=PieceArt.canvasFor(s,u,v);scene.textures.addCanvas(k,cnv)}
    texKeys.add(k);return k}
  const pieceU=(s,u)=>Math.max(4,Math.min(u,Math.floor(2040/(s.w+2)),Math.floor(2040/(s.h*PL+1))));
  // origen de la imagen = centro de abajo de la caja de la ficha (así "pop" y "look" crecen desde abajo)
  function originOf(s,u){const G=PieceArt.geom(s,u);return [(G.pad+G.W/2)/G.cw,(G.pad+G.sh+G.H)/G.ch]}

  // ---- vista: dónde está todo en la pantalla ----
  function rootPos(v){return {x:v.stage.left+v.cam.L0+v.cam.tx,y:v.stage.top+v.cam.T0+v.cam.ty,z:v.cam.z}}
  function stepRect(i){const v=last;if(!v||!v.F.steps[i])return null;const s=v.F.steps[i],o=rootPos(v),k=v.C*o.z;
    const left=o.x+(.4+s.x)*k,top=o.y+(v.F.rows-s.y-s.h)*PL*k,width=s.w*k,height=s.h*PL*k;
    return {left,top,width,height,right:left+width,bottom:top+height,x:left,y:top}}
  function boardRect(){const v=last;if(!v)return null;const o=rootPos(v),k=v.C*o.z;
    const left=o.x+.4*k,top=o.y,width=v.F.cols*k,height=v.F.rows*PL*k;return {left,top,width,height,right:left+width,bottom:top+height,x:left,y:top}}

  // ---- dibujar el tablero ----
  function stateOf(v,i){if(i<v.placed)return 'p';if(i===v.placed&&v.now)return v.now;return i>=v.be?'f':'g'}
  function setPiece(p,state,v){
    if(p.state===state)return;p.state=state;
    scene.tweens.killTweensOf(p.img);p.img.setScale(p.sc).setPosition(p.x,p.y).setRotation(0);
    if(p.disc){p.disc.destroy();p.disc=null}
    const tx={p:'n',g:'g',f:'g',now:'gn',shade:'gs'}[state];
    p.img.setTexture(tex(p.s,tx,p.u));
    p.img.setAlpha(state==='p'?1:state==='g'?.12:state==='f'?.05:.6);
    if(state==='p'&&CAT[p.s.k].kind==='wheel'){
      p.disc=scene.add.image(0,0,tex(p.s,'d',p.u)).setScale(p.sc);
      const G=PieceArt.geom(p.s,p.u),D=Math.min(G.W*.94,G.H*.9);   // eje del disco: centro del círculo
      p.disc.setOrigin((G.pad+G.W/2)/G.cw,(G.pad+G.sh+G.H-D/2)/G.ch);
      p.disc.setPosition(p.x,p.y-D/2*p.sc);animC.add(p.disc);
    }
    pulse(p);
  }
  // la silueta que sigue parpadea (gpulse / spulse del CSS)
  function pulse(p){
    if(p.state==='now')scene.tweens.add({targets:p.img,alpha:{from:.3,to:.75},duration:500,yoyo:true,repeat:-1,ease:EASE.inOut});
    if(p.state==='shade')scene.tweens.add({targets:p.img,alpha:{from:.4,to:.8},duration:550,yoyo:true,repeat:-1,ease:EASE.inOut});
  }
  function order(){   // arriba de todo: ruedas puestas (como .k-ru) y la silueta que sigue
    pieces.forEach(p=>{if(p.state==='p'&&CAT[p.s.k].kind==='wheel'){animC.bringToTop(p.img);p.disc&&animC.bringToTop(p.disc)}});
    pieces.forEach(p=>{if(p.state==='now'||p.state==='shade')animC.bringToTop(p.img)})}
  function resetGo(){goTweens.forEach(t=>t.remove());goTweens=[];
    const v=last;if(!v)return;const W=v.F.cols*v.C,H=v.F.rows*PL*v.C;
    animC.setPosition(.4*v.C+W/2,H).setScale(1).setRotation(0);shakeC.setPosition(0,0);
    animC.list.filter(o=>o.getData&&o.getData('fx')).forEach(o=>o.destroy());
    pieces.forEach(p=>{if(p.disc){scene.tweens.killTweensOf(p.disc);p.disc.setRotation(0)}})}
  function rebuild(v){
    clearOverlay();goTweens.forEach(t=>t.remove());goTweens=[];
    pieces.forEach(p=>{scene.tweens.killTweensOf(p.img);p.img.destroy();p.disc&&p.disc.destroy()});pieces=[];
    animC.removeAll(true);
    texKeys.forEach(k=>{if(scene.textures.exists(k))scene.textures.remove(k)});texKeys=new Set();
    const zMax=v.C<34?4:1,u=Math.max(16,Math.min(192,Math.ceil(v.C*zMax*dpr/8)*8));
    const W=v.F.cols*v.C,H=v.F.rows*PL*v.C;
    v.F.steps.forEach(s=>{
      const pu=pieceU(s,u),sc=v.C/pu,[ox,oy]=originOf(s,pu);
      const x=(s.x+s.w/2)*v.C-W/2,y=(v.F.rows-s.y)*PL*v.C-H;
      const img=scene.add.image(x,y,tex(s,'g',pu)).setOrigin(ox,oy).setScale(sc);
      animC.add(img);pieces.push({s,img,u:pu,sc,x,y,state:null,disc:null});
    });
  }
  function sync(v){
    last=v;if(!has()||!v||!v.stage||!v.stage.width)return;
    const sig=[v.F.id,v.F.steps.length,v.C,v.stage.left,v.stage.top,v.stage.width,v.stage.height,COL[v.F.steps[0].c][0]].join('|');
    const fresh=sig!==built;
    if(fresh){rebuild(v);built=sig}
    // máscara = el recuadro del escenario (bordes redondos como .stage)
    maskG.clear();maskG.fillStyle(0xffffff);maskG.fillRoundedRect(v.stage.left,v.stage.top,v.stage.width,v.stage.height,22);
    // base verde
    const Wp=(v.F.cols+.8)*v.C,Hb=v.F.rows*PL*v.C,ph=v.plateH,r=Math.min(6,ph/2);
    plateG.clear();plateG.fillStyle(0x2f8f33);plateG.fillRoundedRect(0,Hb,Wp,ph,r);
    if(ph>6){plateG.fillStyle(0x4cb54a);plateG.fillRoundedRect(0,Hb,Wp,ph-6,{tl:r,tr:r,bl:0,br:0})}
    resetGo();
    pieces.forEach((p,i)=>setPiece(p,stateOf(v,i),v));order();
    // cámara: zoom/paneo suave (.8 s) hacia donde se está armando
    const o=rootPos(v);if(rootTw){rootTw.remove();rootTw=null}
    if(fresh)root.setPosition(o.x,o.y).setScale(o.z);
    else if(root.x!==o.x||root.y!==o.y||root.scale!==o.z)rootTw=scene.tweens.add({targets:root,x:o.x,y:o.y,scale:o.z,duration:800,ease:EASE.cam});
  }

  // ---- reproductor de fotogramas (como @keyframes): x,y en px; sx,sy escala; r en grados ----
  function keyframes(target,base,frames,{duration,ease=EASE.lin,perSegment=true,repeat=0,delay=0,keep=true}){
    const val=(f,k,d)=>f[k]===undefined?d:f[k];
    const apply=t=>{let i=0;while(i<frames.length-2&&t>frames[i+1].o)i++;const a=frames[i],b=frames[i+1];
      let q=b.o>a.o?(t-a.o)/(b.o-a.o):1;q=Math.max(0,Math.min(1,q));if(perSegment)q=ease(q);
      const m=(k,d)=>val(a,k,d)+(val(b,k,d)-val(a,k,d))*q;
      target.setPosition(base.x+m('x',0),base.y+m('y',0));target.setScale(base.sx*m('sx',1),base.sy*m('sy',1));target.setRotation(base.r+m('r',0)*Math.PI/180)};
    return scene.tweens.addCounter({from:0,to:1,duration,delay,repeat,ease:'Linear',
      onUpdate:tw=>{const t=tw.getValue();apply(perSegment?t:ease(t))},onComplete:()=>apply(keep?1:0)});
  }

  // ---- la ficha vuela de la bandeja a su lugar ----
  function fly(s,F,from,onDone){
    if(!has()||!last)return {stop(){}};
    const v=last,o=rootPos(v),k=v.C*o.z;
    const tl=o.x+(.4+s.x)*k,tt=o.y+(F.rows-s.y-s.h)*PL*k;
    const u=pieceU(s,Math.max(16,Math.min(192,Math.ceil(k*dpr/8)*8))),G=PieceArt.geom(s,u);
    const img=scene.add.image(tl,tt,tex(s,'f',u)).setOrigin(G.pad/G.cw,(G.pad+G.sh)/G.ch);overlay.add(img);
    const base=k/u,s0=from.width/(s.w*k),dx=from.left-tl,dy=from.top-tt,lift=Math.min(140,Math.abs(dx)*.35+60),mx=dx*.45,my=Math.min(dy,0)*.5-lift;
    const tw=keyframes(img,{x:tl,y:tt,sx:base,sy:base,r:0},[
      {o:0,x:dx,y:dy,sx:s0,sy:s0,r:0},{o:.45,x:mx,y:my,sx:Math.max(s0,1)*1.12,sy:Math.max(s0,1)*1.12,r:-8},
      {o:.82,x:0,y:-14,sx:1.05,sy:1.05,r:2},{o:1,x:0,y:0,sx:1,sy:1,r:0}],{duration:620,ease:EASE.fly,perSegment:false});
    tw.setCallback('onComplete',()=>{img.destroy();onDone&&onDone()});
    return {stop(){tw.remove();if(img.active)img.destroy()}};
  }
  const pieceAt=i=>has()?pieces[i]:null;
  const at=p=>{scene.tweens.killTweensOf(p.img);p.img.setPosition(p.x,p.y).setScale(p.sc);pulse(p);return {x:p.x,y:p.y,sx:p.sc,sy:p.sc,r:0}};
  function pop(i){const p=pieceAt(i);if(!p)return;
    keyframes(p.img,at(p),[{o:0,sx:1.12,sy:.86},{o:.6,sx:.96,sy:1.05},{o:1}],{duration:300,ease:EASE.out})}
  function look(i){const p=pieceAt(i);if(!p)return;const h=p.s.h*PL*last.C;
    keyframes(p.img,at(p),[{o:0},{o:.5,y:-h*.18,sx:1.15,sy:1.15},{o:1}],{duration:500,ease:EASE.inOut,repeat:2})}
  function guide(i){const p=pieceAt(i);if(!p)return;
    keyframes(p.img,at(p),[{o:0},{o:.5,sx:1.1,sy:1.1},{o:1}],{duration:600,ease:EASE.inOut,repeat:1})}
  function shake(){if(!has())return;scene.tweens.killTweensOf(shakeC);
    keyframes(shakeC,{x:0,y:0,sx:1,sy:1,r:0},[{o:0},{o:.25,y:3},{o:.5,x:-2,y:-1},{o:.75,x:1,y:1},{o:1}],{duration:220,ease:EASE.out})}

  // ---- chispas (en px de pantalla) ----
  function sparkTex(color){const k='spark:'+color;if(!scene.textures.exists(k)){const c=document.createElement('canvas'),n=Math.ceil(9*dpr);c.width=c.height=n;
    const x=c.getContext('2d');x.fillStyle=color;x.beginPath();x.roundRect?x.roundRect(0,0,n,n,2*dpr):x.rect(0,0,n,n);x.fill();scene.textures.addCanvas(k,c)}return k}
  function sparks(x,y,color,n=10){
    if(!has())return;
    for(let i=0;i<n;i++){const im=scene.add.image(x,y,sparkTex(i%3?color:'#ffffff')).setScale(1/dpr);overlay.add(im);
      const a=Math.PI+Math.random()*Math.PI,d=30+Math.random()*50;
      scene.tweens.add({targets:im,x:x+Math.cos(a)*d,y:y+Math.sin(a)*d,scale:.3/dpr,angle:Math.random()*360,alpha:0,
        duration:450+Math.random()*250,ease:EASE.spark,onComplete:()=>im.destroy()})}
  }
  function clearOverlay(){if(overlay)overlay.list.slice().forEach(o=>{scene.tweens.killTweensOf(o);o.destroy()})}

  // ---- brillo que cruza el modelo terminado ----
  function shine(){
    if(!has()||!last)return;const v=last,W=v.F.cols*v.C,H=v.F.rows*PL*v.C,w=W*1.6,h=H*1.2;
    const cw=Math.min(1024,Math.ceil(w)),chh=Math.min(1024,Math.ceil(h)),c=document.createElement('canvas');c.width=cw;c.height=chh;const x=c.getContext('2d');
    const a=105*Math.PI/180,dx=Math.sin(a),dy=-Math.cos(a),L=Math.abs(cw*dx)+Math.abs(chh*dy),g=x.createLinearGradient(cw/2-dx*L/2,chh/2-dy*L/2,cw/2+dx*L/2,chh/2+dy*L/2);
    g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.4,'rgba(255,255,255,0)');g.addColorStop(.5,'rgba(255,255,255,.85)');g.addColorStop(.6,'rgba(255,255,255,0)');g.addColorStop(1,'rgba(255,255,255,0)');
    x.fillStyle=g;x.fillRect(0,0,cw,chh);
    const k='shine:'+Date.now()+Math.random();scene.textures.addCanvas(k,c);
    const cx=.4*v.C+W/2,im=scene.add.image(cx-w*.7,H/2,k).setDisplaySize(w,h);shakeC.add(im);
    scene.tweens.add({targets:im,x:cx+w*.7,duration:900,ease:EASE.inOut,onComplete:()=>{im.destroy();scene.textures.remove(k)}});
  }
  // ---- animación de victoria: drive, launch, jump, sway, sail ----
  function flame(v){
    const W=v.F.cols*v.C,H=v.F.rows*PL*v.C,w=Math.min(v.F.cols*.35,3)*v.C,h=w*1.2;
    const cw=Math.max(8,Math.ceil(w*dpr)),chh=Math.max(8,Math.ceil(h*dpr)),c=document.createElement('canvas');c.width=cw;c.height=chh;const x=c.getContext('2d');
    const g=x.createLinearGradient(0,0,0,chh);[[0,'#fff3a0'],[.3,'#ffc92a'],[.65,'#ff8a1f'],[1,'#e63b2e']].forEach(([o,cl])=>g.addColorStop(o,cl));
    x.beginPath();[[.12,0],[.88,0],[.96,.38],[.76,.62],[.66,.46],[.5,1],[.34,.46],[.24,.62],[.04,.38]].forEach(([a,b],i)=>i?x.lineTo(a*cw,b*chh):x.moveTo(a*cw,b*chh));
    x.closePath();x.fillStyle=g;x.fill();
    const k='flame:'+Date.now();scene.textures.addCanvas(k,c);
    const im=scene.add.image(0,H-.25*v.C-H,k).setOrigin(.5,0).setDisplaySize(w,h).setData('fx',true);
    im.once('destroy',()=>scene.time.delayedCall(0,()=>scene.textures.exists(k)&&scene.textures.remove(k)));
    animC.addAt(im,0);
    goTweens.push(scene.tweens.add({targets:im,scaleY:{from:im.scaleY,to:im.scaleY*1.35},duration:100,yoyo:true,repeat:-1}));
  }
  function go(anim){
    if(!has()||!last)return;const v=last,W=v.F.cols*v.C,H=v.F.rows*PL*v.C;
    const base={x:animC.x,y:animC.y,sx:1,sy:1,r:0},opt={delay:300};let tw=null;
    if(anim==='drive'){tw=keyframes(animC,base,[{o:0},{o:.12,x:-.04*W},{o:1,x:1.6*innerWidth}],{...opt,duration:2600,ease:EASE.drive});
      pieces.forEach(p=>{if(p.disc)goTweens.push(scene.tweens.add({targets:p.disc,rotation:Math.PI*2,duration:350,repeat:-1}))})}
    else if(anim==='launch'){flame(v);tw=keyframes(animC,base,[{o:0},{o:.04,x:-3},{o:.08,x:3},{o:.12,x:-3},{o:.16,x:3},{o:.2},{o:1,y:-1.7*innerHeight}],{...opt,duration:2800,ease:EASE.launch})}
    else if(anim==='jump')tw=keyframes(animC,base,[{o:0},{o:.12,sx:1.1,sy:.88},{o:.45,y:-.28*H,sx:.95,sy:1.06},{o:.78,sx:1.08,sy:.92},{o:1}],{...opt,duration:900,ease:EASE.inOut,repeat:2});
    else if(anim==='sway')tw=keyframes(animC,base,[{o:0},{o:.25,r:-7},{o:.75,r:7},{o:1}],{...opt,duration:1000,ease:EASE.inOut,repeat:2});
    else if(anim==='sail')tw=keyframes(animC,base,[{o:0},{o:.15,x:-.02*W,r:-2},{o:.3,y:-.01*H,r:2},{o:1,x:1.6*innerWidth}],{...opt,duration:3000,ease:EASE.inOut});
    if(tw)goTweens.push(tw);
  }
  function setSpeed(x){speed=x||1;if(has()){scene.tweens.timeScale=speed;scene.time.timeScale=speed}}
  return {boot,sync,fly,pop,look,guide,shake,sparks,shine,go,stepRect,boardRect,setVisible,setSpeed,clearOverlay,
    get ready(){return ready},get scene(){return scene}};
})();
