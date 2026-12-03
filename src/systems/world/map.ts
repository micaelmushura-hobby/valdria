/**
 * Lê o JSON do Tiled (gerado por tools/maps) num modelo puro: colisão por
 * tile e objetos (spawn, warp, npc, sign, rest). Sem Phaser: testável no Node.
 */
import { isFacing, type Facing } from './grid';

export const MAP_OBJECT_TYPES = ['spawn', 'warp', 'npc', 'sign', 'rest', 'enemy'] as const;
export type MapObjectType = (typeof MAP_OBJECT_TYPES)[number];
export type PropValue = string | number | boolean;

export interface MapObject {
  id: number;
  type: MapObjectType;
  name: string;
  /** Em tiles. */
  x: number;
  y: number;
  props: Readonly<Record<string, PropValue>>;
}

export interface WorldMap {
  id: string;
  width: number;
  height: number;
  tileSize: number;
  regionId: string;
  indoor: boolean;
  /** 1 = tile bloqueado. Índice = y * width + x. */
  blocked: Uint8Array;
  objects: readonly MapObject[];
}

interface TiledProperty {
  name: string;
  value: PropValue;
}
interface TiledJson {
  width: number;
  height: number;
  tilewidth: number;
  properties?: TiledProperty[];
  layers: (
    | { type: 'tilelayer'; name: string; data: number[] }
    | {
        type: 'objectgroup';
        name: string;
        objects: {
          id: number;
          name: string;
          type?: string;
          class?: string;
          x: number;
          y: number;
          properties?: TiledProperty[];
        }[];
      }
  )[];
  tilesets: { firstgid: number; tiles?: { id: number; properties?: TiledProperty[] }[] }[];
}

const propsOf = (list: TiledProperty[] | undefined): Record<string, PropValue> =>
  Object.fromEntries((list ?? []).map((p) => [p.name, p.value]));

export class MapFormatError extends Error {}

export function parseTiledMap(id: string, raw: unknown): WorldMap {
  const json = raw as TiledJson;
  if (!json || !Array.isArray(json.layers) || !Array.isArray(json.tilesets)) {
    throw new MapFormatError(`mapa ${id}: não parece um JSON do Tiled`);
  }
  const { width, height } = json;
  const tileSize = json.tilewidth;

  // gid → colide?
  const collides = new Set<number>();
  for (const ts of json.tilesets) {
    for (const tile of ts.tiles ?? []) {
      if (propsOf(tile.properties).collides === true) collides.add(ts.firstgid + tile.id);
    }
  }

  const blocked = new Uint8Array(width * height);
  const objects: MapObject[] = [];
  for (const layer of json.layers) {
    if (layer.type === 'tilelayer') {
      layer.data.forEach((gid, i) => {
        if (collides.has(gid)) blocked[i] = 1;
      });
    } else if (layer.type === 'objectgroup') {
      for (const o of layer.objects) {
        const type = o.type ?? o.class ?? '';
        if (!(MAP_OBJECT_TYPES as readonly string[]).includes(type)) {
          throw new MapFormatError(`mapa ${id}: objeto ${o.id} com tipo desconhecido "${type}"`);
        }
        objects.push({
          id: o.id,
          type: type as MapObjectType,
          name: o.name,
          x: Math.floor(o.x / tileSize),
          y: Math.floor(o.y / tileSize),
          props: propsOf(o.properties),
        });
      }
    }
  }
  const mapProps = propsOf(json.properties);
  return {
    id,
    width,
    height,
    tileSize,
    regionId: String(mapProps.regionId ?? ''),
    indoor: mapProps.indoor === true,
    blocked,
    objects,
  };
}

export function inBounds(map: WorldMap, x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < map.width && y < map.height;
}

/** Fora do mapa conta como bloqueado. */
export function isBlocked(map: WorldMap, x: number, y: number): boolean {
  return !inBounds(map, x, y) || map.blocked[y * map.width + x] === 1;
}

export function objectsAt(map: WorldMap, x: number, y: number): MapObject[] {
  return map.objects.filter((o) => o.x === x && o.y === y);
}

export interface Spawn {
  x: number;
  y: number;
  facing: Facing;
}

export function findSpawn(map: WorldMap, name: string): Spawn | undefined {
  const o = map.objects.find((obj) => obj.type === 'spawn' && obj.name === name);
  if (!o) return undefined;
  const facing = isFacing(o.props.facing) ? o.props.facing : 'down';
  return { x: o.x, y: o.y, facing };
}

/** Tiles alcançáveis a pé a partir de (x,y) — usado em testes de mapa. */
export function reachableFrom(map: WorldMap, x: number, y: number): Set<number> {
  const seen = new Set<number>();
  if (isBlocked(map, x, y)) return seen;
  const queue = [y * map.width + x];
  seen.add(queue[0] ?? 0);
  while (queue.length) {
    const i = queue.shift() ?? 0;
    const cx = i % map.width;
    const cy = Math.floor(i / map.width);
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const nx = cx + dx;
      const ny = cy + dy;
      const ni = ny * map.width + nx;
      if (!isBlocked(map, nx, ny) && !seen.has(ni)) {
        seen.add(ni);
        queue.push(ni);
      }
    }
  }
  return seen;
}
