
export enum GameState {
  MENU = 'MENU',
  CHARACTER_SELECT = 'CHARACTER_SELECT',
  CHARACTER_SELECT_P2 = 'CHARACTER_SELECT_P2',
  PLAYING = 'PLAYING',
  BOSS_INTRO = 'BOSS_INTRO',
  GAME_OVER = 'GAME_OVER',
  LEVEL_COMPLETE = 'LEVEL_COMPLETE'
}

export enum FighterState {
  IDLE = 'IDLE',
  MOVING = 'MOVING',
  ATTACKING = 'ATTACKING',
  BLOCKING = 'BLOCKING',
  STUNNED = 'STUNNED',
  DASHING = 'DASHING',
  DEAD = 'DEAD'
}

export interface Vector2D {
  x: number;
  y: number;
}

export interface AttackInfo {
  type: 'JAB' | 'CROSS' | 'KICK' | 'UPPERCUT' | 'POWER_BEAM' | 'ASTRAL_SPHERE' | 'DRAGON_BASH' | 'VOID_SLASH' | 'SWORD_SLASH' | 'OMNI_SLASH';
  damage: number;
  staminaCost: number;
  range: number;
  duration: number; // frames
  cooldown: number; // frames
}

export interface FighterStats {
  maxHealth: number;
  health: number;
  healthRegen: number;
  maxStamina: number;
  stamina: number;
  staminaRegen: number;
  speed: number;
  defense: number;
  power: number;
  size: number;
  damageBuffer: number; // New: Damage that will be slowly subtracted from health
}

export interface Character {
  id: string;
  name: string;
  color: string;
  description: string;
  stats: FighterStats;
}

export interface Fighter {
  id: string;
  pos: Vector2D;
  vel: Vector2D;
  facing: number; // 1 for right, -1 for left
  state: FighterState;
  stats: FighterStats;
  currentAttack: AttackInfo | null;
  attackTimer: number;
  stunTimer: number;
  flashTimer: number; // Frames to flash white when hit
  auraTimer: number; // For ki aura effects
  dashTimer: number;
  cooldowns: Record<string, number>;
  isAI: boolean;
  color?: string;
}
