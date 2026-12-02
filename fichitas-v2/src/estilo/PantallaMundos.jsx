import { Play, ChevronRight, Lock } from "lucide-react";
import { Titulo } from "./Shell.jsx";
import { R, siguienteFigura } from "./datos.js";

// "Mundos.": tarjeta grande del mundo activo, botón naranja y "Seguir con…".
export default function PantallaMundos({ hechas, onJugar, onSeguir }) {
  const siguiente = siguienteFigura(hechas);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <Titulo>Mundos</Titulo>

      <button onClick={onJugar} className="group overflow-hidden rounded-[2rem] shadow-[0_18px_40px_rgba(80,60,40,.12)] active:scale-[.99]">
        <img src={`${R}/granja.png`} alt="Granja Pío Pío" className="aspect-[2/1] w-full object-cover transition group-hover:scale-[1.02]" />
      </button>

      <div className="flex items-center justify-between gap-4">
        <h2 className="text-3xl font-extrabold tracking-tight md:text-4xl">
          Granja Pío Pío<span className="text-naranja">.</span>
        </h2>
        <button
          onClick={onJugar}
          aria-label="Jugar en la Granja Pío Pío"
          className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-naranja text-white shadow-[0_12px_24px_rgba(242,100,58,.35)] active:scale-95 md:h-24 md:w-24"
        >
          <Play size={40} fill="currentColor" className="ml-1" />
        </button>
      </div>

      {siguiente && (
        <button
          onClick={() => onSeguir(siguiente.id)}
          className="flex items-center gap-4 rounded-2xl bg-verde-suave px-5 py-4 text-left active:scale-[.99]"
        >
          {siguiente.imagen ? (
            <img src={siguiente.imagen} alt="" className="h-14 w-auto" />
          ) : (
            <span className="grid h-14 w-14 place-items-center rounded-xl bg-white/70 text-2xl font-extrabold text-tinta-suave">
              {siguiente.nombre[0]}
            </span>
          )}
          <span className="flex-1 text-xl font-bold">Seguir con {siguiente.conArticulo}</span>
          <ChevronRight size={28} />
        </button>
      )}

      <div className="flex items-center gap-4 rounded-2xl border border-dashed border-linea px-5 py-4 text-tinta-suave">
        <Lock size={22} />
        <span className="text-lg font-semibold">Ciudad · se abre al terminar la granja</span>
      </div>
    </div>
  );
}
