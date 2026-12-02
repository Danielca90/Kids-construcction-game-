import { useEffect, useRef, useState } from "react";
import Phaser from "phaser";
import { EscenaGranja } from "./EscenaGranja.js";
import { EscenaArmado } from "./EscenaArmado.js";
import { EventBus } from "./EventBus.js";
import { callar, decir } from "./voz.js";
import Icono from "../ui/Icono.jsx";
import { AvatarPeca, AvatarRomeo } from "../ui/Avatares.jsx";
import mundo from "../data/mundos/granja.json";

const NOMBRES = { peca: "Peca", romeo: "Romeo" };

// Pantalla de juego: el mundo en Phaser a pantalla completa y, encima, la capa de
// React con la barra (volver, progreso, repetir), flechas y la burbuja de quien habla.
export default function JuegoGranja({ construidas = [], onProgreso, onVolver }) {
  const contenedor = useRef(null);
  const alProgresar = useRef(onProgreso);
  alProgresar.current = onProgreso;

  const [progreso, setProgreso] = useState({ construidas: construidas.length, total: mundo.piezas.length });
  const [frase, setFrase] = useState(null);
  const [bordes, setBordes] = useState({ izq: true, der: true });
  // Mientras se arma una pieza: { activo, nombre, colocadas, total }.
  const [armado, setArmado] = useState({ activo: false });

  useEffect(() => {
    const onP = (p) => {
      setProgreso(p);
      alProgresar.current?.(p);
    };
    EventBus.on("progreso:actualizado", onP);
    EventBus.on("peca:dice", setFrase);
    EventBus.on("camara:bordes", setBordes);
    EventBus.on("armado:estado", setArmado);

    // Pantallas Retina: el lienzo se dibuja a la densidad real (hasta 2×) y se muestra
    // reducido con zoom, para que las fichas y el fondo se vean nítidos.
    // Phaser 4 no lo hace solo; las escenas leen la densidad en registry "dpr".
    const el = contenedor.current;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const medir = () => [Math.max(1, Math.round(el.clientWidth * dpr)), Math.max(1, Math.round(el.clientHeight * dpr))];
    const [ancho, alto] = medir();
    const juego = new Phaser.Game({
      type: Phaser.AUTO,
      parent: el,
      backgroundColor: "#BEE3F8",
      scale: { mode: Phaser.Scale.NONE, width: ancho, height: alto, zoom: 1 / dpr },
    });
    juego.registry.set("dpr", dpr);
    juego.scene.add("granja", EscenaGranja, true, { construidas });
    juego.scene.add("armado", EscenaArmado, false);
    if (import.meta.env.DEV) window.__juego = juego; // para pruebas en el navegador

    const observador = new ResizeObserver(() => {
      const [w, h] = medir();
      if (w !== juego.scale.width || h !== juego.scale.height) juego.scale.resize(w, h);
    });
    observador.observe(el);

    return () => {
      observador.disconnect();
      EventBus.off("progreso:actualizado", onP);
      EventBus.off("peca:dice", setFrase);
      EventBus.off("camara:bordes", setBordes);
      EventBus.off("armado:estado", setArmado);
      juego.destroy(true);
    };
    // Solo al montar: el estado inicial de piezas se pasa una vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function volver() {
    // Dentro del armado, volver lleva al mundo (el avance queda guardado).
    if (armado.activo) {
      EventBus.emit("armado:salir");
      return;
    }
    // "Aquí se queda. Hasta luego." o, con el mundo completo, la despedida del tractor.
    const completo = progreso.construidas === progreso.total;
    callar();
    decir(completo ? mundo.escenas.despedida : mundo.escenas.salir);
    onVolver();
  }

  return (
    <div className="relative h-full overflow-hidden">
      <div ref={contenedor} className="absolute inset-0" />

      <div className="pointer-events-none absolute inset-x-3 top-3 flex items-center justify-between gap-2">
        <button
          onClick={volver}
          className="pointer-events-auto flex h-12 items-center gap-2 rounded-2xl bg-white/90 px-4 text-[#2D3748] shadow-md active:scale-95"
        >
          <Icono nombre={armado.activo ? "izquierda" : "casa"} size={22} />
          <span className="hidden sm:inline">{armado.activo ? "Granja" : "Volver"}</span>
        </button>

        <div className="pointer-events-auto flex items-center gap-2 rounded-2xl bg-white/90 py-1 pl-4 pr-1 shadow-md">
          {armado.activo ? (
            // Avance del armado: una barra que se llena ficha a ficha.
            <div className="flex items-center gap-3" aria-label={`${armado.colocadas} de ${armado.total} fichas`}>
              <span className="text-base font-bold capitalize text-[#2D3748]">{armado.nombre}</span>
              <div className="h-3.5 w-28 overflow-hidden rounded-full bg-[#E9E3F7] sm:w-40">
                <div
                  className="h-full rounded-full bg-[#6B46C1] transition-[width] duration-300"
                  style={{ width: `${(armado.colocadas / armado.total) * 100}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="flex gap-1.5" aria-label={`${progreso.construidas} de ${progreso.total} piezas`}>
              {Array.from({ length: progreso.total }, (_, i) => (
                <span
                  key={i}
                  className={`h-3.5 w-3.5 rounded-full border-2 border-[#6B46C1] ${i < progreso.construidas ? "bg-[#6B46C1]" : ""}`}
                />
              ))}
            </div>
          )}
          <button
            aria-label="Repetir"
            onClick={() => EventBus.emit("voz:repetir")}
            className="grid h-10 w-10 place-items-center rounded-xl text-[#6B46C1] active:scale-95"
          >
            <Icono nombre="altavoz" size={24} />
          </button>
        </div>
      </div>

      {/* Flechas para recorrer el mundo, para quien aún no domina el arrastre */}
      {!armado.activo && !bordes.izq && (
        <button
          aria-label="Ver a la izquierda"
          onClick={() => EventBus.emit("camara:mover", -1)}
          className="absolute left-3 top-1/2 grid h-14 w-14 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-[#6B46C1] shadow-md active:scale-95"
        >
          <Icono nombre="izquierda" size={32} />
        </button>
      )}
      {!armado.activo && !bordes.der && (
        <button
          aria-label="Ver a la derecha"
          onClick={() => EventBus.emit("camara:mover", 1)}
          className="absolute right-3 top-1/2 grid h-14 w-14 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-[#6B46C1] shadow-md active:scale-95"
        >
          <Icono nombre="derecha" size={32} />
        </button>
      )}

      {frase && (
        <div
          className={`pointer-events-none absolute inset-x-3 flex items-center gap-3 rounded-2xl bg-white/95 p-3 shadow-lg md:right-auto md:max-w-md ${
            // En el armado la bandeja ocupa la parte de abajo: la burbuja sube.
            armado.activo ? "top-[4.5rem] md:left-3" : "bottom-3"
          }`}
        >
          <div className="shrink-0">
            {frase.hablante === "romeo" ? <AvatarRomeo size={56} /> : <AvatarPeca size={56} />}
          </div>
          <div>
            <p className="text-sm font-bold text-[#6B46C1]">{NOMBRES[frase.hablante] ?? "Peca"}</p>
            <p className="text-lg font-semibold leading-snug text-[#2D3748]">{frase.texto}</p>
          </div>
        </div>
      )}
    </div>
  );
}
