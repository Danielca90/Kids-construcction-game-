import { Titulo } from "./Shell.jsx";
import { FIGURAS } from "./datos.js";

// Tarjeta de una figura: a color si ya se construyó, en gris si no.
export function TarjetaFigura({ figura, hecha }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="grid aspect-square w-full place-items-center rounded-3xl bg-[#f3eee7] p-4">
        {figura.imagen ? (
          <img
            src={figura.imagen}
            alt=""
            className={`max-h-full w-4/5 object-contain transition ${hecha ? "" : "opacity-40 grayscale"}`}
          />
        ) : (
          <span className={`text-5xl font-extrabold ${hecha ? "text-tinta" : "text-tinta-suave/40"}`}>{figura.nombre[0]}</span>
        )}
      </div>
      <span className={`text-lg font-bold ${hecha ? "" : "text-tinta-suave"}`}>{figura.nombre}</span>
    </div>
  );
}

// "Mis figuras.": la colección del niño, con las que faltan en gris.
export default function MisFiguras({ hechas }) {
  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6">
      <Titulo>Mis figuras</Titulo>
      <p className="text-lg font-semibold text-tinta-suave">
        {hechas.length} de {FIGURAS.length} en la Granja Pío Pío
      </p>
      <div className="grid grid-cols-2 gap-5 sm:grid-cols-3">
        {FIGURAS.map((f) => (
          <TarjetaFigura key={f.id} figura={f} hecha={hechas.includes(f.id)} />
        ))}
      </div>
    </div>
  );
}
