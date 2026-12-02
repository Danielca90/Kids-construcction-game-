// Efectos cortos sintetizados con Web Audio: no necesitan archivos.
let ctx = null;

function contexto() {
  if (typeof window === "undefined") return null;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx ??= new AC();
  if (ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tono(frecuencia, { duracion = 0.12, tipo = "sine", volumen = 0.18, inicio = 0, hasta = null } = {}) {
  const c = contexto();
  if (!c) return;
  const t = c.currentTime + inicio;
  const osc = c.createOscillator();
  const vol = c.createGain();
  osc.type = tipo;
  osc.frequency.setValueAtTime(frecuencia, t);
  if (hasta) osc.frequency.exponentialRampToValueAtTime(hasta, t + duracion);
  vol.gain.setValueAtTime(0.0001, t);
  vol.gain.exponentialRampToValueAtTime(volumen, t + 0.01);
  vol.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
  osc.connect(vol).connect(c.destination);
  osc.start(t);
  osc.stop(t + duracion + 0.02);
}

// La ficha encaja: un "clic" corto y brillante.
export function sonidoEncaje() {
  tono(1400, { duracion: 0.05, tipo: "square", volumen: 0.08 });
  tono(880, { duracion: 0.1, tipo: "triangle", volumen: 0.16, inicio: 0.03 });
}

// Ficha equivocada: un "bup" grave que no asusta.
export function sonidoError() {
  tono(260, { duracion: 0.22, tipo: "sine", volumen: 0.2, hasta: 170 });
}

// La ficha sale volando desde la bandeja.
export function sonidoVuelo() {
  tono(500, { duracion: 0.18, tipo: "sine", volumen: 0.06, hasta: 900 });
}

// Se abre un sobre.
export function sonidoSobre() {
  tono(700, { duracion: 0.08, tipo: "sawtooth", volumen: 0.05, hasta: 300 });
  tono(500, { duracion: 0.08, tipo: "sawtooth", volumen: 0.05, hasta: 250, inicio: 0.07 });
}

// Figura terminada: arpegio alegre.
export function sonidoFin() {
  [523, 659, 784, 1047].forEach((f, i) => tono(f, { duracion: 0.22, tipo: "triangle", volumen: 0.16, inicio: i * 0.11 }));
}
