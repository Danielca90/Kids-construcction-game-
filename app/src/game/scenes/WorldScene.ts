import Phaser from 'phaser'
export class WorldScene extends Phaser.Scene {
  ready = false
  constructor() { super('world') }
  create() { this.ready = true }
}
