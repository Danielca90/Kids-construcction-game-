import { useState } from "react";
import inicio from "../data/inicio.json";
import { reproducirVoz } from "../game/voz.js";

// Compuerta para adultos: una operación simple. Si se acierta, se muestra el panel.
export default function PuertaPadres({ onCerrar }) {
  const { compuerta, opciones, titulo } = inicio.panelPadres;
  const [respuesta, setRespuesta] = useState("");
  const [desbloqueado, setDesbloqueado] = useState(false);
  const [error, setError] = useState(false);

  function comprobar(e) {
    e.preventDefault();
    if (Number(respuesta) === compuerta.respuesta) {
      setDesbloqueado(true);
      setError(false);
    } else {
      setError(true);
    }
  }

  return (
    <div className="fixed inset-0 grid place-items-center bg-black/40 p-4">
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="mb-4 text-xl font-bold">{titulo}</h2>

        {!desbloqueado ? (
          <form onSubmit={comprobar} className="flex flex-col gap-3">
            <label className="text-lg">
              {compuerta.pregunta}
              <input
                inputMode="numeric"
                value={respuesta}
                onChange={(e) => setRespuesta(e.target.value)}
                onFocus={() => reproducirVoz(compuerta.voz)}
                className="mt-2 w-full rounded-xl border border-gray-300 p-3 text-lg"
              />
            </label>
            {error && <p className="text-red-600">Esa respuesta no es correcta.</p>}
            <div className="flex gap-2">
              <button type="button" onClick={onCerrar} className="flex-1 rounded-xl bg-gray-100 p-3">
                Cerrar
              </button>
              <button type="submit" className="flex-1 rounded-xl bg-[#7850db] p-3 text-white">
                Entrar
              </button>
            </div>
          </form>
        ) : (
          <ul className="flex flex-col gap-2">
            {opciones.map((o) => (
              <li key={o.id}>
                <button className="w-full rounded-xl bg-gray-100 p-3 text-left">{o.texto}</button>
              </li>
            ))}
            <li>
              <button onClick={onCerrar} className="w-full rounded-xl bg-[#7850db] p-3 text-white">
                Cerrar
              </button>
            </li>
          </ul>
        )}
      </div>
    </div>
  );
}
