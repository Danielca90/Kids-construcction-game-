import { useRef, useState } from "react";
import { Mic, Volume2, ArrowLeft, Delete } from "lucide-react";
import { Titulo } from "./Shell.jsx";
import { R, FIGURAS } from "./datos.js";
import { TarjetaFigura } from "./MisFiguras.jsx";

// Compuerta para adultos con teclado numérico grande.
function Compuerta({ onAbrir }) {
  const [valor, setValor] = useState("");
  const [error, setError] = useState(false);
  const actual = useRef(""); // el valor real, aunque se toquen dos números muy seguido
  const fijar = (v) => {
    actual.current = v;
    setValor(v);
  };
  const pulsar = (d) => {
    const nuevo = (actual.current + d).slice(0, 2);
    fijar(nuevo);
    setError(false);
    if (nuevo.length === 2) {
      if (nuevo === "12") onAbrir();
      else {
        setError(true);
        setTimeout(() => fijar(""), 500);
      }
    }
  };
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center gap-5 pt-4">
      <Titulo>Modo papá</Titulo>
      <p className="text-center text-lg font-semibold text-tinta-suave">Para entrar, escribe cuánto es 7 + 5</p>
      <div className={`flex h-16 w-32 items-center justify-center rounded-2xl bg-white text-4xl font-extrabold ${error ? "text-naranja" : ""}`}>
        {valor || "–"}
      </div>
      <div className="grid w-full grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
          <button key={d} onClick={() => pulsar(d)} className="h-16 rounded-2xl bg-white text-2xl font-bold shadow-sm active:scale-95">
            {d}
          </button>
        ))}
        <span />
        <button onClick={() => pulsar("0")} className="h-16 rounded-2xl bg-white text-2xl font-bold shadow-sm active:scale-95">
          0
        </button>
        <button onClick={() => fijar("")} aria-label="Borrar" className="grid h-16 place-items-center rounded-2xl bg-white shadow-sm active:scale-95">
          <Delete size={26} />
        </button>
      </div>
    </div>
  );
}

function Interruptor({ activo, onCambio, etiqueta }) {
  return (
    <button
      role="switch"
      aria-checked={activo}
      aria-label={etiqueta}
      onClick={() => onCambio(!activo)}
      className={`relative h-10 w-[4.5rem] rounded-full transition ${activo ? "bg-naranja" : "bg-linea"}`}
    >
      <span className={`absolute top-1 h-8 w-8 rounded-full bg-white shadow transition-all ${activo ? "left-9" : "left-1"}`} />
    </button>
  );
}

// "Modo papá.": progreso, voz y sonido, figuras construidas.
export default function ModoPapa({ hechas, idioma, onIdioma, sonidos, onSonidos, onVolver }) {
  const [abierto, setAbierto] = useState(false);
  if (!abierto) return <Compuerta onAbrir={() => setAbierto(true)} />;

  const porcentaje = (hechas.length / FIGURAS.length) * 100;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <Titulo>Modo papá</Titulo>

      <section className="flex flex-col gap-5 rounded-[2rem] bg-crema-2 p-5 shadow-[0_8px_30px_rgba(80,60,40,.06)] sm:flex-row sm:items-center">
        <img src={`${R}/granja.png`} alt="" className="w-full rounded-3xl sm:w-1/2" />
        <div className="flex flex-1 flex-col gap-3">
          <h2 className="text-3xl font-extrabold tracking-tight">Granja Pío Pío</h2>
          <p className="text-xl font-semibold">
            {hechas.length} de {FIGURAS.length} figuras construidas
          </p>
          <div className="h-3 w-full overflow-hidden rounded-full bg-linea">
            <div className="h-full rounded-full bg-verde transition-all" style={{ width: `${porcentaje}%` }} />
          </div>
        </div>
      </section>

      <h2 className="text-3xl font-extrabold tracking-tight">Voz y sonido</h2>
      <section className="divide-y divide-linea rounded-[2rem] bg-crema-2 px-5 shadow-[0_8px_30px_rgba(80,60,40,.06)]">
        <div className="flex flex-wrap items-center gap-4 py-5">
          <Mic size={28} />
          <span className="flex-1 text-xl font-bold">Idioma de Peca</span>
          <div className="flex rounded-full border border-linea bg-crema p-1">
            {[
              ["es", "Español"],
              ["en", "Inglés"],
            ].map(([id, texto]) => (
              <button
                key={id}
                onClick={() => onIdioma(id)}
                className={`rounded-full px-5 py-2 text-lg font-bold transition ${idioma === id ? "bg-naranja text-white" : "text-tinta"}`}
              >
                {texto}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-4 py-5">
          <Volume2 size={28} />
          <span className="flex-1 text-xl font-bold">Sonidos de la granja</span>
          <Interruptor activo={sonidos} onCambio={onSonidos} etiqueta="Sonidos de la granja" />
        </div>
      </section>

      <h2 className="text-3xl font-extrabold tracking-tight">Figuras construidas</h2>
      <section className="grid grid-cols-2 gap-5 rounded-[2rem] bg-crema-2 p-5 sm:grid-cols-3">
        {FIGURAS.filter((f) => hechas.includes(f.id)).map((f) => (
          <TarjetaFigura key={f.id} figura={f} hecha />
        ))}
        {hechas.length === 0 && <p className="col-span-full text-lg font-semibold text-tinta-suave">Todavía no hay figuras construidas.</p>}
      </section>

      <button
        onClick={onVolver}
        className="flex items-center gap-3 self-end rounded-full border-2 border-naranja px-6 py-3 text-xl font-bold active:scale-95"
      >
        <ArrowLeft size={26} className="text-naranja" />
        Volver al juego
      </button>
    </div>
  );
}
