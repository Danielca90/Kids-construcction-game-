import { useEffect, useState } from "react";
import Shell from "./estilo/Shell.jsx";
import PantallaMundos from "./estilo/PantallaMundos.jsx";
import MisFiguras from "./estilo/MisFiguras.jsx";
import ModoPapa from "./estilo/ModoPapa.jsx";
import Construir from "./estilo/Construir.jsx";
import JuegoGranja from "./game/JuegoGranja.jsx";
import { CONSTRUIBLES } from "./estilo/datos.js";
import { desbloquearAudio, setIdioma } from "./game/voz.js";

// Prueba del estilo de GPT (rama propuestas-interfaz).
export default function App() {
  const [pantalla, setPantalla] = useState("menu"); // menu | juego | construir
  const [seccion, setSeccion] = useState("mundos"); // mundos | figuras | papa
  const [hechas, setHechas] = useState([]); // ids de figuras construidas (en memoria por ahora)
  const [idioma, setIdiomaUI] = useState("es");
  const [sonidos, setSonidos] = useState(true);

  // iPhone solo deja sonar audio después de un toque: se desbloquea con el primero.
  useEffect(() => {
    window.addEventListener("pointerdown", desbloquearAudio, { once: true });
    return () => window.removeEventListener("pointerdown", desbloquearAudio);
  }, []);

  function cambiarIdioma(nuevo) {
    setIdiomaUI(nuevo);
    setIdioma(nuevo);
  }

  // "Seguir con…": abre el modo construir si esa figura ya lo tiene; si no, el mundo.
  function seguirCon(id) {
    setPantalla(CONSTRUIBLES.has(id) ? "construir" : "juego");
  }

  if (pantalla === "juego") {
    return <JuegoGranja construidas={hechas} onProgreso={(p) => setHechas(p.piezas)} onVolver={() => setPantalla("menu")} />;
  }

  if (pantalla === "construir") {
    return (
      <Construir
        onTerminar={() => {
          setHechas((h) => (h.includes("tractor") ? h : [...h, "tractor"]));
          setPantalla("menu");
          setSeccion("figuras");
        }}
        onSalir={() => setPantalla("menu")}
      />
    );
  }

  return (
    <Shell seccion={seccion} onSeccion={setSeccion}>
      {seccion === "mundos" && <PantallaMundos hechas={hechas} onJugar={() => setPantalla("juego")} onSeguir={seguirCon} />}
      {seccion === "figuras" && <MisFiguras hechas={hechas} />}
      {seccion === "papa" && (
        <ModoPapa
          hechas={hechas}
          idioma={idioma}
          onIdioma={cambiarIdioma}
          sonidos={sonidos}
          onSonidos={setSonidos}
          onVolver={() => setSeccion("mundos")}
        />
      )}
    </Shell>
  );
}
