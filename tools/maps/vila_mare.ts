/**
 * Vila Maré (provisória, Marco 2): casa da avó, mercadinho, igrejinha, praça com
 * fogueira, casa do Zeca, cais, farol, praia e mar. Hub inicial (docs/05 §2).
 */
import { MapBuilder } from './MapBuilder';

export const ID = 'vila_mare';
const W = 44;
const H = 28;

export function build(): object {
  const m = new MapBuilder(W, H, 'grass');

  // Variação da grama e flores (posições fixas: o mapa é determinístico).
  m.points(
    [
      [3, 2],
      [14, 6],
      [24, 9],
      [8, 14],
      [30, 15],
      [38, 6],
      [26, 4],
      [12, 12],
      [34, 11],
      [19, 17],
      [41, 15],
      [5, 10],
    ],
    'grass2',
  );
  m.points(
    [
      [8, 7],
      [13, 6],
      [26, 7],
      [35, 6],
      [23, 16],
      [16, 16],
      [30, 12],
      [4, 9],
      [2, 6],
    ],
    'flowers',
  );

  // Mata ao norte e nas laterais.
  m.rect(0, 0, W, 1, 'tree');
  m.points(
    [
      [1, 1],
      [2, 1],
      [11, 1],
      [12, 1],
      [24, 1],
      [25, 1],
      [37, 1],
      [38, 1],
      [39, 1],
      [40, 1],
      [41, 1],
      [42, 1],
    ],
    'tree',
  );
  m.rect(0, 0, 1, 18, 'tree');
  m.rect(W - 1, 0, 1, 7, 'tree');
  m.rect(W - 1, 10, 1, 8, 'tree');
  m.points(
    [
      [13, 10],
      [14, 15],
      [27, 11],
      [28, 16],
      [33, 10],
      [40, 12],
      [9, 10],
      [12, 2],
      [39, 3],
      [40, 4],
      [24, 2],
      [2, 9],
    ],
    'tree',
  );

  // Praia e mar.
  m.rect(0, 18, W, 4, 'sand');
  m.rect(0, 22, W, H - 22, 'water');
  m.points(
    [
      [30, 22],
      [31, 22],
      [32, 22],
      [41, 22],
      [42, 22],
      [43, 22],
    ],
    'sand',
  );

  // Caminhos.
  m.rect(1, 8, W - 2, 1, 'path');
  m.rect(6, 6, 1, 2, 'path');
  m.rect(18, 6, 1, 2, 'path');
  m.rect(31, 6, 1, 2, 'path');
  m.rect(11, 9, 1, 9, 'path');
  m.rect(17, 10, 9, 6, 'path'); // praça
  m.set(21, 12, 'campfire');

  // Casas.
  const avo = m.house({ x: 3, y: 3, w: 7, roofRows: 2, door: 3, windows: [1, 5] });
  const mercado = m.house({
    x: 15,
    y: 3,
    w: 8,
    roofRows: 2,
    door: 3,
    doorTile: 'door_closed',
    windows: [1, 6],
  });
  const igreja = m.house({
    x: 28,
    y: 2,
    w: 7,
    roofRows: 3,
    door: 3,
    doorTile: 'door_closed',
    windows: [1, 5],
    roof: 'roof_blue',
  });
  const zeca = m.house({
    x: 2,
    y: 14,
    w: 6,
    roofRows: 2,
    door: 2,
    doorTile: 'door_closed',
    windows: [4],
  });

  // Farol.
  m.set(37, 13, 'lighthouse_red')
    .set(37, 14, 'lighthouse')
    .set(37, 15, 'lighthouse_red')
    .set(36, 14, 'lighthouse')
    .set(38, 14, 'lighthouse')
    .set(36, 15, 'lighthouse_red')
    .set(38, 15, 'lighthouse_red')
    .set(36, 16, 'lighthouse')
    .set(38, 16, 'lighthouse')
    .set(37, 16, 'door_closed');
  m.points(
    [
      [35, 17],
      [39, 17],
      [40, 18],
      [34, 19],
      [39, 20],
    ],
    'rock',
  );

  // Cais e barcos.
  m.rect(10, 20, 2, H - 20, 'pier');
  m.points(
    [
      [7, 24],
      [15, 25],
      [4, 26],
    ],
    'boat',
  );

  // Estrada das Salinas (leste): ponte caída, cerca.
  m.rect(W - 2, 7, 2, 3, 'fence');

  // Objetos.
  m.object({ type: 'spawn', name: 'default', x: 6, y: 9, props: { facing: 'down' } });
  m.object({
    type: 'spawn',
    name: 'from_casa',
    x: avo.doorX,
    y: avo.doorY + 1,
    props: { facing: 'down' },
  });
  m.object({
    type: 'warp',
    x: avo.doorX,
    y: avo.doorY,
    props: { to: 'casa_avo', spawn: 'from_vila' },
  });
  m.object({ type: 'rest', name: 'fogueira', x: 21, y: 12 });
  m.object({
    type: 'sign',
    x: mercado.doorX,
    y: mercado.doorY,
    props: { dialogue: 'placa_mercadinho' },
  });
  m.object({ type: 'sign', x: igreja.doorX, y: igreja.doorY, props: { dialogue: 'placa_igreja' } });
  m.object({ type: 'sign', x: zeca.doorX, y: zeca.doorY, props: { dialogue: 'casa_zeca' } });
  m.object({ type: 'sign', x: 37, y: 16, props: { dialogue: 'farol_porta' } });
  m.object({ type: 'sign', x: W - 2, y: 8, props: { dialogue: 'placa_estrada' } });

  m.object({ type: 'npc', x: 19, y: 6, props: { npc: 'lurdes', facing: 'down' } });
  m.object({ type: 'npc', x: 11, y: 23, props: { npc: 'zeca', facing: 'down' } });
  m.object({ type: 'npc', x: 10, y: 26, props: { npc: 'joca', facing: 'down' } });
  m.object({ type: 'npc', x: 22, y: 14, props: { npc: 'tonho', facing: 'left' } });
  m.object({ type: 'npc', x: 32, y: 7, props: { npc: 'cida', facing: 'down' } });
  m.object({ type: 'npc', x: 37, y: 17, props: { npc: 'amaro', facing: 'down' } });

  m.object({ type: 'npc', x: 12, y: 20, props: { npc: 'pirata', facing: 'down' } });

  // Prólogo: o Pirata desbotado guarda o cais. Bichos desbotados na praia leste.
  m.object({
    type: 'enemy',
    x: 11,
    y: 21,
    props: { enemy: 'pirata_desbotado', level: 1, once: 'prologo.pirata' },
  });
  m.object({ type: 'enemy', x: 22, y: 20, props: { enemy: 'caranguejo_cinza', level: 1 } });
  m.object({ type: 'enemy', x: 28, y: 19, props: { enemy: 'gaivota_desbotada', level: 2 } });
  m.object({
    type: 'enemy',
    x: 31,
    y: 21,
    props: { enemy: 'caranguejo_cinza', level: 2, count: 2 },
  });
  m.object({
    type: 'enemy',
    x: 42,
    y: 20,
    props: { enemy: 'gaivota_desbotada', level: 3, count: 2 },
  });

  return m.toTiled({ regionId: 'vila_mare', name: 'Vila Maré', indoor: false });
}
