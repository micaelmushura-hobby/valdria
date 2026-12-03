import Phaser from 'phaser';
import './ui/styles.css';
import { createGameConfig } from './config';

const parent = document.getElementById('game');
if (!parent) throw new Error('index.html precisa de <div id="game">');

const game = new Phaser.Game(createGameConfig(parent));

// Facilita inspecionar no console durante o desenvolvimento.
if (import.meta.env.DEV) {
  (window as unknown as { game: Phaser.Game }).game = game;
}
