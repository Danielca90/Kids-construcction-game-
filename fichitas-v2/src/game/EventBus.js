import Phaser from "phaser";

// Puente mínimo entre React y Phaser.
// Eventos: "progreso:actualizado" (Phaser → React), "peca:dice" (voz → React),
// "voz:repetir" (React → Phaser).
export const EventBus = new Phaser.Events.EventEmitter();
