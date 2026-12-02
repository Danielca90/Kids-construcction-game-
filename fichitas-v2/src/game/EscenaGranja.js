import Phaser from "phaser";
import mundo from "../data/mundos/granja.json";
import { EventBus } from "./EventBus.js";
import { decir, repetirUltimo } from "./voz.js";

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

// Alto de cada ilustración como fracción del alto del mundo (escala aproximada del paisaje).
const ALTURAS = { granja: 0.34, arbol: 0.32, tractor: 0.22, vaca: 0.22, cerditos: 0.17, gallina: 0.17, pajaro: 0.15, sol: 0.2, luna: 0.2 };
const piezaPorId = new Map(mundo.piezas.map((p) => [p.id, p]));

// Escena del mundo Granja. El mundo es más ancho que la pantalla: el niño lo
// recorre deslizando. Peca narra según el guion: cada pieza terminada deja una
// pista (continuación) hacia otra, y la mano señala esa pieza sugerida.
// Guía no estricta: el niño puede elegir cualquier pieza en cualquier orden.
export class EscenaGranja extends Phaser.Scene {
  constructor() {
    super("granja");
  }

  init(datos) {
    this.construidas = new Set(datos?.construidas ?? []);
    this.sugerida = null;
    this.terminado = false;
    this.arrastre = null;
    this.arrastrando = false;
    this.bordes = { izq: null, der: null };
  }

  preload() {
    this.load.image("fondo", mundo.imagenFondo);
    // Ilustración de cada pieza, a color y en gris (si falta, se dibuja con ladrillos).
    for (const p of mundo.piezas) {
      this.load.image(`${p.id}_color`, `assets/mundos/granja/objetos/${p.id}.webp`);
      this.load.image(`${p.id}_gris`, `assets/mundos/granja/objetos/${p.id}_gris.webp`);
    }
  }

  create() {
    const fondo = this.add.image(0, 0, "fondo").setOrigin(0, 0).setDepth(-1);
    this.anchoMundo = fondo.width;
    this.altoMundo = fondo.height;
    this.celda = this.altoMundo / 32;

    this.cameras.main.setBounds(0, 0, this.anchoMundo, this.altoMundo);
    this.ajustarZoom();

    this.piezas = new Map();
    for (const p of mundo.piezas) this.piezas.set(p.id, this.crearPieza(p));
    this.crearIndicador();
    this.indicador.setVisible(false);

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
    this.comenzar();
  }

