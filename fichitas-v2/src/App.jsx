import { useState } from "react";
import PantallaInicio from "./ui/PantallaInicio.jsx";
import PuertaPadres from "./ui/PuertaPadres.jsx";
import JuegoGranja from "./game/JuegoGranja.jsx";
import { reproducirVoz } from "./game/voz.js";
import inicio from "./data/inicio.json";

export default function App() {
  const [pantalla, setPantalla] = useState("inicio");
  const [padresAbierto, setPadresAbierto] = useState(false);
  const [progreso] = useState(() =>
    Object.fromEntries(inicio.mundos.map((m) => [m.id, { construidas: 0, estrellas: 0 }])),
  );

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
        <JuegoGranja onVolver={() => setPantalla("inicio")} />
      )}
      {padresAbierto && <PuertaPadres onCerrar={() => setPadresAbierto(false)} />}
    </div>
  );
}
