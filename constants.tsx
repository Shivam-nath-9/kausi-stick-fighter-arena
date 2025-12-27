
import { AttackInfo, Character } from './types';

export const CANVAS_WIDTH = 1200;
export const CANVAS_HEIGHT = 600;
export const GROUND_Y = 450; 
export const GRAVITY = 0.45; // Lighter gravity for "Stickman Warriors" floaty feel
export const FRICTION = 0.92;

export const ATTACKS: Record<string, AttackInfo> = {
  JAB: { type: 'JAB', damage: 12, staminaCost: 5, range: 70, duration: 12, cooldown: 2 },
  CROSS: { type: 'CROSS', damage: 20, staminaCost: 8, range: 85, duration: 18, cooldown: 4 },
  KICK: { type: 'KICK', damage: 28, staminaCost: 10, range: 100, duration: 24, cooldown: 6 },
  UPPERCUT: { type: 'UPPERCUT', damage: 45, staminaCost: 15, range: 80, duration: 30, cooldown: 10 },
  SWORD_SLASH: { type: 'SWORD_SLASH', damage: 55, staminaCost: 18, range: 130, duration: 25, cooldown: 8 },
  POWER_BEAM: { type: 'POWER_BEAM', damage: 120, staminaCost: 20, range: 800, duration: 75, cooldown: 30 }, 
  ASTRAL_SPHERE: { type: 'ASTRAL_SPHERE', damage: 200, staminaCost: 25, range: 950, duration: 110, cooldown: 45 },
  DRAGON_BASH: { type: 'DRAGON_BASH', damage: 280, staminaCost: 30, range: 1050, duration: 90, cooldown: 50 },
  VOID_SLASH: { type: 'VOID_SLASH', damage: 350, staminaCost: 35, range: 500, duration: 70, cooldown: 60 },
  OMNI_SLASH: { type: 'OMNI_SLASH', damage: 450, staminaCost: 40, range: 1000, duration: 100, cooldown: 80 },
};

export const INITIAL_PLAYER_STATS = {
  maxHealth: 1500, 
  health: 1500,
  healthRegen: 0.5, 
  maxStamina: 300,
  stamina: 300,
  staminaRegen: 3.5, // Rapid regeneration for "Super" feel
  speed: 8.5,
  defense: 1.8, 
  power: 1.5,
  size: 1,
  damageBuffer: 0
};

export const CHARACTERS: Character[] = [
  {
    id: 'ghost',
    name: 'GHOST',
    color: '#ffffff',
    description: 'The balanced classic. Reliable Ki control.',
    stats: { ...INITIAL_PLAYER_STATS }
  },
  {
    id: 'titan',
    name: 'TITAN',
    color: '#3b82f6',
    description: 'Unstoppable armored warrior. Heavy hits.',
    stats: {
      ...INITIAL_PLAYER_STATS,
      maxHealth: 2200,
      health: 2200,
      healthRegen: 0.6,
      speed: 6.5,
      size: 1.25,
      power: 2.0,
      defense: 4.0,
      damageBuffer: 0
    }
  },
  {
    id: 'flash',
    name: 'FLASH',
    color: '#eab308',
    description: 'Supreme speed. Near-instant dashes and recovery.',
    stats: {
      ...INITIAL_PLAYER_STATS,
      maxHealth: 1100,
      health: 1100,
      healthRegen: 0.8,
      speed: 12.0,
      staminaRegen: 5.0,
      defense: 1.2,
      damageBuffer: 0
    }
  },
  {
    id: 'wraith',
    name: 'WRAITH',
    color: '#a855f7',
    description: 'Dark energy master. Devastating void powers.',
    stats: {
      ...INITIAL_PLAYER_STATS,
      maxHealth: 1500,
      health: 1500,
      healthRegen: 0.2,
      power: 2.8,
      maxStamina: 250,
      stamina: 250,
      staminaRegen: 2.0,
      defense: 1.8,
      damageBuffer: 0
    }
  }
];
