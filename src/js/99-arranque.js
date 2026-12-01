// pide al aparato no borrar los datos del juego
try{if(navigator.storage&&navigator.storage.persist)navigator.storage.persist()}catch(e){}
if(location.hash==='#desbloquear'){save.unlockAll=true;persist()}

let rt;window.addEventListener('resize',()=>{clearTimeout(rt);rt=setTimeout(()=>{if(busy&&!$('#bag').classList.contains('show'))return;
  screen==='home'?renderHome():screen==='menu'?renderMenu():screen==='game'?render():renderEditor()},120)});
updSnd();updMus();
Motor.boot();   // arranca el motor de armado (Phaser) mientras el niño está en el inicio
show('home');
