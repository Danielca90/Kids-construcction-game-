import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Volume2, Play, BookmarkCheck, House } from "lucide-react";
import { Titulo } from "./Shell.jsx";
import { R } from "./datos.js";
import { decir, callar, repetirUltimo } from "../game/voz.js";
import { EventBus } from "../game/EventBus.js";
import mundo from "../data/mundos/granja.json";

const tractor = mundo.piezas.find((p) => p.id === "tractor");

// Piezas de la bandeja. "hueco" dice dónde encaja sobre la silueta (en % de la imagen); la rampa no encaja: es un distractor.
const PIEZAS = [
  { id: "rueda", src: `${R}/rueda.png`, hueco: { x: 27, y: 68, ancho: 36 } },
  { id: "ladrillo", src: `${R}/ladrillo.png`, hueco: { x: 74, y: 30, ancho: 28 } },
  { id: "rampa", src: `${R}/rampa.png`, hueco: null },
];

// "Construir.": tablero cuadriculado con la silueta, bandeja de piezas y pausa.
export default function Construir({ onTerminar, onSalir }) {
  const [puestas, setPuestas] = useState([]);
  const [arrastre, setArrastre] = useState(null); // { id, x, y, dx, dy, ancho }
  const [rebote, setRebote] = useState(null);
  const [pausa, setPausa] = useState(false);
  const [terminado, setTerminado] = useState(false);
  const [frase, setFrase] = useState("");
  const silueta = useRef(null);
  const huecos = useRef({});

  useEffect(() => {
    const onFrase = (f) => setFrase(f.texto);
    EventBus.on("peca:dice", onFrase);
    decir([{ voz: tractor.voces.inicio }]);
    return () => {
      EventBus.off("peca:dice", onFrase);
      callar();
    };
  }, []);

  const piezasCorrectas = PIEZAS.filter((p) => p.hueco);

  function empezar(e, pieza) {
    if (puestas.includes(pieza.id) || terminado) return;
    const r = e.currentTarget.querySelector("img").getBoundingClientRect();
    e.currentTarget.setPointerCapture(e.pointerId);
    setArrastre({ id: pieza.id, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, ancho: r.width });
  }
  function mover(e) {
    if (arrastre) setArrastre({ ...arrastre, x: e.clientX, y: e.clientY });
  }
  function soltar(e) {
    if (!arrastre) return;
    const pieza = PIEZAS.find((p) => p.id === arrastre.id);
    const hueco = huecos.current[pieza.id];
    let encaja = false;
    if (pieza.hueco && hueco) {
      const h = hueco.getBoundingClientRect();
      encaja = Math.hypot(h.left + h.width / 2 - e.clientX, h.top + h.height / 2 - e.clientY) < Math.max(70, h.width * 0.8);
    }
    setArrastre(null);
    if (encaja) {
      const nuevas = [...puestas, pieza.id];
      setPuestas(nuevas);
      if (nuevas.length === piezasCorrectas.length) {
        setTerminado(true);
        decir([{ voz: tractor.voces.celebracion }]).then(() => setTimeout(onTerminar, 600));
      }
    } else {
      setRebote(pieza.id);
      setTimeout(() => setRebote(null), 450);
      decir([{ voz: tractor.voces.pista }]);
    }
  }

  return (
    <div className="flex h-full flex-col gap-4 bg-crema px-5 py-5 font-fichitas text-tinta md:px-10 md:py-7">
      <header className="flex items-center justify-between border-b border-linea pb-3">
        <div className="flex items-center gap-2">
          <img src={`${R}/logo.png`} alt="" className="h-7 w-auto" />
          <span className="text-2xl font-extrabold tracking-tight">Fichitas</span>
        </div>
        <button onClick={() => setPausa(true)} aria-label="Pausa" className="grid h-12 w-12 place-items-center rounded-full active:scale-95">
          <ArrowLeft size={32} />
        </button>
      </header>

      <Titulo>Construir</Titulo>

      {/* Tablero */}
      <section
        className="relative grid min-h-0 flex-1 place-items-center overflow-hidden rounded-[2rem] border border-linea bg-[#efebe4]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(0,0,0,.05) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,.05) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      >
        <span className="absolute left-5 top-5 rounded-xl bg-white/80 px-4 py-2 text-lg font-bold">Tractor</span>

        <div ref={silueta} className="relative w-[min(60%,26rem)]">
          <img
            src={`${R}/tractor.png`}
            alt="Tractor"
            className={`w-full transition duration-700 ${terminado ? "scale-105" : "opacity-25 grayscale"}`}
          />
          {!terminado &&
            piezasCorrectas.map((p) => {
              const puesta = puestas.includes(p.id);
              return (
                <div
                  key={p.id}
                  ref={(el) => (huecos.current[p.id] = el)}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-2xl ${puesta ? "" : "border-[3px] border-dashed border-naranja/70 bg-white/40"}`}
                  style={{ left: `${p.hueco.x}%`, top: `${p.hueco.y}%`, width: `${p.hueco.ancho}%`, aspectRatio: "1" }}
                >
                  {puesta && <img src={p.src} alt="" className="h-full w-full animate-[encaja_.3s_ease-out] object-contain" />}
                </div>
              );
            })}
        </div>

        {/* Peca y su voz */}
        <div className="absolute bottom-4 left-4 flex flex-col items-start gap-2">
          {frase && (
            <p className="hidden max-w-[15rem] rounded-2xl rounded-bl-sm bg-white px-4 py-3 text-base font-bold shadow-md sm:block">{frase}</p>
          )}
          <div className="flex items-end gap-3">
            <img src={`${R}/peca.png`} alt="Peca" className="w-24 md:w-28" />
            <button
              onClick={() => repetirUltimo()}
              aria-label="Repetir"
              className="mb-3 grid h-12 w-12 place-items-center rounded-full bg-white shadow-md active:scale-95"
            >
              <Volume2 size={24} />
            </button>
          </div>
        </div>
      </section>

      {/* Bandeja */}
      <section className="grid grid-cols-3 gap-4">
        {PIEZAS.map((p) => {
          const puesta = puestas.includes(p.id);
          const moviendo = arrastre?.id === p.id;
          return (
            <button
              key={p.id}
              onPointerDown={(e) => empezar(e, p)}
              onPointerMove={mover}
              onPointerUp={soltar}
              disabled={puesta}
              className={`grid h-28 touch-none place-items-center rounded-3xl border border-linea bg-crema-2 md:h-32 ${
                rebote === p.id ? "animate-[sacude_.4s]" : ""
              } ${puesta ? "opacity-30" : "active:scale-95"}`}
            >
              <img src={p.src} alt={p.id} className={`max-h-20 w-auto md:max-h-24 ${moviendo || puesta ? "opacity-0" : ""}`} draggable={false} />
            </button>
          );
        })}
      </section>

      {/* La pieza que se arrastra, siempre sobre todo lo demás */}
      {arrastre && (
        <img
          src={PIEZAS.find((p) => p.id === arrastre.id).src}
          alt=""
          className="pointer-events-none fixed z-50 drop-shadow-[0_14px_10px_rgba(0,0,0,.3)]"
          style={{ left: arrastre.x - arrastre.dx, top: arrastre.y - arrastre.dy, width: arrastre.ancho * 1.1 }}
        />
      )}

      {/* Pausa */}
      {pausa && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-[#7d756c]/40 p-5 backdrop-blur-[2px]">
          <div className="relative w-full max-w-lg rounded-[2rem] bg-crema-2 p-7 pt-10 text-center shadow-2xl">
            <img src={`${R}/peca.png`} alt="" className="absolute -top-16 left-8 w-24" />
            <h2 className="text-4xl font-extrabold tracking-tight">
              Pausa<span className="text-naranja">.</span>
            </h2>
            <p className="mt-2 flex items-center justify-center gap-2 text-lg font-semibold">
              <BookmarkCheck size={24} className="text-verde" /> Tu tractor está guardado
            </p>
            <div className="mt-6 grid grid-cols-2 gap-4">
              <button onClick={() => setPausa(false)} className="flex flex-col items-center gap-3 rounded-3xl bg-naranja-suave px-4 py-6 text-lg font-bold active:scale-95">
                <Play size={44} fill="currentColor" />
                Seguir jugando
              </button>
              <button onClick={onSalir} className="flex flex-col items-center gap-3 rounded-3xl border border-linea bg-white px-4 py-6 text-lg font-bold active:scale-95">
                <House size={44} className="fill-naranja text-naranja" />
                Volver a la granja
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes encaja { 0% { transform: scale(1.25); } 100% { transform: scale(1); } }
        @keyframes sacude { 25% { transform: translateX(-8px); } 75% { transform: translateX(8px); } }
      `}</style>
    </div>
  );
}
