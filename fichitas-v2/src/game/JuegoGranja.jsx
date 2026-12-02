import { useEffect, useRef, useState } from "react";
import Phaser from "phaser";
import { EscenaGranja } from "./EscenaGranja.js";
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

  useEffect(() => {
    const onP = (p) => {
      setProgreso(p);
      alProgresar.current?.(p);
    };
    EventBus.on("progreso:actualizado", onP);
    EventBus.on("peca:dice", setFrase);
    EventBus.on("camara:bordes", setBordes);

    const juego = new Phaser.Game({
      type: Phaser.AUTO,
      parent: contenedor.current,
      backgroundColor: "#BEE3F8",
      scale: { mode: Phaser.Scale.RESIZE, width: "100%", height: "100%" },
    });
    juego.scene.add("granja", EscenaGranja, true, { construidas });

    return () => {
      EventBus.off("progreso:actualizado", onP);
      EventBus.off("peca:dice", setFrase);
      EventBus.off("camara:bordes", setBordes);
      juego.destroy(true);
    };
    // Solo al montar: el estado inicial de piezas se pasa una vez.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function volver() {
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
          <Icono nombre="casa" size={22} />
          <span className="hidden sm:inline">Volver</span>
        </button>

        <div className="pointer-events-auto flex items-center gap-2 rounded-2xl bg-white/90 py-1 pl-4 pr-1 shadow-md">
          <div className="flex gap-1.5" aria-label={`${progreso.construidas} de ${progreso.total} piezas`}>
            {Array.from({ length: progreso.total }, (_, i) => (
              <span
                key={i}
                className={`h-3.5 w-3.5 rounded-full border-2 border-[#6B46C1] ${i < progreso.construidas ? "bg-[#6B46C1]" : ""}`}
              />
            ))}
          </div>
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
      {!bordes.izq && (
        <button
          aria-label="Ver a la izquierda"
          onClick={() => EventBus.emit("camara:mover", -1)}
          className="absolute left-3 top-1/2 grid h-14 w-14 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-[#6B46C1] shadow-md active:scale-95"
        >
          <Icono nombre="izquierda" size={32} />
        </button>
      )}
      {!bordes.der && (
        <button
          aria-label="Ver a la derecha"
          onClick={() => EventBus.emit("camara:mover", 1)}
          className="absolute right-3 top-1/2 grid h-14 w-14 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-[#6B46C1] shadow-md active:scale-95"
        >
          <Icono nombre="derecha" size={32} />
        </button>
      )}

      {frase && (
        <div className="pointer-events-none absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-2xl bg-white/95 p-3 shadow-lg md:right-auto md:max-w-md">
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
