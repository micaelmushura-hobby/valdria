import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import dialoguesJson from '../../src/data/dialogues/vila_mare.json';
import newGame from '../../src/data/newgame.json';
import npcsJson from '../../src/data/npcs.json';
import regionsJson from '../../src/data/regions.json';
import {
  findSpawn,
  isBlocked,
  parseTiledMap,
  reachableFrom,
  type WorldMap,
} from '../../src/systems/world/map';
import { ASSETS_DIR, buildAll } from '../../tools/maps/build-maps';

const built = buildAll();
const load = (id: string): WorldMap =>
  parseTiledMap(id, JSON.parse(readFileSync(`${ASSETS_DIR}maps/${id}.json`, 'utf8')));
const mapIds = regionsJson.regions.flatMap((r) => r.maps);

describe('mapas gerados', () => {
  it('os arquivos em public/assets estão atualizados (rode npm run maps)', () => {
    for (const [id, json] of Object.entries(built.maps)) {
      expect(readFileSync(`${ASSETS_DIR}maps/${id}.json`, 'utf8'), id).toBe(json);
    }
    expect(readFileSync(`${ASSETS_DIR}tilesets/placeholder.png`).equals(built.tileset)).toBe(true);
  });

  it('todo mapa de regions.json existe e tem spawn "default" livre', () => {
    for (const id of mapIds) {
      const map = load(id);
      const spawn = findSpawn(map, 'default');
      expect(spawn, id).toBeDefined();
      expect(isBlocked(map, spawn?.x ?? -1, spawn?.y ?? -1), id).toBe(false);
    }
  });

  it('a posição inicial do novo jogo é livre', () => {
    const { mapId, x, y } = newGame.startLocation;
    expect(isBlocked(load(mapId), x, y)).toBe(false);
  });

  it('cada porta leva a um mapa e spawn que existem', () => {
    for (const id of mapIds) {
      for (const warp of load(id).objects.filter((o) => o.type === 'warp')) {
        const target = load(String(warp.props.to));
        expect(
          findSpawn(target, String(warp.props.spawn)),
          `${id} → ${warp.props.to}`,
        ).toBeDefined();
      }
    }
  });

  it('NPCs, placas e descanso referenciam dados existentes', () => {
    const npcIds = new Set(npcsJson.npcs.map((n) => n.id));
    const dialogueIds = new Set(Object.keys(dialoguesJson.dialogues));
    for (const id of mapIds) {
      for (const o of load(id).objects) {
        if (o.type === 'npc')
          expect(npcIds.has(String(o.props.npc)), `${id}: ${o.props.npc}`).toBe(true);
        if (o.type === 'sign') {
          expect(dialogueIds.has(String(o.props.dialogue)), `${id}: ${o.props.dialogue}`).toBe(
            true,
          );
        }
      }
    }
  });

  it('dá para alcançar a porta, os NPCs, placas e descansos a pé', () => {
    for (const id of mapIds) {
      const map = load(id);
      const spawn = findSpawn(map, 'default');
      const reach = reachableFrom(map, spawn?.x ?? 0, spawn?.y ?? 0);
      const near = (x: number, y: number) =>
        [
          [x, y],
          [x + 1, y],
          [x - 1, y],
          [x, y + 1],
          [x, y - 1],
        ].some(([nx = 0, ny = 0]) => reach.has(ny * map.width + nx));
      for (const o of map.objects) {
        if (o.type === 'spawn') continue;
        expect(near(o.x, o.y), `${id}: ${o.type} em ${o.x},${o.y}`).toBe(true);
      }
    }
  });
});
