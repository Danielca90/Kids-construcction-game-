import Phaser from "phaser";

// Paso 1: escena vacía que demuestra que Phaser monta dentro de React.
export class EscenaVacia extends Phaser.Scene {
  constructor() {
    super("EscenaVacia");
  }

  create() {
    this.titulo = this.add
      .text(0, 0, "Granja Pio Pio\n(pantalla vacía)", {
        fontFamily: "system-ui, sans-serif",
        fontSize: "28px",
        color: "#3b3550",
        align: "center",
      })
      .setOrigin(0.5);

    this.centrar(this.scale.gameSize);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.centrar, this);
  }

  centrar(tamano) {
    this.titulo.setPosition(tamano.width / 2, tamano.height / 2);
  }
}
