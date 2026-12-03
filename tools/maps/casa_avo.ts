/** Casa da Vó (interior): cama para descansar, mesa, fogão e a Dona Celeste. */
import { MapBuilder } from './MapBuilder';

export const ID = 'casa_avo';
const W = 12;
const H = 9;

export function build(): object {
  const m = new MapBuilder(W, H, 'floor');
  m.rect(0, 0, W, 2, 'iwall');
  m.rect(0, 0, 1, H, 'iwall');
  m.rect(W - 1, 0, 1, H, 'iwall');
  m.rect(0, H - 1, W, 1, 'iwall');

  m.rect(1, 2, 1, 2, 'bed');
  m.rect(4, 1, 2, 1, 'shelf');
  m.rect(9, 1, 2, 1, 'stove');
  m.rect(7, 4, 2, 1, 'table');
  m.rect(4, 5, 3, 2, 'rug');
  m.set(5, H - 1, 'mat');

  m.object({ type: 'spawn', name: 'default', x: 2, y: 3, props: { facing: 'down' } });
  m.object({ type: 'spawn', name: 'from_vila', x: 5, y: H - 2, props: { facing: 'up' } });
  m.object({ type: 'warp', x: 5, y: H - 1, props: { to: 'vila_mare', spawn: 'from_casa' } });
  m.object({ type: 'rest', name: 'cama', x: 1, y: 3 });
  m.object({ type: 'npc', x: 9, y: 4, props: { npc: 'celeste', facing: 'left' } });

  return m.toTiled({ regionId: 'vila_mare', name: 'Casa da Vó', indoor: true });
}
