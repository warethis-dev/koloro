export type KoloroFormat = 'hex' | 'rgba' | 'auto' | 'hex8' | 'hex6';
export type KoloroTheme = 'light' | 'dark' | 'auto';

export interface KoloroColor {
  r: number;
  g: number;
  b: number;
  a: number;
  h: number;
  s: number;
  v: number;
  hex: string;
  hex6: string;
  hex8: string;
  rgb: string;
  rgba: string;
  value: string;
}

export interface KoloroOptions {
  color?: string;
  format?: KoloroFormat;
  alpha?: boolean;
  inline?: boolean;
  theme?: KoloroTheme;
  swatches?: string[] | false;
  showCopy?: boolean;
  closeOnSelect?: boolean;
  onChange?: (color: KoloroColor, instance: Koloro) => void;
  onInput?: (color: KoloroColor, instance: Koloro) => void;
  onOpen?: (instance: Koloro) => void;
  onClose?: (instance: Koloro) => void;
}

export default class Koloro {
  constructor(target: HTMLElement | string, options?: KoloroOptions);
  getColor(): KoloroColor;
  setColor(color: string, opts?: { silent?: boolean }): boolean;
  setFormat(format: KoloroFormat): void;
  open(): void;
  close(): void;
  toggle(): void;
  destroy(): void;

  static attach(targetOrSelector: HTMLElement | string, options?: KoloroOptions): Koloro[];
  static parse(color: string): { r: number; g: number; b: number; a: number } | null;
  static hsvToRgb(h: number, s: number, v: number): { r: number; g: number; b: number };
  static rgbToHsv(r: number, g: number, b: number): { h: number; s: number; v: number };
}
