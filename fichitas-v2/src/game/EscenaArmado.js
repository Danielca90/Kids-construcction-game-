import Phaser from "phaser";
import { EventBus } from "./EventBus.js";
import { decir, callar, hablando, repetirUltimo, decirIngles } from "./voz.js";
import { guardarArmado } from "./guardado.js";
import { texturaFicha, claveFicha, nombreFicha, PLACA } from "../armado/fichas.js";
import * as sonido from "../armado/sonidos.js";

// Escena de armado: el motor del Fichitas clásico, ahora en Phaser.
//
// - El modelo es una lista de pasos en orden físico (sale de Studio o se escribe a mano).
// - Arriba, el tablero con la silueta de lo que falta; a la derecha (o arriba, en
//   vertical) la figura terminada como referencia; abajo, la bandeja.
// - La bandeja trae como mucho 4 tipos de ficha a la vez (y una de más desde el nivel 4).
// - Se TOCA la ficha correcta y vuela sola a su lugar. Equivocarse bloquea la bandeja
//   un rato, cada vez un poco más, y la ficha que sigue brinca para que el niño la mire.
// - Los modelos largos vienen en sobres: hay que abrir el sobre para seguir.
// - Al poner cada ficha se dice su nombre en inglés ("Red brick!").
//
// Es una instancia aparte del mundo: el mundo se duerme mientras tanto y se despierta
// al salir, con { piezaId, terminada }.

const BLOQUEOS_MS = [0, 1500, 3000, 5000];
const MAX_TIPOS = 4;
const ALTO_BARRA = 84; // espacio arriba para la barra de React
const COLORES_FIESTA = [0xe53e3e, 0xf6e05e, 0x38a169, 0x3182ce, 0x805ad5, 0xed8936];

