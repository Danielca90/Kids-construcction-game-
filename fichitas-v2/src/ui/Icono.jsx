import { House, Volume2, Users, Play, Lock, Star, Bird, Building2, TreePine, ChevronLeft, ChevronRight } from "lucide-react";

// Mapa de nombres (guardados en los JSON) a iconos SVG de Lucide, de un solo trazo.
const MAPA = {
  casa: House,
  altavoz: Volume2,
  familia: Users,
  jugar: Play,
  bloqueado: Lock,
  estrella: Star,
  ave: Bird,
  ciudad: Building2,
  arbol: TreePine,
  izquierda: ChevronLeft,
  derecha: ChevronRight,
};

export default function Icono({ nombre, size = 28, className = "", relleno = false }) {
  const Componente = MAPA[nombre];
  if (!Componente) return null;
  return (
    <Componente
      size={size}
      strokeWidth={2}
      className={className}
      fill={relleno ? "currentColor" : "none"}
      aria-hidden="true"
    />
  );
}
