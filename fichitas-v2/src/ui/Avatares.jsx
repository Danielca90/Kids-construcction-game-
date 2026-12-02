// Avatares provisionales en SVG hasta tener las ilustraciones.

// Peca: "una fichita coral con un solo ojo" (guion de la Granja Pío Pío).
export function AvatarPeca({ size = 64 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-label="Peca" role="img">
      <rect x="18" y="8" width="10" height="7" rx="3" fill="#FF9E8F" />
      <rect x="36" y="8" width="10" height="7" rx="3" fill="#FF9E8F" />
      <rect x="8" y="13" width="48" height="40" rx="10" fill="#FF7F6E" />
      <circle cx="32" cy="31" r="11" fill="#FFFFFF" />
      <circle cx="34" cy="32" r="5.5" fill="#2D3748" />
      <circle cx="36" cy="30" r="1.8" fill="#FFFFFF" />
      <path d="M25 45 Q32 49 39 45" stroke="#B8473B" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

// Romeo: provisional, con su sombrero (en el guion se lleva los colores en él).
export function AvatarRomeo({ size = 64 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-label="Romeo" role="img">
      <circle cx="32" cy="38" r="18" fill="#A0AEC0" />
      <rect x="18" y="8" width="28" height="18" rx="4" fill="#4A5568" />
      <rect x="10" y="24" width="44" height="6" rx="3" fill="#2D3748" />
      <circle cx="26" cy="38" r="2.5" fill="#2D3748" />
      <circle cx="38" cy="38" r="2.5" fill="#2D3748" />
      <circle cx="32" cy="45" r="3" fill="#E53E3E" />
    </svg>
  );
}
