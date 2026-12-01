import Phaser from "phaser";
import mundo from "../data/mundos/granja.json";
import { EventBus } from "./EventBus.js";
import { reproducirVoz } from "./voz.js";

// ---- Colores ----
const aRgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const aNum = ([r, g, b]) => (r << 16) | (g << 8) | b;
const aclarar = (rgb, f) => rgb.map((c) => Math.round(c + (255 - c) * f));
// Gris opaco: la luminancia se comprime a un rango medio, para que incluso
// las piezas blancas (vaca, gallina) se vean grises y no blancas.
const enGris = (rgb) => {
  const l = 0.3 * rgb[0] + 0.59 * rgb[1] + 0.11 * rgb[2];
  const v = Math.round(l * 0.4 + 175 * 0.6);
  return [v, v, v];
};

// Escena del mundo Granja: piezas en gris que recuperan su color al tocarlas.
// Guía no estricta: la misión señala una pieza, pero cualquier pieza se puede completar.
export class EscenaGranja extends Phaser.Scene {
  constructor() {
    super("granja");
  }

  init(datos) {
    this.construidas = new Set(datos?.construidas ?? []);
    this.indiceMision = 0;
    this.terminado = false;
  }

  create() {
    this.capaFondo = this.add.graphics();
    this.piezas = new Map();
    this.crearIndicador();
    this.dibujar();

    this.scale.on(Phaser.Scale.Events.RESIZE, this.alCambiarTamano, this);
    EventBus.on("voz:repetir", this.repetirInstruccion, this);
    const limpiar = () => {
      EventBus.off("voz:repetir", this.repetirInstruccion, this);
      this.scale.off(Phaser.Scale.Events.RESIZE, this.alCambiarTamano, this);
      clearTimeout(this.esperaResize);
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, limpiar);
    this.events.once(Phaser.Scenes.Events.DESTROY, limpiar);

    this.emitirProgreso();
    if (this.construidas.size === mundo.piezas.length) {
      this.terminado = true;
      this.indicador.setVisible(false);
      EventBus.emit("pio:dice", mundo.cierre.texto);
    } else {
      this.siguienteMision();
    }
  }

  // ---- Dibujo ----
  dibujar() {
    const { width: w, height: h } = this.scale.gameSize;
    this.celda = Math.max(6, Math.min(w, h) / 34);
    this.dibujarFondo(w, h);

    for (const { contenedor } of this.piezas.values()) contenedor.destroy();
    this.piezas.clear();
    for (const p of mundo.piezas) this.piezas.set(p.id, this.crearPieza(p, w, h));

    this.dibujarIndicador();
    this.moverIndicador();
  }

  dibujarFondo(w, h) {
    const g = this.capaFondo.clear();
    for (const f of mundo.fondo) {
      g.fillStyle(aNum(aRgb(f.color)), 1);
      if (f.id === "montanas") {
        const base = (f.y + f.h) * h;
        const n = 6;
        const paso = w / (n - 1);
        for (let i = 0; i < n; i++) {
          const cx = i * paso;
          const alto = f.h * h * (i % 2 ? 0.75 : 1);
          g.fillTriangle(cx - paso * 0.75, base, cx, base - alto, cx + paso * 0.75, base);
        }
      } else {
        g.fillRect(0, f.y * h, w, f.h * h);
      }
    }
  }

  crearPieza(p, w, h) {
    const c = this.celda;
    const ancho = Math.max(...p.forma.map((b) => b.x + b.w)) * c;
    const alto = Math.max(...p.forma.map((b) => b.y + b.h)) * c;

    const gris = this.add.graphics();
    const color = this.add.graphics();
    for (const b of p.forma) {
      this.dibujarLadrillo(gris, b, ancho, alto, true);
      this.dibujarLadrillo(color, b, ancho, alto, false);
    }

    const hecha = this.construidas.has(p.id);
    gris.setAlpha(hecha ? 0 : 1);
    color.setAlpha(hecha ? 1 : 0);

    const contenedor = this.add.container(p.posicion.x * w, p.posicion.y * h, [gris, color]);
    // Área de toque más grande que la pieza: los niños tocan con imprecisión.
    contenedor.setSize(ancho + c * 2, alto + c * 2);
    contenedor.setInteractive({ useHandCursor: true });
    contenedor.on("pointerdown", () => this.tocarPieza(p));

    return { contenedor, gris, color, alto };
  }

