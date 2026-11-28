export type Unit = 'm' | 'cm' | 'mm';
export type MatCat =
  | 'wood' | 'woodlike' | 'stonelike' | 'marblelike' | 'travertine' | 'chipboard' | 'mdf'
  | 'paint' | 'wallpaper' | 'glass' | 'mirror' | 'metal' | 'fabric' | 'floor';

export interface MaterialDef {
  id: string; name: string; cat: MatCat; color: string;
  proc?: 'wood' | 'marble' | 'stone' | 'travertine' | 'grain' | 'none';
  image?: string;            // dataURL of a real texture photo
  rough: number; metal: number; opacity: number;
  tile: number;              // texture tile size in cm
  rot: number;               // texture rotation in degrees
  mirror?: boolean;          // mirrored tiling (hides seams)
  brand?: string; code?: string; builtin?: boolean;
}

export type GlassKind = 'none' | 'clear' | 'black' | 'white' | 'color';
export interface LedSpec { on: boolean; color: string; intensity: number }

interface Base { id: string; name: string; x: number; y: number; z: number; locked?: boolean; hidden?: boolean; group?: string }

export interface Cabinet extends Base {
  kind: 'cabinet'; w: number; h: number; d: number; t: number;
  sections: number; shelves: number; drawers: number; drawerH: number;
  doors: number; doorStyle: 'hinged' | 'sliding' | 'none';
  glass: GlassKind; glassColor: string; handle: 'bar' | 'knob' | 'none';
  body: string; door: string; handleMat: string; led: LedSpec;
  open: number; openDrawers: number; // 0..1
}
export interface Panel extends Base {
  kind: 'panel'; w: number; h: number; t: number;
  style: 'solid' | 'slats' | 'grooves' | 'frames'; slatW: number; gap: number; mat: string;
}
export interface Shelf extends Base { kind: 'shelf'; w: number; d: number; t: number; mat: string }
export interface Led extends Base {
  kind: 'led'; len: number; orient: 'h' | 'v'; color: string; intensity: number;
  dir: 'wall' | 'front' | 'down' | 'up';
}
export interface Screen extends Base { kind: 'screen'; inches: number }
export interface CustomPart { shape: 'box' | 'cyl'; x: number; y: number; z: number; w: number; h: number; d: number; mat: string }
export interface Custom extends Base { kind: 'custom'; parts: CustomPart[] }
export type Element = Cabinet | Panel | Shelf | Led | Screen | Custom;
export type Kind = Element['kind'];

export interface Opening { id: string; kind: 'door' | 'window' | 'ac' | 'hole'; name: string; x: number; y: number; w: number; h: number; mat: string }
export interface Wall { w: number; h: number; t: number; mat: string }
export interface FloorSpec { mat: string; rot: number; skirtH: number; skirtT: number; skirtMat: string }
export interface PhotoRef { src: string; corners: [number, number][] | null; fov?: number } // corners TL,TR,BR,BL normalized 0..1

export interface Doc {
  wall: Wall; floor: FloorSpec; openings: Opening[]; elements: Element[];
  photo?: PhotoRef; amb: number;
}

export interface ProjectRec {
  id: string; name: string; client: string; site: string; updated: number; doc: Doc;
}
export interface Template { id: string; name: string; elements: Element[] }

export type Mode = '3d' | 'front' | 'photo';
export type Tab = 'props' | 'lib' | 'mats' | 'ai';
