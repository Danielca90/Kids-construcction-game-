import Phaser from 'phaser'
export class FreeScene extends Phaser.Scene {
  ready = false
  constructor() { super('free') }
  create() { this.ready = true }
}
