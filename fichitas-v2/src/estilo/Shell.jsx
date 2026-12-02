import { House, BookOpen, Users } from "lucide-react";

const R = "/assets/prueba-estilo";

const SECCIONES = [
  { id: "mundos", texto: "Inicio", Icono: House },
  { id: "figuras", texto: "Mis figuras", Icono: BookOpen },
  { id: "papa", texto: "Modo papá", Icono: Users },
];

// Título con el punto naranja del estilo ("Mundos.").
export function Titulo({ children, className = "" }) {
  return (
    <h1 className={`text-4xl font-extrabold tracking-tight text-tinta md:text-5xl ${className}`}>
      {children}
      <span className="text-naranja">.</span>
    </h1>
  );
}

// Marco de la app: barra lateral (tableta) o barra inferior (celular).
export default function Shell({ seccion, onSeccion, children }) {
  return (
    <div className="flex h-full bg-crema font-fichitas text-tinta">
      <aside className="hidden w-64 shrink-0 flex-col border-r border-linea px-6 py-8 md:flex lg:w-72">
        <div className="flex items-center gap-3">
          <img src={`${R}/logo.png`} alt="" className="h-9 w-auto" />
          <span className="text-3xl font-extrabold tracking-tight">Fichitas</span>
        </div>

        <div className="my-auto grid place-items-center py-6">
          <img src={`${R}/peca.png`} alt="Peca" className="w-44 animate-[flotar_3s_ease-in-out_infinite] lg:w-52" />
        </div>

        <nav className="flex flex-col gap-2">
          {SECCIONES.map(({ id, texto, Icono }) => {
            const activa = seccion === id;
            return (
              <button
                key={id}
                onClick={() => onSeccion(id)}
                className={`flex items-center gap-4 rounded-2xl px-4 py-4 text-left text-xl font-bold transition active:scale-[.98] ${
                  activa ? "bg-naranja-suave" : "hover:bg-white/60"
                }`}
              >
                <Icono size={30} strokeWidth={2.2} className={activa ? "fill-naranja text-naranja" : "text-tinta"} />
                {texto}
              </button>
            );
          })}
        </nav>
      </aside>

      <main className="min-w-0 flex-1 overflow-y-auto px-5 pb-28 pt-6 md:px-10 md:pb-10 md:pt-10">{children}</main>

      {/* Celular: barra inferior */}
      <nav className="fixed inset-x-3 bottom-3 flex justify-around rounded-3xl border border-linea bg-crema-2/95 p-2 shadow-lg md:hidden">
        {SECCIONES.map(({ id, texto, Icono }) => {
          const activa = seccion === id;
          return (
            <button
              key={id}
              onClick={() => onSeccion(id)}
              className={`flex flex-1 flex-col items-center gap-1 rounded-2xl py-2 text-sm font-bold ${activa ? "bg-naranja-suave" : ""}`}
            >
              <Icono size={24} className={activa ? "fill-naranja text-naranja" : "text-tinta"} />
              {texto}
            </button>
          );
        })}
      </nav>

      <style>{`@keyframes flotar { 50% { transform: translateY(-8px); } }`}</style>
    </div>
  );
}
