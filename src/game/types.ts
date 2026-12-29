export interface Vec2 {
  x: number;
  y: number;
}

export type GameScreen = 'title' | 'playing' | 'paused';

export interface GameConfig {
  /** Logical canvas width in game units (16:9). */
  width: number;
  /** Logical canvas height in game units (16:9). */
  height: number;
  backgroundColor: string;
}
