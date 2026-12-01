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

const UMBRAL_ARRASTRE = 12; // px de pantalla: menos que esto es un toque

// Escena del mundo Granja. El mundo es más ancho que la pantalla: el niño lo
// recorre deslizando, y la cámara viaja sola hasta la pieza de cada misión.
// Guía no estricta: la misión señala una pieza, pero cualquier pieza se puede completar.
export class EscenaGranja extends Phaser.Scene {
  constructor() {
    super("granja");
  }

  init(datos) {
    this.construidas = new Set(datos?.construidas ?? []);
    this.indiceMision = 0;
    this.terminado = false;
    this.arrastre = null;
    this.arrastrando = false;
    this.bordes = { izq: null, der: null };
  }

  preload() {
    this.load.image("fondo", mundo.imagenFondo);
  }

  create() {
    const fondo = this.add.image(0, 0, "fondo").setOrigin(0, 0).setDepth(-1);
    this.anchoMundo = fondo.width;
    this.altoMundo = fondo.height;
    this.celda = this.altoMundo / 32;

    const camara = this.cameras.main;
    camara.setBounds(0, 0, this.anchoMundo, this.altoMundo);
    this.ajustarZoom();

    this.piezas = new Map();
    for (const p of mundo.piezas) this.piezas.set(p.id, this.crearPieza(p));
    this.crearIndicador();

    this.configurarArrastre();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.ajustarZoom, this);
    EventBus.on("voz:repetir", this.repetirInstruccion, this);
    EventBus.on("camara:mover", this.moverCamara, this);
    const limpiar = () => {
      EventBus.off("voz:repetir", this.repetirInstruccion, this);
      EventBus.off("camara:mover", this.moverCamara, this);
      this.scale.off(Phaser.Scale.Events.RESIZE, this.ajustarZoom, this);
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, limpiar);
    this.events.once(Phaser.Scenes.Events.DESTROY, limpiar);

