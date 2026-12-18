export type RingColor = 'red' | 'blue' | 'yellow' | 'silver';

export type BoardColumns = RingColor[][];

export type GameStatus = 'idle' | 'playing' | 'won' | 'lost';

export interface ColorMeta {
  id: RingColor;
  label: string;
  primary: string;
  light: string;
  dark: string;
  rim: string;
  badgeBg: string;
  badgeText: string;
}

export interface MoveRecord {
  from: number;
  to: number;
  color: RingColor;
}
