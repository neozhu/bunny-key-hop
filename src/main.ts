import Phaser from 'phaser'
import '@fontsource/lilita-one/latin-400.css'
import '@fontsource/nunito/latin-900.css'
import './style.css'
import { GameScene } from './game/scenes/GameScene'

new Phaser.Game({
  type: Phaser.CANVAS,
  parent: 'game',
  width: 960,
  height: 540,
  backgroundColor: '#92def6',
  scale: { mode: Phaser.Scale.NONE },
  input: { keyboard: false },
  audio: { noAudio: true },
  scene: GameScene,
})
