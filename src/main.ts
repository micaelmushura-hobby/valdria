import Phaser from 'phaser';
import './ui/styles.css';
import { createGameConfig } from './config';
import { GameState } from './core/GameState';

const parent = document.getElementById('game');
if (!parent) throw new Error('index.html precisa de <div id="game">');

const game = new Phaser.Game(createGameConfig(parent));

// Facilita inspecionar no console durante o desenvolvimento.
if (import.meta.env.DEV) {
  Object.assign(window, { game, GameState });
}
