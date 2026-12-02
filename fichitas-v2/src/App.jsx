import { useEffect, useState } from "react";
import PantallaInicio from "./ui/PantallaInicio.jsx";
import PuertaPadres from "./ui/PuertaPadres.jsx";
import JuegoGranja from "./game/JuegoGranja.jsx";
import { desbloquearAudio, reproducirVoz } from "./game/voz.js";
import { leerConstruidas, guardarConstruidas } from "./game/guardado.js";
import inicio from "./data/inicio.json";

// Progreso de un mundo a partir de sus piezas terminadas.
function resumen(m, piezas) {
  return {
    construidas: piezas.length,
    // Una estrella por cada tercio del mundo completado.
    estrellas: Math.floor((piezas.length / m.totalPiezas) * m.estrellasTotal),
    piezas,
  };
}

export default function App() {
  const [pantalla, setPantalla] = useState("inicio");
  const [padresAbierto, setPadresAbierto] = useState(false);
  // El progreso se lee del dispositivo y se guarda en cada cambio.
  const [progreso, setProgreso] = useState(() =>
    Object.fromEntries(inicio.mundos.map((m) => [m.id, resumen(m, leerConstruidas(m.id))])),
  );

  // iPhone solo deja sonar audio después de un toque: se desbloquea con el primero.
  useEffect(() => {
    window.addEventListener("pointerdown", desbloquearAudio, { once: true });
    return () => window.removeEventListener("pointerdown", desbloquearAudio);
  }, []);

  function alProgresar(mundoId, p) {
    const m = inicio.mundos.find((x) => x.id === mundoId);
    guardarConstruidas(mundoId, p.piezas);
    setProgreso((prev) => ({ ...prev, [mundoId]: resumen(m, p.piezas) }));
  }

  function onAccion(accion) {
    switch (accion) {
      case "repetir_voz":
        reproducirVoz(inicio.personaje.voz);
        break;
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
