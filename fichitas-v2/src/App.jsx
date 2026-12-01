import { useState } from "react";
import PantallaInicio from "./ui/PantallaInicio.jsx";
import PuertaPadres from "./ui/PuertaPadres.jsx";
import JuegoGranja from "./game/JuegoGranja.jsx";
import { reproducirVoz } from "./game/voz.js";
import inicio from "./data/inicio.json";

export default function App() {
  const [pantalla, setPantalla] = useState("inicio");
  const [padresAbierto, setPadresAbierto] = useState(false);
  // Progreso en memoria por ahora (se pierde al recargar; el guardado viene después).
  const [progreso, setProgreso] = useState(() =>
    Object.fromEntries(inicio.mundos.map((m) => [m.id, { construidas: 0, estrellas: 0, piezas: [] }])),
  );

  function alProgresar(mundoId, p) {
    const total = inicio.mundos.find((m) => m.id === mundoId);
    setProgreso((prev) => ({
      ...prev,
      [mundoId]: {
        construidas: p.construidas,
        // Una estrella por cada tercio del mundo completado.
        estrellas: Math.floor((p.construidas / p.total) * total.estrellasTotal),
        piezas: p.piezas,
      },
    }));
  }

  function onAccion(accion, origen) {
    if (origen?.voz) reproducirVoz(origen.voz);
    switch (accion) {
      case "entrar_mundo":
        setPantalla("granja");
        break;
      case "abrir_padres":
        setPadresAbierto(true);
        break;
      case "ir_inicio":
        setPantalla("inicio");
        break;
      default:
        break;
    }
  }

  return (
    <div className="flex h-full flex-col">
      {pantalla === "inicio" ? (
        <PantallaInicio progreso={progreso} onAccion={onAccion} />
      ) : (
        <JuegoGranja
          construidas={progreso.granja.piezas}
          onProgreso={(p) => alProgresar("granja", p)}
          onVolver={() => setPantalla("inicio")}
        />
      )}
      {padresAbierto && <PuertaPadres onCerrar={() => setPadresAbierto(false)} />}
    </div>
  );
}
