/**
 * Monta mapas por código e exporta no formato JSON do Tiled (orthogonal, 16×16),
 * que o Phaser carrega com `load.tilemapTiledJSON` e o Tiled abre para edição.
 */
import { TILE, TILES, TILESET_COLUMNS, gidOf, type TileName } from './tiles';

export type Facing = 'up' | 'down' | 'left' | 'right';
type PropValue = string | number | boolean;

export interface BuilderObject {
  type: 'spawn' | 'warp' | 'npc' | 'sign' | 'rest' | 'enemy';
  name?: string;
  x: number;
  y: number;
  props?: Record<string, PropValue>;
}

export interface MapProps {
  regionId: string;
  name: string;
  indoor: boolean;
}

export const TILESET_NAME = 'placeholder';
export const TILESET_IMAGE = '../tilesets/placeholder.png';

export class MapBuilder {
  private readonly cells: TileName[];
  private readonly objects: BuilderObject[] = [];

  constructor(
    readonly width: number,
    readonly height: number,
    base: TileName,
  ) {
    this.cells = Array.from({ length: width * height }, () => base);
  }

  set(x: number, y: number, tile: TileName): this {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) {
      throw new RangeError(`fora do mapa: ${x},${y}`);
    }
    this.cells[y * this.width + x] = tile;
    return this;
  }

  get(x: number, y: number): TileName | undefined {
    return this.cells[y * this.width + x];
  }

  rect(x: number, y: number, w: number, h: number, tile: TileName): this {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) this.set(i, j, tile);
    return this;
  }

  /** Coloca vários tiles a partir de uma lista de coordenadas. */
  points(points: readonly (readonly [number, number])[], tile: TileName): this {
    for (const [x, y] of points) this.set(x, y, tile);
    return this;
  }

  /**
   * Casa vista de cima: `roofRows` linhas de telhado e uma linha de parede com
   * janelas e porta. `door` é a coluna relativa da porta.
   */
  house(opts: {
    x: number;
    y: number;
    w: number;
    roofRows: number;
    door: number;
    doorTile?: TileName;
    windows?: readonly number[];
    roof?: TileName;
  }): { doorX: number; doorY: number } {
    const { x, y, w, roofRows } = opts;
    this.rect(x, y, w, roofRows, opts.roof ?? 'roof');
    const wallY = y + roofRows;
    this.rect(x, wallY, w, 1, 'wall');
    for (const wx of opts.windows ?? []) this.set(x + wx, wallY, 'window');
    this.set(x + opts.door, wallY, opts.doorTile ?? 'door');
    return { doorX: x + opts.door, doorY: wallY };
  }

  object(obj: BuilderObject): this {
    this.objects.push(obj);
    return this;
  }

  toTiled(props: MapProps): object {
    const rows = Math.ceil(TILES.length / TILESET_COLUMNS);
    const properties = (p: Record<string, PropValue>) =>
      Object.entries(p).map(([name, value]) => ({
        name,
        type:
          typeof value === 'number'
            ? Number.isInteger(value)
              ? 'int'
              : 'float'
            : typeof value === 'boolean'
              ? 'bool'
              : 'string',
        value,
      }));

    return {
      type: 'map',
      version: '1.10',
      tiledversion: '1.11.0',
      orientation: 'orthogonal',
      renderorder: 'right-down',
      infinite: false,
      width: this.width,
      height: this.height,
      tilewidth: TILE,
      tileheight: TILE,
      nextlayerid: 3,
      nextobjectid: this.objects.length + 1,
      properties: properties({ ...props }),
      layers: [
        {
          id: 1,
          name: 'ground',
          type: 'tilelayer',
          x: 0,
          y: 0,
          width: this.width,
          height: this.height,
          opacity: 1,
          visible: true,
          data: this.cells.map(gidOf),
        },
        {
          id: 2,
          name: 'objects',
          type: 'objectgroup',
          draworder: 'topdown',
          x: 0,
          y: 0,
          opacity: 1,
          visible: true,
          objects: this.objects.map((o, i) => ({
            id: i + 1,
            name: o.name ?? '',
            type: o.type,
            x: o.x * TILE,
            y: o.y * TILE,
            width: TILE,
            height: TILE,
            rotation: 0,
            visible: true,
            ...(o.props ? { properties: properties(o.props) } : {}),
          })),
        },
      ],
      tilesets: [
        {
          firstgid: 1,
          name: TILESET_NAME,
          image: TILESET_IMAGE,
          imagewidth: TILESET_COLUMNS * TILE,
          imageheight: rows * TILE,
          tilewidth: TILE,
          tileheight: TILE,
          tilecount: TILES.length,
          columns: TILESET_COLUMNS,
          margin: 0,
          spacing: 0,
          tiles: TILES.map((t, id) => ({
            id,
            properties: [
              { name: 'kind', type: 'string', value: t.name },
              { name: 'collides', type: 'bool', value: t.collides },
            ],
          })),
        },
      ],
    };
  }
}
