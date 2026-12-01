import { useEffect, useRef } from "react";
import Phaser from "phaser";
import { EscenaVacia } from "./EscenaVacia.js";
import Icono from "../ui/Icono.jsx";

// Pantalla de juego: monta Phaser solo cuando el niño entra al mundo.
export default function JuegoGranja({ onVolver }) {
  const contenedor = useRef(null);

  useEffect(() => {
    const juego = new Phaser.Game({
      type: Phaser.AUTO,
      parent: contenedor.current,
      backgroundColor: "#fbf7ef",
      scale: { mode: Phaser.Scale.RESIZE, width: "100%", height: "100%" },
      scene: [EscenaVacia],
    });
    return () => juego.destroy(true);
  }, []);

  return (
    <div className="flex h-full flex-col">
      <div className="p-3">
        <button onClick={onVolver} className="rounded-xl bg-white px-4 py-2 shadow">
          <span className="flex items-center gap-2"><Icono nombre="casa" size={20} /> Volver</span>
        </button>
      </div>
      <div ref={contenedor} className="min-h-0 flex-1" />
    </div>
  );
}
