import inicio from "../data/inicio.json";
import Icono from "./Icono.jsx";
import TarjetaMundo from "./TarjetaMundo.jsx";
import { AvatarPeca } from "./Avatares.jsx";

// Distribución del boceto: panel izquierdo fijo con el personaje y panel derecho
// con el mundo activo y un espacio para mundos futuros. En vertical se apilan.
export default function PantallaInicio({ progreso, onAccion }) {
  const [inicioBtn, altavozBtn, padresBtn] = inicio.barraSuperior;
  const mundos = inicio.mundos.filter((m) => m.mostrarEnInicio);

  const botonBarra = "grid h-12 w-12 place-items-center rounded-2xl bg-white text-[#2D3748] shadow-md active:scale-95";

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto p-3">
      <nav className="flex items-center justify-between rounded-2xl bg-white/70 px-4 py-2 shadow-sm">
        <button aria-label={inicioBtn.id} onClick={() => onAccion(inicioBtn.accion, inicioBtn)} className={botonBarra}>
          <Icono nombre={inicioBtn.icono} />
        </button>
        <span className="text-lg font-bold text-[#2D3748]">{inicio.titulo}</span>
        <div className="flex gap-2">
          <button aria-label={altavozBtn.id} onClick={() => onAccion(altavozBtn.accion, altavozBtn)} className={botonBarra}>
            <Icono nombre={altavozBtn.icono} />
          </button>
          <button aria-label={padresBtn.id} onClick={() => onAccion(padresBtn.accion, padresBtn)} className={botonBarra}>
            <Icono nombre={padresBtn.icono} />
          </button>
        </div>
      </nav>

      <div className="flex min-h-0 flex-1 flex-col gap-3 md:flex-row">
        {/* Panel izquierdo: personaje fijo */}
        <aside className="flex flex-col items-center justify-center gap-4 rounded-2xl bg-[#fff0e8] p-4 md:w-2/5">
          <div className="grid h-32 w-32 place-items-center rounded-full bg-white shadow-md">
            {/* Avatar provisional en SVG hasta tener la ilustración de Peca */}
            <AvatarPeca size={88} />
          </div>
          <div className="max-w-xs rounded-2xl bg-white p-4 text-center text-lg text-[#2D3748] shadow-md">
            {inicio.personaje.burbuja}
          </div>
          <button
            onClick={() => onAccion("repetir_voz", inicio.personaje)}
            className="flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-base text-[#4A5568] shadow-md active:scale-95"
          >
            <Icono nombre="altavoz" size={20} />
            Repetir
          </button>
        </aside>

        {/* Panel derecho: lista de mundos con scroll (JSON v5) */}
        <main className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto pb-2">
          {mundos.map((m) => (
            <TarjetaMundo key={m.id} mundo={m} progreso={progreso[m.id]} onAccion={onAccion} />
          ))}
        </main>
      </div>
    </div>
  );
}