  // Primera visita, regreso a medias o mundo ya completo.
  comenzar() {
    const { escenas } = mundo;
    if (this.construidas.size === mundo.piezas.length) {
      this.terminado = true;
      this.viajarA(this.anchoMundo / 2, true);
      decir(escenas.regreso);
      return;
    }
    if (this.construidas.size === 0) {
      const primera = piezaPorId.get(escenas.primeraSugerencia);
      this.sugerida = primera.id;
      this.viajarA(this.posicionX(primera.id), true);
      decir([...escenas.primeraVisita, { voz: primera.voces.inicio }]).then((ok) => ok && this.mostrarSugerencia());
      return;
    }
    this.sugerida = this.siguienteLibre();
    this.viajarA(this.posicionX(this.sugerida), true);
    decir(escenas.regreso).then((ok) => ok && this.mostrarSugerencia());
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

  posicionX(id) {
    return piezaPorId.get(id).posicion.x * this.anchoMundo;
  }

  // ---- Piezas ----
  crearPieza(p) {
    const c = this.celda;
    const conImagen = this.textures.exists(`${p.id}_color`) && this.textures.exists(`${p.id}_gris`);
    let gris;
    let color;
    let ancho;
    let alto;

    if (conImagen) {
      // Alto en pantalla como fracción del alto del mundo, según la pieza.
      alto = (ALTURAS[p.id] ?? 0.2) * this.altoMundo;
      color = this.add.image(0, 0, `${p.id}_color`);
      ancho = (color.width / color.height) * alto;
      color.setDisplaySize(ancho, alto);
      gris = this.add.image(0, 0, `${p.id}_gris`).setDisplaySize(ancho, alto);
    } else {
      ancho = Math.max(...p.forma.map((b) => b.x + b.w)) * c;
      alto = Math.max(...p.forma.map((b) => b.y + b.h)) * c;
      gris = this.add.graphics();
      color = this.add.graphics();
      for (const b of p.forma) {
        this.dibujarLadrillo(gris, b, ancho, alto, true);
        this.dibujarLadrillo(color, b, ancho, alto, false);
      }
    }

    const sombra = this.add.graphics();
    sombra.fillStyle(0x000000, p.id === "sol" || p.id === "luna" || p.id === "pajaro" ? 0 : 0.18);
    sombra.fillEllipse(0, alto / 2 - c * 0.2, ancho * 0.8, c * 0.9);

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

  // ---- Señal de la pieza sugerida ----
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

  siguienteLibre() {
    return mundo.orden.find((id) => !this.construidas.has(id)) ?? null;
  }

  // La pista de la pieza terminada, o la siguiente libre si ya está hecha.
  proximaDespuesDe(p) {
    if (p.siguiente && !this.construidas.has(p.siguiente)) return p.siguiente;
    return this.siguienteLibre();
  }

  mostrarSugerencia() {
    if (this.terminado) return;
    if (!this.sugerida || this.construidas.has(this.sugerida)) this.sugerida = this.siguienteLibre();
    const pieza = this.sugerida && this.piezas.get(this.sugerida);
    if (!pieza) return;
    this.indicador.setPosition(pieza.contenedor.x, pieza.contenedor.y - pieza.alto / 2 - this.celda * 0.3);
    this.indicador.setVisible(true);
    this.viajarA(pieza.contenedor.x);
  }

  // ---- Juego ----
  tocarPieza(p) {
    const pieza = this.piezas.get(p.id);
    this.saltito(pieza.contenedor);

    if (this.construidas.has(p.id)) {
      // Ya tiene color: repite su palabra o su sonido, si tiene.
      const v = p.voces.nombre ?? null;
      if (v) decir([{ voz: v }]).then((ok) => ok && this.mostrarSugerencia());
      return;
    }

    // Provisional hasta el modo construir: tocar la pieza la completa.
    const eraSugerida = p.id === this.sugerida;
    const previas = eraSugerida ? [] : mundo.escenas.eleccion; // "¡Vamos allá!": Peca sigue su elección
    this.construidas.add(p.id);
    this.tweens.add({ targets: pieza.color, alpha: 1, duration: 500 });
    this.tweens.add({ targets: pieza.gris, alpha: 0, duration: 500 });
    this.indicador.setVisible(false);
    this.emitirProgreso();
    this.sugerida = this.proximaDespuesDe(p);

    if (this.construidas.size === mundo.piezas.length) {
      this.cierreFinal(p, previas);
      return;
    }

    const escena = p.escenaAlTerminar && mundo.escenas[p.escenaAlTerminar];
    if (escena) {
      decir([...previas, ...escena.celebracion]).then((ok) => {
        if (!ok) return;
        this.fundido(() => decir(escena.despuesDelFundido).then((ok2) => ok2 && this.mostrarSugerencia()));
      });
      return;
    }

    decir([...previas, { voz: p.voces.celebracion }, { voz: p.voces.continuacion }]).then(
      (ok) => ok && this.mostrarSugerencia(),
    );
  }

  repetirInstruccion() {
    repetirUltimo();
    if (!this.terminado && this.sugerida) this.viajarA(this.posicionX(this.sugerida));
  }

  // Escena 6: vuelve Romeo con el sombrero vacío. No se interrumpe con toques.
  cierreFinal(p, previas) {
    this.terminado = true;
    this.indicador.setVisible(false);
    decir([...previas, { voz: p.voces.celebracion }]).then((ok) => {
      if (!ok) return;
      this.fundido(() => {
        this.viajarA(this.anchoMundo / 2);
        decir(mundo.escenas.final, { proteger: true });
      });
    });
  }

  // Fundido a negro y vuelta (luego será un círculo que se cierra, como en el guion).
  fundido(alVolver) {
    const camara = this.cameras.main;
    camara.fadeOut(600, 0, 0, 0);
    camara.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      camara.fadeIn(600, 0, 0, 0);
      alVolver();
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