  dibujarLadrillo(g, b, ancho, alto, gris) {
    const c = this.celda;
    const rgb = gris ? enGris(aRgb(b.color)) : aRgb(b.color);
    const x = b.x * c - ancho / 2;
    const y = b.y * c - alto / 2;
    g.fillStyle(aNum(rgb), 1);
    g.fillRoundedRect(x + 1, y + 1, b.w * c - 2, b.h * c - 2, Math.min(c * 0.25, 6));
    // Botones del ladrillo, un poco más claros.
    g.fillStyle(aNum(aclarar(rgb, 0.3)), 1);
    for (let i = 0; i < b.w; i++) g.fillCircle(x + (i + 0.5) * c, y + c * 0.32, c * 0.16);
  }

  // ---- Señal de la misión ----
  crearIndicador() {
    this.indicadorG = this.add.graphics();
    this.indicador = this.add.container(0, 0, [this.indicadorG]).setDepth(10);
    this.tweens.add({ targets: this.indicadorG, y: -10, duration: 500, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }

  dibujarIndicador() {
    const c = this.celda;
    const g = this.indicadorG.clear();
    g.fillStyle(0x6b46c1, 1);
    g.fillTriangle(-c * 0.8, -c * 1.3, c * 0.8, -c * 1.3, 0, 0);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(0, -c * 2.3, c * 1.2);
    g.lineStyle(Math.max(2, c * 0.25), 0x6b46c1, 1);
    g.strokeCircle(0, -c * 2.3, c * 1.2);
    g.fillStyle(0x6b46c1, 1);
    g.fillCircle(0, -c * 2.3, c * 0.45);
  }

  moverIndicador() {
    const m = mundo.misiones[this.indiceMision];
    const pieza = m && this.piezas.get(m.pieza);
    if (!pieza || this.terminado) {
      this.indicador.setVisible(false);
      return;
    }
    this.indicador.setPosition(pieza.contenedor.x, pieza.contenedor.y - pieza.alto / 2 - this.celda * 0.3);
  }

  // ---- Juego ----
  tocarPieza(p) {
    const pieza = this.piezas.get(p.id);
    this.saltito(pieza.contenedor);
    reproducirVoz(p.voces.nombre);

    if (this.construidas.has(p.id)) return; // ya tiene color: solo dice su nombre

    this.construidas.add(p.id);
    reproducirVoz(p.sonido);
    this.tweens.add({ targets: pieza.color, alpha: 1, duration: 500 });
    this.tweens.add({ targets: pieza.gris, alpha: 0, duration: 500 });
    this.emitirProgreso();

    const mision = mundo.misiones[this.indiceMision];
    const eraObjetivo = mision?.pieza === p.id;
    if (eraObjetivo) {
      reproducirVoz(mision.vozExito);
      EventBus.emit("pio:dice", mision.textoExito);
      this.indicador.setVisible(false);
    }

    if (this.construidas.size === mundo.piezas.length) {
      this.cierre();
    } else if (eraObjetivo) {
      this.time.delayedCall(1800, () => this.siguienteMision());
    }
  }

  siguienteMision() {
    while (
      this.indiceMision < mundo.misiones.length &&
      this.construidas.has(mundo.misiones[this.indiceMision].pieza)
    ) {
      this.indiceMision++;
    }
    const m = mundo.misiones[this.indiceMision];
    if (!m || this.terminado) return;
    EventBus.emit("pio:dice", m.textoInstruccion);
    reproducirVoz(m.vozInstruccion);
    this.moverIndicador();
    this.indicador.setVisible(true);
  }

  repetirInstruccion() {
    if (this.terminado) {
      reproducirVoz(mundo.cierre.vozFinal);
      EventBus.emit("pio:dice", mundo.cierre.texto);
      return;
    }
    const m = mundo.misiones[this.indiceMision];
    if (!m) return;
    reproducirVoz(m.vozInstruccion);
    EventBus.emit("pio:dice", m.textoInstruccion);
  }

  cierre() {
    this.terminado = true;
    this.indicador.setVisible(false);
    // Fundido a negro y vuelta, como al terminar un nivel.
    this.time.delayedCall(1400, () => {
      const camara = this.cameras.main;
      camara.fadeOut(600, 0, 0, 0);
      camara.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
        camara.fadeIn(600, 0, 0, 0);
        reproducirVoz(mundo.cierre.vozFinal);
        EventBus.emit("pio:dice", mundo.cierre.texto);
      });
    });
  }

  saltito(contenedor) {
    this.tweens.add({ targets: contenedor, scale: 1.15, duration: 140, yoyo: true, ease: "Quad.easeOut" });
  }

  emitirProgreso() {
    EventBus.emit("progreso:actualizado", {
      piezas: [...this.construidas],
      construidas: this.construidas.size,
      total: mundo.piezas.length,
    });
  }

  alCambiarTamano() {
    clearTimeout(this.esperaResize);
    this.esperaResize = setTimeout(() => {
      if (this.sys.isActive()) this.dibujar();
    }, 120);
  }
}
