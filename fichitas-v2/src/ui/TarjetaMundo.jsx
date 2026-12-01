import Icono from "./Icono.jsx";

// Tarjeta inmersiva (JSON v5): la ilustración ocupa toda la tarjeta, con un
// degradado oscuro abajo y la información en blanco encima.
// Bloqueada: imagen en gris, candado al centro y botón tipo vidrio.
export default function TarjetaMundo({ mundo, progreso, onAccion }) {
  const bloqueado = mundo.estado === "bloqueado";
  const p = progreso ?? { construidas: 0, estrellas: 0 };

  return (
    <article className="relative aspect-[780/400] w-full shrink-0 overflow-hidden rounded-[32px] bg-gradient-to-b from-slate-300 to-slate-500 shadow-[0_12px_32px_rgba(0,0,0,0.06)]">
      <img
        src={mundo.imagen}
        alt=""
        onError={(e) => (e.currentTarget.style.display = "none")}
        className={`absolute inset-0 h-full w-full object-cover ${bloqueado ? "opacity-80 grayscale" : ""}`}
      />

      <div
        className={`absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t to-transparent ${
          bloqueado ? "from-black/70" : "from-black/80"
        }`}
      />

      {bloqueado && (
        <div className="absolute inset-0 grid place-items-center text-white/90 drop-shadow-[0_4px_12px_rgba(0,0,0,0.3)]">
          <Icono nombre="bloqueado" size={80} />
        </div>
      )}

      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-6">
        <div className="flex flex-col gap-2">
          <div className="flex gap-1" aria-label="Estrellas">
            {Array.from({ length: mundo.estrellasTotal }, (_, i) => {
              const llena = !bloqueado && i < p.estrellas;
              return (
                <span key={i} className={llena ? "text-[#F6E05E]" : bloqueado ? "text-white/30" : "text-white/40"}>
                  <Icono nombre="estrella" size={20} relleno />
                </span>
              );
            })}
          </div>

          <h2 className="text-3xl font-bold text-white [text-shadow:0_2px_4px_rgba(0,0,0,0.5)]">{mundo.nombre}</h2>

          <div className="flex flex-wrap gap-2" aria-label="Progreso de piezas">
            {Array.from({ length: mundo.totalPiezas }, (_, i) => (
              <span
                key={i}
                className={`h-4 w-4 rounded-full ${!bloqueado && i < p.construidas ? "bg-white" : "bg-white/30"}`}
              />
            ))}
          </div>
        </div>

        {bloqueado ? (
          <button
            aria-disabled="true"
            className="flex h-16 shrink-0 items-center gap-2 rounded-[20px] border border-white/30 bg-white/20 px-6 text-xl font-bold text-white backdrop-blur-md"
          >
            <Icono nombre="bloqueado" size={22} />
            {mundo.boton.texto}
          </button>
        ) : (
          <button
            onClick={() => onAccion(mundo.boton.accion, mundo)}
            className="flex h-16 shrink-0 items-center gap-3 rounded-[20px] bg-white px-8 text-2xl font-bold text-[#6B46C1] shadow-[0_8px_16px_rgba(0,0,0,0.2)] active:scale-95"
          >
            <Icono nombre={mundo.boton.icono} size={24} relleno />
            {mundo.boton.texto}
          </button>
        )}
      </div>
    </article>
  );
}