    this.emitirProgreso();
    if (this.construidas.size === mundo.piezas.length) {
      this.terminado = true;
      this.indicador.setVisible(false);
      camara.centerOn(this.anchoMundo / 2, this.altoMundo / 2);
      EventBus.emit("pio:dice", mundo.cierre.texto);
    } else {
      this.siguienteMision(true);
    }
  }

  update() {
    // Avisar a React si la cámara está en un borde, para ocultar esa flecha.
    const vista = this.cameras.main.worldView;
    const izq = vista.x <= 1;
    const der = vista.right >= this.anchoMundo - 1;
    if (izq !== this.bordes.izq || der !== this.bordes.der) {
      this.bordes = { izq, der };
      EventBus.emit("camara:bordes", this.bordes);
    }
  }

  // ---- Cámara ----
  ajustarZoom() {
    // El mundo llena el alto de la pantalla; a lo ancho se desliza.
    const camara = this.cameras.main;
    const centro = camara.midPoint.x || this.anchoMundo / 2;
    camara.setZoom(this.scale.gameSize.height / this.altoMundo);
    camara.centerOn(centro, this.altoMundo / 2);
  }

  configurarArrastre() {
    const camara = this.cameras.main;
    this.input.on("pointerdown", (p) => {
      this.arrastre = { x: p.x, scroll: camara.scrollX };
      this.arrastrando = false;
    });
    this.input.on("pointermove", (p) => {
      if (!p.isDown || !this.arrastre) return;
      const dx = p.x - this.arrastre.x;
      if (!this.arrastrando && Math.abs(dx) > UMBRAL_ARRASTRE) {
        this.arrastrando = true;
        camara.panEffect?.reset(); // si la cámara viajaba sola, el niño manda
      }
      if (this.arrastrando) camara.scrollX = this.arrastre.scroll - dx / camara.zoom;
    });
    this.input.on("pointerup", () => {
      this.arrastre = null;
    });
  }

  moverCamara(direccion) {
    const camara = this.cameras.main;
    const paso = camara.worldView.width * 0.6 * direccion;
    camara.pan(camara.midPoint.x + paso, this.altoMundo / 2, 600, "Sine.easeInOut", true);
  }

  viajarA(x, instantaneo = false) {
    const camara = this.cameras.main;
    if (instantaneo) camara.centerOn(x, this.altoMundo / 2);
    else camara.pan(x, this.altoMundo / 2, 900, "Sine.easeInOut", true);
  }

  // ---- Piezas ----
  crearPieza(p) {
    const c = this.celda;
    const ancho = Math.max(...p.forma.map((b) => b.x + b.w)) * c;
    const alto = Math.max(...p.forma.map((b) => b.y + b.h)) * c;

    const sombra = this.add.graphics();
    sombra.fillStyle(0x000000, 0.18);
    sombra.fillEllipse(0, alto / 2 + c * 0.2, ancho * 0.9, c * 0.8);

    const gris = this.add.graphics();
    const color = this.add.graphics();
    for (const b of p.forma) {
      this.dibujarLadrillo(gris, b, ancho, alto, true);
      this.dibujarLadrillo(color, b, ancho, alto, false);
    }

    const hecha = this.construidas.has(p.id);
    gris.setAlpha(hecha ? 0 : 1);
    color.setAlpha(hecha ? 1 : 0);

    const x = p.posicion.x * this.anchoMundo;
    const y = p.posicion.y * this.altoMundo;
    const contenedor = this.add.container(x, y, [sombra, gris, color]).setDepth(y);
    // Área de toque más grande que la pieza: los niños tocan con imprecisión.
    contenedor.setSize(ancho + c * 2, alto + c * 2);
    contenedor.setInteractive({ useHandCursor: true });
    contenedor.on("pointerup", () => {
      if (!this.arrastrando) this.tocarPieza(p);
    });

    return { contenedor, gris, color, alto };
  }

  dibujarLadrillo(g, b, ancho, alto, gris) {
    const c = this.celda;
    const rgb = gris ? enGris(aRgb(b.color)) : aRgb(b.color);
    const x = b.x * c - ancho / 2;
    const y = b.y * c - alto / 2;
    g.fillStyle(aNum(rgb), 1);
    g.fillRoundedRect(x + 1, y + 1, b.w * c - 2, b.h * c - 2, Math.min(c * 0.25, 6));
    g.fillStyle(aNum(aclarar(rgb, 0.3)), 1);
    for (let i = 0; i < b.w; i++) g.fillCircle(x + (i + 0.5) * c, y + c * 0.32, c * 0.16);
  }

  // ---- Señal de la misión ----
  crearIndicador() {
    const c = this.celda;
    this.indicadorG = this.add.graphics();
    const g = this.indicadorG;
    g.fillStyle(0x6b46c1, 1);
    g.fillTriangle(-c * 0.8, -c * 1.3, c * 0.8, -c * 1.3, 0, 0);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(0, -c * 2.3, c * 1.2);
    g.lineStyle(Math.max(2, c * 0.25), 0x6b46c1, 1);
    g.strokeCircle(0, -c * 2.3, c * 1.2);
    g.fillStyle(0x6b46c1, 1);
    g.fillCircle(0, -c * 2.3, c * 0.45);
    this.indicador = this.add.container(0, 0, [g]).setDepth(10000);
    this.tweens.add({ targets: g, y: -c * 0.6, duration: 500, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
  }

  moverIndicador() {
    const m = mundo.misiones[this.indiceMision];
    const pieza = m && this.piezas.get(m.pieza);
    if (!pieza || this.terminado) {
      this.indicador.setVisible(false);
      return null;
    }
    this.indicador.setPosition(pieza.contenedor.x, pieza.contenedor.y - pieza.alto / 2 - this.celda * 0.3);
    return pieza;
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

  siguienteMision(primera = false) {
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
    const pieza = this.moverIndicador();
    this.indicador.setVisible(true);
    if (pieza) this.viajarA(pieza.contenedor.x, primera);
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
    const pieza = this.piezas.get(m.pieza);
    if (pieza) this.viajarA(pieza.contenedor.x); // repetir también lleva a la pieza
  }

  cierre() {
    this.terminado = true;
    this.indicador.setVisible(false);
    // Fundido a negro y vuelta mostrando el mundo completo con color.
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
}