const mezclar = (lista) => {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

export class EscenaArmado extends Phaser.Scene {
  constructor() {
    super("armado");
  }

  init(d) {
    this.mundoId = d.mundoId;
    this.escenaMundo = d.escenaMundo;
    this.pieza = d.pieza;
    this.modelo = d.modelo;
    this.vocesInicio = d.vocesInicio ?? [];
    this.total = this.modelo.pasos.length;
    this.colocadas = Math.min(d.paso ?? 0, this.total);
    this.errores = 0;
    this.bloqueadaHasta = 0;
    this.ocupado = false;
    this.terminado = false;
    this.salido = false;
    this.tanda = null;
    this.pista = false; // después de un error, la ficha correcta se marca en la bandeja
    this.ayuda = this.modelo.nivel < 4; // en niveles bajos la silueta que sigue late
    // Al retomar un armado, el sobre en curso ya está abierto.
    this.sobreAbierto = this.modelo.sobres.length > 1 && this.colocadas === 0 ? -1 : this.sobreActual();
  }

  // Medida en píxeles de pantalla (CSS) → píxeles del lienzo (Retina dibuja al doble).
  px(v) {
    return v * this.k;
  }

  create() {
    this.k = this.registry.get("dpr") ?? 1;
    this.cameras.main.setBackgroundColor("#EEF3F8");
    this.dibujar();

    const alRedimensionar = () => {
      this.vuelo?.complete();
      this.dibujar();
    };
    const alSalir = () => this.salir(false);
    const alRepetir = () => repetirUltimo();
    this.scale.on(Phaser.Scale.Events.RESIZE, alRedimensionar);
    EventBus.on("armado:salir", alSalir);
    EventBus.on("voz:repetir", alRepetir);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, alRedimensionar);
      EventBus.off("armado:salir", alSalir);
      EventBus.off("voz:repetir", alRepetir);
      window.speechSynthesis?.cancel();
    });

    this.avisarEstado();
    // Primero habla Peca; si el armado empieza con un sobre cerrado, después se pide abrirlo.
    decir(this.vocesInicio).then((ok) => ok && this.esperandoSobre() && this.decirTexto("Open the bag!", true));
  }

  // ---- Sobres y tandas ----
  sobreDe(i) {
    const s = this.modelo.sobres;
    let b = 0;
    while (b + 1 < s.length && s[b + 1] <= i) b++;
    return b;
  }

  finSobre(b) {
    return this.modelo.sobres[b + 1] ?? this.total;
  }

  sobreActual() {
    return this.sobreDe(Math.min(this.colocadas, this.total - 1));
  }

  esperandoSobre() {
    return !this.terminado && this.modelo.sobres.length > 1 && this.sobreAbierto < this.sobreActual();
  }

  // La bandeja muestra los próximos tipos de ficha (hasta 4) del sobre en curso.
  nuevaTanda() {
    const pasos = this.modelo.pasos;
    const fin = this.finSobre(this.sobreActual());
    const claves = [];
    let e = this.colocadas;
    while (e < fin) {
      const k = claveFicha(pasos[e]);
      if (!claves.includes(k)) {
        if (claves.length >= MAX_TIPOS) break;
        claves.push(k);
      }
      e++;
    }
    let extra = null;
    if (this.modelo.nivel >= 4) extra = this.fichaDeMas(new Set(pasos.map(claveFicha)));
    this.tanda = { fin: e, orden: mezclar([...claves, ...(extra ? [claveFicha(extra)] : [])]), extra };
  }

  // Ficha que no pertenece al modelo, para que el niño tenga que mirar.
  fichaDeMas(usadas) {
    const colores = ["#be3445", "#e6ae19", "#3059a1", "#82a83a", "#a26db1", "#49a0b7"];
    for (let i = 0; i < 40; i++) {
      const f = { forma: "ladrillo", w: 1 + Math.floor(Math.random() * 3), h: 3, color: colores[Math.floor(Math.random() * colores.length)] };
      if (!usadas.has(claveFicha(f))) return f;
    }
    return null;
  }

  muestra(clave) {
    const t = this.tanda;
    if (t.extra && claveFicha(t.extra) === clave) return t.extra;
    return this.modelo.pasos.slice(this.colocadas, t.fin).find((p) => claveFicha(p) === clave);
  }

  restantes(clave) {
    const t = this.tanda;
    if (t.extra && claveFicha(t.extra) === clave) return Infinity;
    let n = 0;
    for (let i = this.colocadas; i < t.fin; i++) if (claveFicha(this.modelo.pasos[i]) === clave) n++;
    return n;
  }

  // ---- Distribución en pantalla ----
  calcularDistribucion() {
    const W = this.scale.gameSize.width;
    const H = this.scale.gameSize.height;
    const altoBandeja = Phaser.Math.Clamp(H * 0.24, this.px(104), this.px(170));
    const ancha = W >= this.px(700);
    const zona = { x: this.px(16), y: this.px(ALTO_BARRA), w: W - this.px(32), h: H - this.px(ALTO_BARRA) - altoBandeja - this.px(24) };
    const tamRef = ancha ? Math.min(zona.h * 0.5, W * 0.2, this.px(210)) : Math.min(this.px(104), W * 0.26);
    const tablero = ancha
      ? { x: zona.x, y: zona.y, w: zona.w - tamRef - this.px(16), h: zona.h }
      : { x: zona.x, y: zona.y + tamRef * 0.55, w: zona.w, h: zona.h - tamRef * 0.55 };
    const ref = { x: zona.x + zona.w - tamRef, y: zona.y, tam: tamRef };
    const bandeja = { x: this.px(16), y: H - altoBandeja - this.px(12), w: W - this.px(32), h: altoBandeja };

    const { columnas, filas } = this.modelo;
    const celda = Math.min(tablero.w * 0.9 / (columnas + 0.8), (tablero.h * 0.86) / (filas * PLACA + 0.7), this.px(96));
    const grosorBase = Phaser.Math.Clamp(celda * 0.5, this.px(8), this.px(28));
    const altoModelo = filas * PLACA * celda;
    const arriba = tablero.y + (tablero.h - altoModelo - grosorBase) / 2;
    const izquierda = tablero.x + (tablero.w - columnas * celda) / 2;
    return { W, H, tablero, ref, bandeja, celda, grosorBase, suelo: arriba + altoModelo, izquierda };
  }

  posicion(paso, d = this.d) {
    return { x: d.izquierda + paso.x * d.celda, y: d.suelo - (paso.y + paso.alto) * PLACA * d.celda };
  }

  // ---- Dibujo ----
  dibujar() {
    this.tweens.killAll();
    this.children.removeAll(true);
    this.d = this.calcularDistribucion();
    this.dibujarFondo();
    this.dibujarTablero();
    this.dibujarReferencia();
    this.bandeja = this.add.container(0, 0);
    this.dibujarBandeja();
  }

  dibujarFondo() {
    const { tablero } = this.d;
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 0.6);
    const r = this.px(24);
    const paso = this.px(28);
    const m = this.px(8);
    g.fillRoundedRect(tablero.x, tablero.y, tablero.w, tablero.h, r);
    g.lineStyle(this.px(1), 0x2d3748, 0.05);
    for (let x = tablero.x + paso; x < tablero.x + tablero.w; x += paso) g.lineBetween(x, tablero.y + m, x, tablero.y + tablero.h - m);
    for (let y = tablero.y + paso; y < tablero.y + tablero.h; y += paso) g.lineBetween(tablero.x + m, y, tablero.x + tablero.w - m, y);
  }

  dibujarTablero() {
    const d = this.d;
    const { celda } = d;
    // Placa base verde con sus botones, como en una mesa de Lego.
    const base = this.add.graphics();
    const bx = d.izquierda - celda * 0.4;
    const bw = (this.modelo.columnas + 0.8) * celda;
    base.fillStyle(0x7fb069, 1);
    base.fillRoundedRect(bx, d.suelo, bw, d.grosorBase, Math.min(this.px(8), d.grosorBase / 3));
    base.fillStyle(0x5e8f4c, 1);
    base.fillRect(bx, d.suelo + d.grosorBase * 0.7, bw, d.grosorBase * 0.3);

    this.modeloCont = this.add.container(0, 0);
    this.imagenes = [];
    const finSobre = this.finSobre(this.sobreActual());
    this.modelo.pasos.forEach((paso, i) => {
      const hecha = i < this.colocadas;
      const t = texturaFicha(this, paso, celda, { fantasma: !hecha });
      const { x, y } = this.posicion(paso);
      const img = this.add.image(x, y, t.clave).setOrigin(t.origenX, t.origenY).setScale(t.escala);
      if (!hecha) img.setAlpha(i < finSobre ? 0.45 : 0.15);
      this.modeloCont.add(img);
      this.imagenes.push(img);
    });

    const siguiente = this.imagenes[this.colocadas];
    if (siguiente && !this.esperandoSobre() && (this.ayuda || this.pista)) {
      this.tweens.add({ targets: siguiente, alpha: { from: 0.45, to: 0.9 }, duration: 600, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    }
  }

  // La figura terminada, en pequeño, para que el niño sepa qué está armando.
  dibujarReferencia() {
    const { ref } = this.d;
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1);
    g.fillRoundedRect(ref.x, ref.y, ref.tam, ref.tam, this.px(18));
    g.lineStyle(this.px(2), 0x6b46c1, 0.25);
    g.strokeRoundedRect(ref.x, ref.y, ref.tam, ref.tam, this.px(18));
    const { columnas, filas } = this.modelo;
    const celda = Math.min((ref.tam * 0.8) / columnas, (ref.tam * 0.8) / (filas * PLACA));
    const izquierda = ref.x + (ref.tam - columnas * celda) / 2;
    const suelo = ref.y + (ref.tam + filas * PLACA * celda) / 2;
    for (const paso of this.modelo.pasos) {
      const t = texturaFicha(this, paso, celda);
      const { x, y } = this.posicion(paso, { izquierda, suelo, celda });
      this.add.image(x, y, t.clave).setOrigin(t.origenX, t.origenY).setScale(t.escala);
    }
  }

  dibujarBandeja() {
    const cont = this.bandeja;
    cont.removeAll(true);
    cont.setAlpha(1);
    if (this.terminado) return;
    const { bandeja } = this.d;
    const fondo = this.add.graphics();
    fondo.fillStyle(0xffffff, 0.95);
    fondo.fillRoundedRect(bandeja.x, bandeja.y, bandeja.w, bandeja.h, this.px(24));
    cont.add(fondo);

    if (this.esperandoSobre()) {
      this.dibujarSobre();
      return;
    }
    if (!this.tanda || this.colocadas >= this.tanda.fin) this.nuevaTanda();

    const orden = this.tanda.orden;
    const n = orden.length;
    const hueco = this.px(14);
    const tam = Math.min(bandeja.h - this.px(20), (bandeja.w - hueco * (n + 1)) / n, this.px(150));
    const inicioX = bandeja.x + (bandeja.w - (tam * n + hueco * (n - 1))) / 2;
    const y = bandeja.y + (bandeja.h - tam) / 2;
    const siguiente = claveFicha(this.modelo.pasos[this.colocadas]);
    this.fichasBandeja = new Map();
    // Las fichas grandes se ven más grandes que las chicas (la rueda trasera del tractor
    // frente a la delantera), pero con la diferencia comprimida para que ninguna quede diminuta.
    const altoDe = (m) => (m.forma === "rueda" ? m.w : m.h * PLACA);
    const medida = (m) => Math.max(m.w, altoDe(m));
    const mayor = Math.max(...orden.map((k) => this.muestra(k)).filter(Boolean).map(medida));
    const celdaDe = (m) => Math.min((tam * 0.78) / m.w, (tam * 0.66) / altoDe(m)) * Math.sqrt(medida(m) / mayor);

    orden.forEach((clave, i) => {
      const x = inicioX + i * (tam + hueco);
      const quedan = this.restantes(clave);
      const ficha = this.add.container(x + tam / 2, y + tam / 2);
      const caja = this.add.graphics();
      const marcada = this.pista && clave === siguiente;
      caja.fillStyle(marcada ? 0xf3ecff : 0xf7f9fc, 1);
      caja.fillRoundedRect(-tam / 2, -tam / 2, tam, tam, this.px(18));
      caja.lineStyle(this.px(marcada ? 4 : 2), marcada ? 0x6b46c1 : 0xd7dee8, 1);
      caja.strokeRoundedRect(-tam / 2, -tam / 2, tam, tam, this.px(18));
      ficha.add(caja);

      if (quedan > 0) {
        const m = this.muestra(clave);
        const alto = altoDe(m);
        const celda = celdaDe(m);
        const t = texturaFicha(this, m, celda);
        const img = this.add.image(-(m.w * celda) / 2, -(alto * celda) / 2, t.clave).setOrigin(t.origenX, t.origenY).setScale(t.escala);
        ficha.add(img);
        ficha.setData("img", img);
        if (quedan > 1 && quedan !== Infinity) {
          const txt = this.add.text(tam / 2 - this.px(10), -tam / 2 + this.px(8), `×${quedan}`, {
            fontFamily: "system-ui, sans-serif",
            fontSize: `${Math.round(tam * 0.17)}px`,
            fontStyle: "bold",
            color: "#6B46C1",
          });
          txt.setOrigin(1, 0);
          ficha.add(txt);
        }
        ficha.setSize(tam, tam);
        ficha.setInteractive({ useHandCursor: true });
        ficha.on("pointerdown", () => this.tocarFicha(clave, ficha));
      } else {
        ficha.setAlpha(0.35);
      }
      cont.add(ficha);
      this.fichasBandeja.set(clave, ficha);
    });

    if (this.time.now < this.bloqueadaHasta) cont.setAlpha(0.5);
  }

  dibujarSobre() {
    const { bandeja } = this.d;
    const tam = Math.min(bandeja.h - this.px(24), this.px(130));
    const sobre = this.add.container(bandeja.x + bandeja.w / 2, bandeja.y + bandeja.h / 2);
    const g = this.add.graphics();
    // Bolsita de papel con su borde dentado y el número del sobre.
    g.fillStyle(0xf6e05e, 1);
    g.fillRoundedRect(-tam * 0.42, -tam * 0.4, tam * 0.84, tam * 0.85, this.px(10));
    g.fillStyle(0xecc94b, 1);
    const dientes = [];
    for (let i = 0; i <= 8; i++) dientes.push({ x: -tam * 0.42 + (tam * 0.84 * i) / 8, y: -tam * 0.4 + (i % 2 ? -tam * 0.06 : 0) });
    dientes.push({ x: tam * 0.42, y: -tam * 0.28 }, { x: -tam * 0.42, y: -tam * 0.28 });
    g.fillPoints(dientes, true);
    sobre.add(g);
    const num = this.add.text(0, tam * 0.06, String(this.sobreActual() + 1), {
      fontFamily: "system-ui, sans-serif",
      fontSize: `${Math.round(tam * 0.4)}px`,
      fontStyle: "bold",
      color: "#744210",
    });
    num.setOrigin(0.5);
    sobre.add(num);
    sobre.setSize(tam, tam);
    sobre.setInteractive({ useHandCursor: true });
    sobre.once("pointerdown", () => this.abrirSobre(sobre));
    this.tweens.add({ targets: sobre, angle: { from: -4, to: 4 }, duration: 500, yoyo: true, repeat: -1, ease: "Sine.easeInOut" });
    this.bandeja.add(sobre);
  }

  abrirSobre(sobre) {
    sonido.sonidoSobre();
    this.tweens.killTweensOf(sobre);
    this.tweens.add({
      targets: sobre,
      scale: 1.3,
      alpha: 0,
      duration: 300,
      onComplete: () => {
        this.sobreAbierto = this.sobreActual();
        this.tanda = null;
        this.dibujar();
      },
    });
  }

  // ---- Juego ----
  tocarFicha(clave, ficha) {
    if (this.ocupado || this.terminado || this.time.now < this.bloqueadaHasta) return;
    const objetivo = this.modelo.pasos[this.colocadas];
    if (clave !== claveFicha(objetivo)) {
      this.fallar(ficha);
      return;
    }
    this.errores = 0;
    this.volar(ficha, objetivo);
  }

  fallar(ficha) {
    sonido.sonidoError();
    this.errores = Math.min(this.errores + 1, BLOQUEOS_MS.length - 1);
    this.pista = true;
    const espera = BLOQUEOS_MS[this.errores];
    this.bloqueadaHasta = this.time.now + espera;
    this.decirTexto("Oops! Try again.", true);
    const x0 = ficha.x;
    this.tweens.add({ targets: ficha, x: x0 + this.px(10), duration: 60, yoyo: true, repeat: 3, onComplete: () => (ficha.x = x0) });
    this.time.delayedCall(500, () => !this.terminado && this.dibujarBandeja());
    // La silueta que sigue brinca para que la mire.
    const sig = this.imagenes[this.colocadas];
    if (sig) this.tweens.add({ targets: sig, alpha: 1, y: sig.y - this.d.celda * 0.3, duration: 160, yoyo: true, repeat: 2 });
    this.time.delayedCall(espera + 20, () => !this.terminado && this.dibujarBandeja());
  }

  volar(ficha, objetivo) {
    this.ocupado = true;
    sonido.sonidoVuelo();
    const origen = ficha.getData("img");
    const desde = origen.getWorldTransformMatrix();
    const t = texturaFicha(this, objetivo, this.d.celda);
    const hasta = this.posicion(objetivo);
    const escalaFinal = t.escala;
    const escalaInicial = (origen.scaleX * origen.width) / (this.textures.getFrame(t.clave).width);
    const clon = this.add.image(desde.tx, desde.ty, t.clave).setOrigin(t.origenX, t.origenY).setScale(escalaInicial).setDepth(1000);
    origen.setVisible(false);
    const dx = hasta.x - desde.tx;
    const elevacion = Math.min(this.px(160), Math.abs(dx) * 0.35 + this.px(60));
    const medio = { x: desde.tx + dx * 0.5, y: Math.min(desde.ty, hasta.y) - elevacion };
    this.vuelo = this.tweens.addCounter({
      from: 0,
      to: 1,
      duration: 420,
      ease: "Sine.easeInOut",
      onUpdate: (tw) => {
        const k = tw.getValue();
        const a = (1 - k) * (1 - k);
        const b = 2 * (1 - k) * k;
        const c = k * k;
        clon.setPosition(a * desde.tx + b * medio.x + c * hasta.x, a * desde.ty + b * medio.y + c * hasta.y);
        clon.setScale(escalaInicial + (escalaFinal - escalaInicial) * k);
      },
      onComplete: () => {
        this.vuelo = null;
        clon.destroy();
        this.colocar(objetivo);
      },
    });
  }

  colocar(paso) {
    const i = this.colocadas;
    this.colocadas++;
    this.pista = false;
    sonido.sonidoEncaje();
    guardarArmado(this.mundoId, this.pieza.id, this.modelo.firma, this.colocadas);
    this.avisarEstado();
    this.decirTexto(`${nombreFicha(paso)}!`, true);

    if (this.colocadas >= this.total) {
      this.terminar();
      return;
    }
    if (this.colocadas >= (this.tanda?.fin ?? 0)) this.tanda = null;
    this.dibujar();
    const img = this.imagenes[i];
    this.tweens.add({ targets: img, scaleX: img.scaleX * 1.12, scaleY: img.scaleY * 1.12, duration: 110, yoyo: true });
    const { x, y } = this.posicion(paso);
    this.chispas(x + (paso.w * this.d.celda) / 2, y + paso.alto * PLACA * this.d.celda, paso.color);
    if (this.esperandoSobre()) this.decirTexto("Open the bag!", true);
    this.ocupado = false;
  }

  terminar() {
    this.terminado = true;
    guardarArmado(this.mundoId, this.pieza.id, this.modelo.firma, 0);
    this.dibujar();
    sonido.sonidoFin();
    this.tweens.add({ targets: this.modeloCont, y: -this.d.celda * 0.6, duration: 220, yoyo: true, repeat: 1, ease: "Quad.easeOut" });
    this.fiesta();
    this.time.delayedCall(1700, () => this.salir(true));
  }

  salir(terminada) {
    if (this.salido) return;
    this.salido = true;
    if (!terminada) guardarArmado(this.mundoId, this.pieza.id, this.modelo.firma, this.colocadas);
    callar();
    EventBus.emit("armado:estado", { activo: false });
    this.scene.wake(this.escenaMundo, { piezaId: this.pieza.id, terminada });
    this.scene.stop();
  }

  avisarEstado() {
    EventBus.emit("armado:estado", {
      activo: true,
      nombre: this.pieza.nombre?.es ?? this.pieza.id,
      colocadas: this.colocadas,
      total: this.total,
    });
  }

  // Texto en la burbuja; en inglés también se dice en voz alta si Peca no está hablando.
  decirTexto(texto, enVozAlta = false) {
    EventBus.emit("peca:dice", { texto, hablante: "peca" });
    if (!enVozAlta || hablando()) return;
    if (decirIngles(texto)) return; // audio de ElevenLabs
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(texto);
      u.lang = "en-US";
      u.rate = 0.9;
      u.pitch = 1.2;
      window.speechSynthesis.speak(u);
    } catch {
      // Sin voz del sistema: queda solo el texto.
    }
  }

  // ---- Efectos ----
  chispas(x, y, color) {
    const tinte = parseInt(color.slice(1), 16);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const p = this.add.circle(x, y, Math.max(3, this.d.celda * 0.08), tinte).setDepth(900);
      this.tweens.add({
        targets: p,
        x: x + Math.cos(a) * this.d.celda * 1.2,
        y: y + Math.sin(a) * this.d.celda * 0.6,
        alpha: 0,
        duration: 420,
        ease: "Quad.easeOut",
        onComplete: () => p.destroy(),
      });
    }
  }

  fiesta() {
    const { W, H } = this.d;
    for (let i = 0; i < 60; i++) {
      const p = this.add
        .rectangle(W / 2 + (Math.random() - 0.5) * W * 0.3, H * 0.35, this.px(8), this.px(14), COLORES_FIESTA[i % COLORES_FIESTA.length])
        .setDepth(1000);
      this.tweens.add({
        targets: p,
        x: p.x + (Math.random() - 0.5) * W * 0.9,
        y: H + this.px(40),
        angle: Math.random() * 720,
        duration: 1200 + Math.random() * 600,
        ease: "Quad.easeIn",
        delay: Math.random() * 200,
        onComplete: () => p.destroy(),
      });
    }
  }
}
