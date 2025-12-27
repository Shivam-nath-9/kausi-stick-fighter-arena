
import React, { useRef, useEffect, useState, useCallback } from 'react';
import { 
  CANVAS_WIDTH, 
  CANVAS_HEIGHT, 
  GROUND_Y, 
  GRAVITY, 
  FRICTION,
  ATTACKS,
  INITIAL_PLAYER_STATS
} from '../constants';
import { 
  Fighter, 
  FighterState, 
  GameState, 
  AttackInfo,
  FighterStats,
  Character
} from '../types';
import { soundManager } from '../utils/SoundManager';

interface Building {
  x: number;
  w: number;
  h: number;
  lightY: number;
  lightH: number;
  color: string;
  pulseOffset: number;
  pulseSpeed: number;
  floatOffset: number;
  parallaxFactor: number;
  hasHologram: boolean;
}

interface AfterImage {
  x: number;
  y: number;
  facing: number;
  color: string;
  life: number;
  maxLife: number;
  state: FighterState;
  attackTimer: number;
  attackType: string | null;
  size: number;
  velX?: number;
}

interface GameCanvasProps {
  level: number;
  playerCharacter: Character;
  player2Character?: Character;
  onGameOver: () => void;
  onLevelComplete: () => void;
  onStatsUpdate: (playerStats: FighterStats, aiStats: FighterStats) => void;
  onIntroComplete: () => void;
  gameState: GameState;
  mobileInputRef: React.MutableRefObject<Record<string, boolean | number>>;
  isLocalPvp?: boolean;
}

const getAIReactionDelay = (level: number) => {
  if (level <= 5) return 30 + Math.random() * 20; // ~500ms-800ms
  if (level <= 10) return 15 + Math.random() * 10; // ~250ms-400ms
  return 8 + Math.random() * 5; // ~130ms-210ms
};

const drawJaggedLine = (ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, color: string, spread: number, segments: number) => {
  ctx.beginPath();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.moveTo(x1, y1);
  for (let i = 1; i < segments; i++) {
    const t = i / segments;
    const px = x1 + (x2 - x1) * t + (Math.random() - 0.5) * spread;
    const py = y1 + (y2 - y1) * t + (Math.random() - 0.5) * spread;
    ctx.lineTo(px, py);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
};

const GameCanvas: React.FC<GameCanvasProps> = ({ 
  level, 
  playerCharacter, 
  player2Character, 
  onGameOver, 
  onLevelComplete, 
  onStatsUpdate, 
  onIntroComplete,
  gameState, 
  mobileInputRef,
  isLocalPvp = false
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>();
  
  const keys = useRef<Record<string, boolean>>({});
  const fighters = useRef<Fighter[]>([]);
  const isBossLevel = !isLocalPvp && level % 5 === 0;

  const blockEffects = useRef<{ x: number, y: number, life: number, maxLife: number, color: string, isBreak: boolean }[]>([]);
  const groundImpacts = useRef<{ x: number, life: number, size: number, color?: string }[]>([]);
  const hitParticles = useRef<{x: number, y: number, vx: number, vy: number, life: number, color: string}[]>([]);
  const dustParticles = useRef<{x: number, y: number, vx: number, vy: number, life: number, size: number, alpha: number}[]>([]);
  const afterImages = useRef<AfterImage[]>([]);
  const screenShake = useRef(0);
  const screenFlash = useRef(0);
  const hitStop = useRef(0);
  const introTimer = useRef(0);
  const particles = useRef<{x: number, y: number, vx: number, vy: number, size: number, life: number, color: string, pulse?: number}[]>([]);
  
  const farBuildings = useRef<Building[]>([]);
  const nearBuildings = useRef<Building[]>([]);
  const mountains = useRef<{x: number, y: number, h: number, w: number}[]>([]);
  const stars = useRef<{x: number, y: number, s: number, a: number}[]>([]);

  const aiMemory = useRef({
    perceptionDelay: 0,
    perceptionTimer: 0,
    isTargetAttacking: false,
    nextDecisionTimer: 0,
    isRetreating: false,
    lastPlayerPos: { x: 0, y: 0 },
    aggressionLevel: 0.5,
    reactionBuffer: [] as { time: number, action: string }[]
  });

  const getAIConfig = (lvl: number) => {
    const reaction = getAIReactionDelay(lvl);
    if (lvl % 5 === 0) {
      const bossHp = 4000 + (lvl * 400); 
      return { 
        reactionDelay: reaction * 0.8, aggression: 0.9, 
        stats: { ...INITIAL_PLAYER_STATS, maxHealth: bossHp, health: bossHp, healthRegen: 0.8, size: 1.6, speed: 6.0, power: 3.0, maxStamina: 800, stamina: 800, staminaRegen: 7.0, defense: 3.5, damageBuffer: 0 }
      };
    }
    const aiHp = 1000 + (lvl * 200);
    return {
      reactionDelay: reaction, aggression: 0.3 + (lvl * 0.05),
      stats: { ...INITIAL_PLAYER_STATS, maxHealth: aiHp, health: aiHp, healthRegen: 0.2, speed: 7.5 + (lvl * 0.15), size: 1, power: 1.5 + (lvl * 0.1), maxStamina: 300 + (lvl * 20), stamina: 300 + (lvl * 20), staminaRegen: 3.5 + (lvl * 0.2), defense: 1.5 + (lvl * 0.1), damageBuffer: 0 }
    };
  };

  const spawnDust = (x: number, y: number, count: number, speedScale: number = 1) => {
    for (let i = 0; i < count; i++) {
      dustParticles.current.push({
        x: x, y: y, vx: (Math.random() - 0.5) * 8 * speedScale, vy: -Math.random() * 4 * speedScale, life: 20 + Math.random() * 20, size: 5 + Math.random() * 10, alpha: 0.4 + Math.random() * 0.4
      });
    }
  };

  const checkHit = (attacker: Fighter, defender: Fighter) => {
    if (defender.state === FighterState.DEAD || defender.dashTimer > 0) return;
    const attack = attacker.currentAttack;
    if (!attack) return;
    
    const dx = Math.abs(attacker.pos.x - defender.pos.x);
    const dy = Math.abs(attacker.pos.y - defender.pos.y);
    
    if (dx < attack.range && dy < 150) {
      const isBlocking = defender.state === FighterState.BLOCKING && 
                        ((defender.facing === 1 && attacker.pos.x > defender.pos.x) || 
                         (defender.facing === -1 && attacker.pos.x < defender.pos.x));

      if (isBlocking) {
        const staminaCost = attack.damage * 0.8;
        if (defender.stats.stamina > staminaCost) {
            defender.stats.stamina -= staminaCost;
            defender.stats.health -= (attack.damage * attacker.stats.power * 0.15) / defender.stats.defense;
            blockEffects.current.push({ x: defender.pos.x, y: defender.pos.y - 50, life: 20, maxLife: 20, color: '#00f2ff', isBreak: false });
            soundManager.playBlock(0.4);
            defender.vel.x = attacker.facing * (attack.damage * 0.1);
        } else {
            defender.stats.stamina = -50;
            defender.state = FighterState.STUNNED;
            defender.stunTimer = 120;
            blockEffects.current.push({ x: defender.pos.x, y: defender.pos.y - 50, life: 40, maxLife: 40, color: '#ff0000', isBreak: true });
            soundManager.playImpact(0.9);
            screenShake.current = 40;
            spawnDust(defender.pos.x, GROUND_Y, 15, 2);
        }
      } else {
        const damage = (attack.damage * attacker.stats.power) / (defender.stats.defense || 1);
        defender.stats.health -= damage * 0.4;
        defender.stats.damageBuffer += damage * 0.6;
        defender.flashTimer = 5;
        defender.stunTimer = attack.duration * 0.6;
        defender.state = FighterState.STUNNED;
        defender.vel.x = attacker.facing * (attack.damage * 0.5);
        defender.vel.y = -attack.damage * 0.2;
        
        for (let i = 0; i < 8; i++) {
          hitParticles.current.push({
            x: defender.pos.x, y: defender.pos.y - 50,
            vx: (Math.random() - 0.5) * 25,
            vy: (Math.random() - 0.5) * 25,
            life: 25, color: attacker.color || '#fff'
          });
        }
        soundManager.playImpact(0.6);
        screenShake.current = Math.min(screenShake.current + attack.damage * 0.6, 50);
        hitStop.current = Math.min(10, Math.floor(attack.damage / 12) + 4);
      }
    }
  };

  const handleAIBehavior = (f: Fighter, other: Fighter, dt: number) => {
    const config = getAIConfig(level);
    const mem = aiMemory.current;

    mem.perceptionTimer++;
    if (other.state === FighterState.ATTACKING) {
        if (!mem.isTargetAttacking) {
            mem.isTargetAttacking = true;
            mem.perceptionDelay = config.reactionDelay;
        }
    } else {
        mem.isTargetAttacking = false;
    }

    if (mem.nextDecisionTimer > 0) {
        mem.nextDecisionTimer--;
        return;
    }

    const dist = Math.abs(f.pos.x - other.pos.x);
    
    if (f.state === FighterState.IDLE || f.state === FighterState.MOVING || f.state === FighterState.BLOCKING) {
        if (mem.isTargetAttacking && mem.perceptionTimer >= mem.perceptionDelay) {
            if (dist < 200 && Math.random() < config.aggression + 0.2) {
                f.state = FighterState.BLOCKING;
                f.vel.x = 0;
                mem.nextDecisionTimer = 10;
                return;
            }
        }

        if (f.stats.stamina < f.stats.maxStamina * 0.25 || mem.isRetreating) {
            mem.isRetreating = true;
            f.vel.x = (f.pos.x < other.pos.x ? -1 : 1) * f.stats.speed;
            f.state = FighterState.MOVING;
            if (f.stats.stamina > f.stats.maxStamina * 0.6 || dist > 600) mem.isRetreating = false;
            return;
        }

        if (dist > 130) {
            f.vel.x = (other.pos.x > f.pos.x ? 1 : -1) * f.stats.speed;
            f.state = FighterState.MOVING;
        } else {
            f.vel.x *= 0.8;
            if (Math.random() < config.aggression) {
                const attackPool = Object.keys(ATTACKS);
                const randomIdx = level < 5 ? Math.floor(Math.random() * 3) : Math.floor(Math.random() * attackPool.length);
                const attackKey = attackPool[randomIdx];
                const attack = ATTACKS[attackKey];

                if (f.stats.stamina >= attack.staminaCost && (!f.cooldowns[attackKey] || f.cooldowns[attackKey] === 0)) {
                    f.state = FighterState.ATTACKING;
                    f.currentAttack = attack;
                    f.attackTimer = attack.duration;
                    f.stats.stamina -= attack.staminaCost;
                    f.cooldowns[attackKey] = attack.cooldown;
                    mem.nextDecisionTimer = attack.duration + 5;
                }
            } else if (Math.random() < 0.05) {
                f.state = FighterState.BLOCKING;
                mem.nextDecisionTimer = 20;
            }
        }
    }
  };

  const initLevel = useCallback(() => {
    const aiConfig = getAIConfig(level);
    const aiIsBoss = !isLocalPvp && level % 5 === 0;
    fighters.current = [
      { id: 'player1', pos: { x: 250, y: GROUND_Y }, vel: { x: 0, y: 0 }, facing: 1, state: FighterState.IDLE, stats: { ...playerCharacter.stats }, currentAttack: null, attackTimer: 0, stunTimer: 0, flashTimer: 0, auraTimer: 0, dashTimer: 0, cooldowns: {}, isAI: false, color: playerCharacter.color },
      { id: 'player2', pos: { x: aiIsBoss ? (level === 15 ? 950 : 1300) : 950, y: (aiIsBoss && level === 15) ? -200 : GROUND_Y }, vel: { x: 0, y: 0 }, facing: -1, state: FighterState.IDLE, stats: isLocalPvp && player2Character ? { ...player2Character.stats } : aiConfig.stats, currentAttack: null, attackTimer: 0, stunTimer: 0, flashTimer: 0, auraTimer: 0, dashTimer: 0, cooldowns: {}, isAI: !isLocalPvp, color: isLocalPvp && player2Character ? player2Character.color : '#ff4444' }
    ];
    
    aiMemory.current = { 
        perceptionDelay: 0, perceptionTimer: 0, isTargetAttacking: false, 
        nextDecisionTimer: 0, isRetreating: false, lastPlayerPos: { x: 250, y: GROUND_Y }, 
        aggressionLevel: aiConfig.aggression, reactionBuffer: [] 
    };

    blockEffects.current = []; groundImpacts.current = []; hitParticles.current = []; afterImages.current = []; dustParticles.current = []; introTimer.current = 0;
    
    stars.current = Array.from({length: 120}, () => ({ x: Math.random() * CANVAS_WIDTH, y: Math.random() * GROUND_Y, s: Math.random() * 2, a: Math.random() }));
    mountains.current = Array.from({length: 5}, (_, i) => ({ x: i * 300, y: GROUND_Y, h: 100 + Math.random() * 150, w: 400 + Math.random() * 200 }));
    particles.current = Array.from({length: 40}, () => ({ 
      x: Math.random() * CANVAS_WIDTH, 
      y: Math.random() * GROUND_Y, 
      vx: (Math.random() - 0.5) * 0.8, 
      vy: (Math.random() - 0.5) * 0.6, 
      size: Math.random() * 4 + 2, 
      life: Math.random() * 100, 
      color: isBossLevel ? '#ff4400' : '#00f2ff',
      pulse: Math.random() * Math.PI
    }));
    
    farBuildings.current = generateBuildings(8, 0.12, 120, 240, isBossLevel ? ['#1a0505', '#100505'] : ['#05051a', '#05050f']);
    nearBuildings.current = generateBuildings(7, 0.35, 180, 320, isBossLevel ? ['#2a0a0a', '#1a0a0a'] : ['#0a0a2a', '#0a0a1a']);
  }, [level, playerCharacter, player2Character, isLocalPvp, isBossLevel]);

  const generateBuildings = (count: number, factor: number, minH: number, maxH: number, colors: string[]) => {
    const list: Building[] = [];
    let currentX = -200;
    for (let i = 0; i < count; i++) {
      const w = Math.random() * 120 + 160;
      const h = Math.random() * (maxH - minH) + minH;
      list.push({ 
        x: currentX, w, h, 
        lightY: Math.random() * (h * 0.6) + 40, 
        lightH: Math.random() * 50 + 20, 
        color: colors[Math.floor(Math.random() * colors.length)], 
        pulseOffset: Math.random() * Math.PI * 2, 
        pulseSpeed: 0.001 + Math.random() * 0.001, 
        floatOffset: Math.random() * Math.PI, 
        parallaxFactor: factor,
        hasHologram: Math.random() > 0.6
      });
      currentX += w + Math.random() * 100;
    }
    return list;
  };

  useEffect(() => {
    initLevel();
    const handleKeyDown = (e: KeyboardEvent) => keys.current[e.code] = true;
    const handleKeyUp = (e: KeyboardEvent) => keys.current[e.code] = false;
    window.addEventListener('keydown', handleKeyDown); window.addEventListener('keyup', handleKeyUp);
    return () => { window.removeEventListener('keydown', handleKeyDown); window.removeEventListener('keyup', handleKeyUp); };
  }, [initLevel]);

  const updateFighter = (f: Fighter, other: Fighter, dt: number) => {
    Object.keys(f.cooldowns).forEach(k => { if (f.cooldowns[k] > 0) f.cooldowns[k] -= 1; });
    if (f.flashTimer > 0) f.flashTimer--;
    f.auraTimer++;
    
    const needsTrail = f.state === FighterState.DASHING || 
                       (f.state === FighterState.ATTACKING && f.currentAttack && ['DRAGON_BASH', 'OMNI_SLASH', 'VOID_SLASH'].includes(f.currentAttack.type));
    if (needsTrail && f.auraTimer % 2 === 0) {
      afterImages.current.push({
        x: f.pos.x, y: f.pos.y, facing: f.facing, color: f.color || '#fff', life: 15, maxLife: 15,
        state: f.state, attackTimer: f.attackTimer, attackType: f.currentAttack?.type || null, size: f.stats.size, velX: f.vel.x
      });
    }

    if (f.state !== FighterState.DEAD) {
      if (f.stats.health < f.stats.maxHealth) f.stats.health = Math.min(f.stats.maxHealth, f.stats.health + f.stats.healthRegen);
      if (f.stats.damageBuffer > 0) {
          const loss = Math.min(3.5, f.stats.damageBuffer); f.stats.health -= loss; f.stats.damageBuffer -= loss;
      }
    }
    
    const staminaRegenMod = f.state === FighterState.BLOCKING ? 0.3 : 1.0;
    if (f.state !== FighterState.ATTACKING && f.stats.stamina < f.stats.maxStamina) {
        f.stats.stamina += f.stats.staminaRegen * staminaRegenMod;
    }

    if (f.stats.health <= 0) { f.state = FighterState.DEAD; return; }
    if (f.state === FighterState.STUNNED) { f.stunTimer--; if (f.stunTimer <= 0) f.state = FighterState.IDLE; }
    if (f.dashTimer > 0) {
        f.dashTimer--;
        if (f.dashTimer === 0 && f.state === FighterState.DASHING) f.state = FighterState.IDLE;
    }
    
    if (f.state !== FighterState.ATTACKING && f.state !== FighterState.STUNNED && f.state !== FighterState.DASHING) f.facing = f.pos.x < other.pos.x ? 1 : -1;
    
    if (f.isAI) { 
        if (gameState !== GameState.BOSS_INTRO) handleAIBehavior(f, other, dt); 
    } else { 
        if (gameState === GameState.BOSS_INTRO) { f.state = FighterState.IDLE; f.vel.x = 0; } else handleFighterInput(f); 
    }

    f.pos.x += f.vel.x; f.pos.y += f.vel.y;
    if (f.pos.y < GROUND_Y) { f.vel.y += GRAVITY; f.vel.x *= 0.98; }
    else {
      if (f.vel.y > 0) {
        screenShake.current = Math.max(screenShake.current, 2 + f.vel.y * 0.8);
        groundImpacts.current.push({ x: f.pos.x, life: 14, size: (f.vel.y * 15 + 60), color: f.color });
        spawnDust(f.pos.x, GROUND_Y, 8);
      }
      f.pos.y = GROUND_Y; f.vel.y = 0; f.vel.x *= FRICTION;
    }
    if (f.pos.x < 60) f.pos.x = 60;
    if (f.pos.x > CANVAS_WIDTH - 60) f.pos.x = CANVAS_WIDTH - 60;

    if (f.state === FighterState.ATTACKING && f.currentAttack) {
      f.attackTimer--;
      if (f.attackTimer <= 0) { f.state = FighterState.IDLE; f.currentAttack = null; }
      else {
        const p = 1 - (f.attackTimer / f.currentAttack.duration);
        const midPoint = Math.floor(f.currentAttack.duration / 2);
        
        if (f.currentAttack.type === 'ASTRAL_SPHERE' && p > 0.5) {
             const sphereX = f.pos.x + f.facing * (p - 0.5) * 2 * f.currentAttack.range;
             if (Math.abs(sphereX - other.pos.x) < 110) { checkHit(f, other); f.attackTimer = 0; }
        } else if (f.currentAttack.type === 'DRAGON_BASH' && p > 0.35) {
             f.vel.x = f.facing * 40; if (Math.abs(f.pos.x - other.pos.x) < 100) { checkHit(f, other); f.attackTimer = 0; }
        } else if (f.currentAttack.type === 'VOID_SLASH' && p > 0.4 && p < 0.65) {
             if (Math.abs(f.pos.x - other.pos.x) < f.currentAttack.range) { checkHit(f, other); f.attackTimer = 0; }
        } else if (f.currentAttack.type === 'OMNI_SLASH' && p > 0.1 && p < 0.95 && f.attackTimer % 6 === 0) {
             f.pos.x = other.pos.x + (Math.random() - 0.5) * 250; f.pos.y = other.pos.y - 50; f.facing = f.pos.x < other.pos.x ? 1 : -1; checkHit(f, other);
        } else if (f.currentAttack.type === 'POWER_BEAM' && p > 0.55 && p < 0.8) {
             if (Math.abs(f.pos.x - other.pos.x) < f.currentAttack.range) checkHit(f, other);
        } else if (f.attackTimer === midPoint) {
            checkHit(f, other);
        }
      }
    }
  };

  const handleFighterInput = (f: Fighter) => {
    const isP1 = f.id === 'player1';
    const isP2 = f.id === 'player2';
    const prefix = isP1 ? 'P1' : 'P2';
    const m = mobileInputRef?.current || {};

    let left = false, right = false, up = false, down = false, guard = false, dash = false;
    let attackKeys: Record<string, boolean> = {};

    const joyX = (m[`${prefix}_JoystickX`] as number) || 0;
    const joyY = (m[`${prefix}_JoystickY`] as number) || 0;

    if (isLocalPvp && isP2) {
        left = keys.current['ArrowLeft']; right = keys.current['ArrowRight']; up = keys.current['ArrowUp'] || keys.current['Numpad8']; down = keys.current['ArrowDown'] || keys.current['Numpad2'];
        attackKeys['JAB'] = keys.current['Numpad1'] || (m['P2_Jab'] as boolean) || false; 
        attackKeys['KICK'] = keys.current['Numpad4'] || (m['P2_Kick'] as boolean) || false; 
        attackKeys['UPPERCUT'] = keys.current['Numpad5'] || (m['P2_Upper'] as boolean) || false; 
        attackKeys['SWORD_SLASH'] = keys.current['Numpad6'] || (m['P2_Sword'] as boolean) || false; 
        attackKeys['POWER_BEAM'] = keys.current['Numpad7'] || (m['P2_Beam'] as boolean) || false; 
        attackKeys['ASTRAL_SPHERE'] = keys.current['Numpad9'] || (m['P2_Sphere'] as boolean) || false; 
        attackKeys['DRAGON_BASH'] = keys.current['Numpad0'] || (m['P2_Dragon'] as boolean) || false; 
        attackKeys['VOID_SLASH'] = keys.current['KeyO'] || (m['P2_Void'] as boolean) || false; 
        attackKeys['OMNI_SLASH'] = keys.current['KeyP'] || (m['P2_Omni'] as boolean) || false;
        guard = keys.current['ArrowDown'] || (m['P2_ArrowDown'] as boolean) || false; 
        dash = keys.current['ShiftRight'] || (m['P2_Dash'] as boolean) || false;
        if (joyX !== 0) { left = joyX < -0.1; right = joyX > 0.1; }
        if (joyY !== 0) { up = joyY < -0.4; down = joyY > 0.1; }
    } else {
        left = keys.current['KeyA'] || (m['P1_ArrowLeft'] as boolean) || false; 
        right = keys.current['KeyD'] || (m['P1_ArrowRight'] as boolean) || false; 
        up = keys.current['Space'] || keys.current['KeyW'] || (m['P1_ArrowUp'] as boolean) || false; 
        down = keys.current['KeyS'] || (m['P1_ArrowDown'] as boolean) || false;
        attackKeys['JAB'] = keys.current['KeyJ'] || keys.current['Digit1'] || (m['P1_Jab'] as boolean) || false; 
        attackKeys['KICK'] = keys.current['Digit3'] || (m['P1_Kick'] as boolean) || false; 
        attackKeys['UPPERCUT'] = keys.current['Digit4'] || (m['P1_Upper'] as boolean) || false; 
        attackKeys['SWORD_SLASH'] = keys.current['KeyU'] || keys.current['Digit5'] || (m['P1_Sword'] as boolean) || false; 
        attackKeys['POWER_BEAM'] = keys.current['KeyO'] || keys.current['Digit6'] || (m['P1_Beam'] as boolean) || false; 
        attackKeys['ASTRAL_SPHERE'] = keys.current['Digit7'] || (m['P1_Sphere'] as boolean) || false; 
        attackKeys['DRAGON_BASH'] = keys.current['Digit8'] || (m['P1_Dragon'] as boolean) || false; 
        attackKeys['VOID_SLASH'] = keys.current['Digit9'] || (m['P1_Void'] as boolean) || false; 
        attackKeys['OMNI_SLASH'] = keys.current['Digit0'] || (m['P1_Omni'] as boolean) || false;
        guard = keys.current['KeyS'] || (m['P1_ArrowDown'] as boolean) || false; 
        dash = keys.current['ShiftLeft'] || (m['P1_Dash'] as boolean) || false;
        if (joyX !== 0) { left = joyX < -0.1; right = joyX > 0.1; }
        if (joyY !== 0) { up = joyY < -0.4; down = joyY > 0.1; }
    }

    if (f.state === FighterState.IDLE || f.state === FighterState.MOVING || f.state === FighterState.BLOCKING) {
        if (dash && f.stats.stamina > 20 && f.dashTimer === 0) {
            f.state = FighterState.DASHING; f.dashTimer = 10; f.vel.x = f.facing * 25; f.stats.stamina -= 20; soundManager.playSwish(0.4); return;
        }
        f.state = FighterState.IDLE;
        if (joyX !== 0) {
           f.vel.x = joyX * f.stats.speed;
           if (Math.abs(joyX) > 0.1) f.state = FighterState.MOVING;
        } else {
           if (left) { f.vel.x = -f.stats.speed; f.state = FighterState.MOVING; }
           if (right) { f.vel.x = f.stats.speed; f.state = FighterState.MOVING; }
        }
        if (up && f.pos.y >= GROUND_Y) { f.vel.y = -14; f.state = FighterState.MOVING; }
        if (down || guard) { f.state = FighterState.BLOCKING; f.vel.x *= 0.5; }

        for (const type of Object.keys(ATTACKS)) {
            if (attackKeys[type]) {
                const attack = ATTACKS[type];
                if (f.stats.stamina >= attack.staminaCost && (!f.cooldowns[type] || f.cooldowns[type] === 0)) {
                    f.state = FighterState.ATTACKING; f.currentAttack = attack; f.attackTimer = attack.duration; f.stats.stamina -= attack.staminaCost; f.cooldowns[type] = attack.cooldown;
                    soundManager.playSwish(0.3);
                    if (['POWER_BEAM', 'ASTRAL_SPHERE', 'DRAGON_BASH', 'VOID_SLASH', 'OMNI_SLASH'].includes(type)) soundManager.playCharge(0.5);
                    break;
                }
            }
        }
    }
  };

  const drawShield = (ctx: CanvasRenderingContext2D, f: Fighter) => {
    if (f.state !== FighterState.BLOCKING) return;
    const { pos, facing, stats, auraTimer } = f;
    const { size, stamina, maxStamina } = stats;
    const x = pos.x; const y = pos.y - 50;
    
    const staminaP = stamina / maxStamina;
    const shieldColor = staminaP > 0.5 ? '0, 242, 255' : staminaP > 0.25 ? '255, 242, 0' : '255, 68, 0';
    
    ctx.save();
    ctx.translate(x + facing * 35 * size, y);
    ctx.shadowBlur = 15;
    ctx.shadowColor = `rgb(${shieldColor})`;
    ctx.globalAlpha = 0.4 + Math.sin(auraTimer * 0.1) * 0.2;
    
    ctx.strokeStyle = `rgb(${shieldColor})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 45 * size, -Math.PI * 0.5, Math.PI * 0.5);
    if (facing === -1) ctx.scale(-1, 1);
    ctx.stroke();
    
    ctx.lineWidth = 1;
    for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.arc(0, 0, 15 * (i + 1) * size, -Math.PI * 0.4, Math.PI * 0.4);
        ctx.stroke();
    }
    ctx.restore();
  };

  const drawStickmanCore = (ctx: CanvasRenderingContext2D, f: Fighter | AfterImage, color: string, alpha: number = 1) => {
    const isFullFighter = 'id' in f;
    const { facing, state, attackTimer, size, flashTimer, auraTimer, velX } = isFullFighter ? 
      { facing: f.facing, state: f.state, attackTimer: f.attackTimer, size: f.stats.size, flashTimer: f.flashTimer, auraTimer: f.auraTimer, velX: f.vel.x } : 
      { facing: f.facing, state: f.state, attackTimer: f.attackTimer, size: f.size, flashTimer: 0, auraTimer: 0, velX: (f as AfterImage).velX || 0 };
    
    const x = isFullFighter ? f.pos.x : f.x;
    const y = isFullFighter ? f.pos.y : f.y;
    const attackType = isFullFighter ? f.currentAttack?.type : (f as AfterImage).attackType;

    ctx.save();
    ctx.globalAlpha = alpha;
    if (flashTimer > 0) ctx.filter = 'brightness(5)';
    if (state === FighterState.ATTACKING || (isFullFighter && auraTimer % 60 < 30)) { ctx.shadowBlur = 20; ctx.shadowColor = color; }
    
    ctx.strokeStyle = color; ctx.lineWidth = 4 * size; ctx.lineCap = 'round';
    
    let blockOffX = 0;
    if (state === FighterState.BLOCKING && isFullFighter && f.stats.stamina < f.stats.maxStamina) {
        blockOffX = Math.sin(Date.now() * 0.05) * 2;
    }

    const leanAngle = (velX / 20) * (facing === 1 ? 1 : -1);
    let yScale = 1.0; let xScale = 1.0; let yOff = 0;
    
    if (isFullFighter && f.vel.y < 0) { yScale = 1.2; xScale = 0.8; }
    else if (isFullFighter && f.pos.y >= GROUND_Y && f.vel.y === 0) {
        const jumpC = Math.sin(Date.now()*0.02);
        if (jumpC < -0.8) { yScale = 0.8; xScale = 1.2; yOff = 10; }
    }

    if (state === FighterState.ATTACKING && attackType) {
        const p = 1 - (attackTimer / (ATTACKS[attackType]?.duration || 1));
        if (attackType === 'ASTRAL_SPHERE') yOff = -30 * Math.sin(p * Math.PI);
        if (attackType === 'POWER_BEAM' && p > 0.5) yOff = 5;
    }

    ctx.translate(x + blockOffX, y);
    ctx.rotate(leanAngle * 0.15); 
    
    const headY = (-85 * size + yOff) * yScale; const headR = 12 * size * xScale; 
    const bodyTopY = (-70 * size + yOff) * yScale; const bodyBottomY = (-35 * size + yOff) * yScale;
    
    ctx.beginPath(); ctx.arc(0, headY, headR, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = 4 * size; ctx.beginPath(); ctx.moveTo(0, bodyTopY); ctx.lineTo(0, bodyBottomY); ctx.stroke();
    
    let lArmX = -15, lArmY = -55, rArmX = 15, rArmY = -55, lLegX = -15, lLegY = 0, rLegX = 15, rLegY = 0;
    let swordAngle = facing === 1 ? -0.5 : 3.6;

    if (state === FighterState.BLOCKING) {
        lArmX = facing * 12; lArmY = -65;
        rArmX = facing * 15; rArmY = -70;
        swordAngle = facing === 1 ? -1.1 : 4.2;
    } else if (state === FighterState.MOVING) { 
        const animSpeed = Math.abs(velX) > 0 ? 0.005 + (Math.abs(velX) * 0.002) : 0.015;
        const angle = Math.sin(Date.now() * animSpeed) * 45; lLegX = Math.sin(angle * Math.PI / 180) * 25; rLegX = -lLegX; 
        swordAngle += Math.sin(Date.now() * animSpeed) * 0.2;
    } else if (state === FighterState.ATTACKING && attackType) { 
        const p = 1 - (attackTimer / (ATTACKS[attackType]?.duration || 1));
        if (attackType === 'SWORD_SLASH') {
           rArmX = facing * 45 * Math.sin(p * Math.PI); rArmY = -55 + Math.cos(p * Math.PI) * 40;
           swordAngle = (facing === 1 ? -0.5 : 3.6) + p * Math.PI * 1.5 * facing;
        } else if (attackType === 'KICK') {
           const spin = p * Math.PI * 2 * facing;
           rLegX = Math.cos(spin) * 40; rLegY = Math.sin(spin) * 40 - 20;
           lLegX = facing * -10; lLegY = 0;
        } else if (attackType === 'UPPERCUT') {
           rArmX = facing * 10; rArmY = -90 * p;
           yOff -= 20 * Math.sin(p * Math.PI);
        } else if (attackType === 'JAB') {
           rArmX = facing * (40 + 30 * Math.sin(p * Math.PI)); rArmY = -55;
        } else if (attackType === 'POWER_BEAM') {
            if (p < 0.5) { 
                lArmX = facing * -10; lArmY = -40; rArmX = facing * -10; rArmY = -70;
                swordAngle = facing === 1 ? -2.5 : 5.6;
            } else { 
                lArmX = facing * 50; lArmY = -60; rArmX = facing * 50; rArmY = -50;
                swordAngle = facing === 1 ? 0 : Math.PI;
            }
        } else if (attackType === 'ASTRAL_SPHERE') {
            lArmX = facing * 10; lArmY = -65 + Math.sin(p * Math.PI) * 20;
            rArmX = facing * 10; rArmY = -45 - Math.sin(p * Math.PI) * 20;
            swordAngle = facing === 1 ? -1.5 : 4.6;
        } else if (attackType === 'DRAGON_BASH') {
            lArmX = facing * 40; lArmY = -55; rArmX = facing * 55; rArmY = -55;
            swordAngle = facing === 1 ? 0 : Math.PI;
            lLegX = facing * -30; rLegX = facing * -20;
        } else if (attackType === 'VOID_SLASH') {
            rArmX = facing * 60 * Math.sin(p * Math.PI); rArmY = -55;
            swordAngle = (facing === 1 ? -0.5 : 3.6) + p * Math.PI * 3 * facing;
        } else if (attackType === 'OMNI_SLASH') {
            const cycle = (p * 5) % 1;
            rArmX = facing * 50 * Math.cos(cycle * Math.PI); rArmY = -55 + Math.sin(cycle * Math.PI) * 50;
            swordAngle = cycle * Math.PI * 2 * facing;
        }
    }
    
    ctx.beginPath(); ctx.moveTo(0, bodyTopY + 5 * size); ctx.lineTo(lArmX * size, (lArmY + yOff) * size); ctx.stroke();
    const armEndX = rArmX * size; const armEndY = (rArmY + yOff) * size;
    ctx.beginPath(); ctx.moveTo(0, bodyTopY + 5 * size); ctx.lineTo(armEndX, armEndY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, bodyBottomY); ctx.lineTo(lLegX * size, lLegY * size); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, bodyBottomY); ctx.lineTo(rLegX * size, rLegY * size); ctx.stroke();
    
    ctx.save(); ctx.translate(armEndX, armEndY); ctx.rotate(swordAngle);
    const hiltLen = 15 * size; const guardLen = 25 * size; const bladeLen = 65 * size; const bladeWidth = 8 * size;
    ctx.strokeStyle = '#444'; ctx.lineWidth = 4 * size; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-hiltLen, 0); ctx.stroke();
    ctx.strokeStyle = '#888'; ctx.lineWidth = 3 * size; ctx.beginPath(); ctx.moveTo(0, -guardLen/2); ctx.lineTo(0, guardLen/2); ctx.stroke();
    const grad = ctx.createLinearGradient(0, 0, bladeLen, 0); grad.addColorStop(0, '#fff'); grad.addColorStop(0.5, color); grad.addColorStop(1, '#fff');
    ctx.fillStyle = grad; ctx.beginPath(); ctx.moveTo(0, -bladeWidth/2); ctx.lineTo(bladeLen * 0.9, -bladeWidth/2); ctx.lineTo(bladeLen, 0); ctx.lineTo(bladeLen * 0.9, bladeWidth/2); ctx.lineTo(0, bladeWidth/2); ctx.closePath(); ctx.fill();
    ctx.restore();

    ctx.restore();
    if (isFullFighter) drawShield(ctx, f);
    if (state === FighterState.ATTACKING && attackType) {
        const p = 1 - (attackTimer / (ATTACKS[attackType]?.duration || 1));
        const { attackType: _at, ...rest } = f as AfterImage;
        const dummy: Fighter | AfterImage = { ...rest, attackType: attackType };
        drawAttackVisuals(ctx, dummy, p);
    }
  };

  const drawAttackVisuals = (ctx: CanvasRenderingContext2D, f: Fighter | AfterImage, p: number) => {
    const { x, y, facing, attackType, color } = 'id' in f ? { x: f.pos.x, y: f.pos.y, facing: f.facing, attackType: f.currentAttack?.type || null, color: f.color } : { x: f.x, y: f.y, facing: f.facing, attackType: f.attackType, color: f.color };
    const size = 'stats' in f ? f.stats.size : f.size;
    if (!attackType) return;
    
    if (attackType === 'SWORD_SLASH') {
        ctx.save(); ctx.translate(x, y - 50); ctx.shadowBlur = 40; ctx.shadowColor = color || '#fff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 15; ctx.lineCap = 'round';
        const startAngle = -Math.PI * 0.3; const endAngle = Math.PI * 0.7;
        const currentAngle = startAngle + (endAngle - startAngle) * p;
        const trailLen = Math.PI * 0.5;
        ctx.beginPath(); ctx.arc(0, 0, 110 * size, currentAngle - facing * trailLen, currentAngle, facing === -1); ctx.stroke(); ctx.restore();
    } else if (attackType === 'VOID_SLASH') {
        ctx.save(); ctx.translate(x, y - 50); ctx.globalAlpha = 0.6 * p;
        ctx.strokeStyle = '#a855f7'; ctx.lineWidth = 30 * (1-p);
        ctx.beginPath(); ctx.moveTo(facing * 50, -150); ctx.lineTo(facing * 350, 150); ctx.stroke();
        ctx.restore();
    } else if (attackType === 'POWER_BEAM') {
        const thunderColor = '#00f2ff'; 
        ctx.save(); 
        ctx.translate(x, y - 50); 
        
        const rotation = facing * (p * 4.5 * Math.PI - 1.2 * Math.PI); 
        ctx.rotate(rotation);
        const bladeLen = 850 * size * (p < 0.3 ? p * 3.3 : 1); 
        const swordWidth = 150 * size * (1 - p * 0.4); 
        
        ctx.shadowBlur = 150 * (0.3 + p * 0.7); 
        ctx.shadowColor = thunderColor; 
        
        ctx.globalAlpha = 0.25 * (1.1 - p * 0.3); 
        ctx.fillStyle = thunderColor; 
        ctx.beginPath(); 
        ctx.moveTo(0, -swordWidth / 2); 
        ctx.lineTo(bladeLen, -swordWidth / 4); 
        ctx.lineTo(bladeLen + 60, 0); 
        ctx.lineTo(bladeLen, swordWidth / 4); 
        ctx.lineTo(0, swordWidth / 2); 
        ctx.closePath(); 
        ctx.fill(); 
        
        ctx.globalAlpha = 0.85; 
        drawJaggedLine(ctx, 0, 0, bladeLen, 0, thunderColor, 50 * size, 20); 
        ctx.globalAlpha = 1.0; 
        drawJaggedLine(ctx, 0, 0, bladeLen, 0, '#ffffff', 18 * size, 24);
        
        if (p > 0.4 && p < 0.9) {
          for(let i=0; i<4; i++) {
            const arcStart = Math.random() * bladeLen * 0.8;
            const arcAngle = (Math.random() - 0.5) * 1.5;
            const arcLen = 150 + Math.random() * 250;
            ctx.save();
            ctx.translate(arcStart, 0);
            ctx.rotate(arcAngle);
            drawJaggedLine(ctx, 0, 0, arcLen, 0, thunderColor, 40, 10);
            ctx.restore();
          }
        }
        ctx.restore();

        if (p > 0.72 && p < 0.96) {
            ctx.save();
            const strikeX = x + facing * (bladeLen * 0.65);
            const impactY = GROUND_Y;
            ctx.shadowBlur = 120;
            ctx.shadowColor = thunderColor;
            
            const intensity = (0.96 - p) / 0.24; 
            ctx.globalAlpha = intensity;
            
            drawJaggedLine(ctx, strikeX, -200, strikeX, impactY, thunderColor, 120, 18);
            drawJaggedLine(ctx, strikeX, -200, strikeX, impactY, '#ffffff', 70, 22);
            
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 15 * intensity;
            ctx.beginPath();
            ctx.arc(strikeX, impactY, (p - 0.72) * 600, 0, Math.PI * 2);
            ctx.stroke();
            
            for(let i=0; i<8; i++) {
               const sAngle = Math.random() * Math.PI;
               const sLen = 100 + Math.random() * 200;
               drawJaggedLine(ctx, strikeX, impactY, strikeX + Math.cos(sAngle)*sLen, impactY - Math.sin(sAngle)*sLen, thunderColor, 30, 8);
            }
            
            ctx.restore();
            
            if (p > 0.72 && p < 0.76) screenFlash.current = 8;
        }
    } else if (attackType === 'ASTRAL_SPHERE') {
        ctx.save(); ctx.translate(x + facing * 60, y - 55);
        const sphereSize = p < 0.5 ? p * 2 * 120 : (1 - (p - 0.5) * 2) * 120 + 50;
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, sphereSize);
        grad.addColorStop(0, '#fff'); grad.addColorStop(0.3, '#60a5fa'); grad.addColorStop(1, 'transparent');
        ctx.fillStyle = grad;
        ctx.shadowBlur = 50; ctx.shadowColor = '#60a5fa';
        ctx.beginPath(); ctx.arc(0, 0, sphereSize, 0, Math.PI * 2); ctx.fill();
        if (p < 0.9) {
            ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, sphereSize * 0.3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
    } else if (attackType === 'DRAGON_BASH') {
        ctx.save(); ctx.translate(x + facing * 80, y - 55);
        ctx.shadowBlur = 100; ctx.shadowColor = '#ef4444';
        ctx.fillStyle = '#ef4444'; ctx.globalAlpha = 0.6;
        ctx.beginPath();
        ctx.moveTo(facing * 120, 0);
        ctx.lineTo(facing * 40, -40);
        ctx.lineTo(facing * -40, -20);
        ctx.lineTo(facing * -40, 20);
        ctx.lineTo(facing * 40, 40);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(facing * 50, -15, 8, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    } else if (attackType === 'OMNI_SLASH') {
        if (p > 0.1 && p < 0.9) {
            ctx.save();
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 10;
            ctx.shadowBlur = 30;
            ctx.shadowColor = '#fbbf24';
            ctx.beginPath();
            const angle = p * Math.PI * 10;
            ctx.moveTo(x + Math.cos(angle) * 150, y - 50 + Math.sin(angle) * 150);
            ctx.lineTo(x - Math.cos(angle) * 150, y - 50 - Math.sin(angle) * 150);
            ctx.stroke();
            ctx.restore();
        }
    }
  };

  const drawBackground = (ctx: CanvasRenderingContext2D) => {
    const time = Date.now();
    
    const skyGrad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    skyGrad.addColorStop(0, isBossLevel ? '#1a0505' : '#00001a'); 
    skyGrad.addColorStop(0.5, isBossLevel ? '#0a0000' : '#050010');
    skyGrad.addColorStop(1, '#000');
    ctx.fillStyle = skyGrad; 
    ctx.fillRect(0, 0, CANVAS_WIDTH, GROUND_Y);

    stars.current.forEach(s => {
      ctx.fillStyle = '#fff';
      ctx.globalAlpha = s.a * (0.5 + 0.5 * Math.sin(time * 0.002 + s.x));
      ctx.fillRect(s.x, s.y, s.s, s.s);
    });

    ctx.save();
    ctx.globalAlpha = 0.6;
    mountains.current.forEach(m => {
        const grad = ctx.createLinearGradient(m.x, GROUND_Y - m.h, m.x, GROUND_Y);
        grad.addColorStop(0, isBossLevel ? '#331111' : '#111133');
        grad.addColorStop(1, '#000');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(m.x, GROUND_Y);
        ctx.lineTo(m.x + m.w / 2, GROUND_Y - m.h);
        ctx.lineTo(m.x + m.w, GROUND_Y);
        ctx.closePath();
        ctx.fill();
    });
    ctx.restore();

    const drawBuildingList = (list: Building[], opacityMult: number) => {
      list.forEach(b => {
        const float = Math.sin(time * 0.001 + b.floatOffset) * 5;
        const colorPulse = 0.6 + Math.sin(time * b.pulseSpeed + b.pulseOffset) * 0.4;
        
        ctx.save(); 
        ctx.globalAlpha = b.parallaxFactor * opacityMult; 
        
        ctx.fillStyle = b.color;
        ctx.fillRect(b.x, GROUND_Y - b.h + float, b.w, b.h);
        
        ctx.fillStyle = '#fff'; 
        ctx.globalAlpha = colorPulse * 0.15; 
        ctx.fillRect(b.x + b.w * 0.15, GROUND_Y - b.h + b.lightY + float, b.w * 0.7, b.lightH);
        
        if (b.hasHologram) {
           ctx.globalAlpha = 0.3 + Math.sin(time * 0.003) * 0.2;
           ctx.strokeStyle = isBossLevel ? '#ff4400' : '#00f2ff';
           ctx.lineWidth = 2;
           const hX = b.x + b.w * 0.5;
           const hY = GROUND_Y - b.h - 40 + float;
           ctx.strokeRect(hX - 20, hY - 15, 40, 30);
           ctx.beginPath();
           ctx.moveTo(hX - 20, hY); ctx.lineTo(hX + 20, hY);
           ctx.stroke();
        }
        
        ctx.restore();
      });
    };
    
    drawBuildingList(farBuildings.current, 0.5); 
    drawBuildingList(nearBuildings.current, 0.7);

    particles.current.forEach(p => {
        p.x += p.vx; p.y += p.vy; 
        if (p.x < 0) p.x = CANVAS_WIDTH; if (p.x > CANVAS_WIDTH) p.x = 0; 
        if (p.y < 0) p.y = GROUND_Y; if (p.y > GROUND_Y) p.y = 0;
        
        ctx.save();
        ctx.fillStyle = p.color; 
        ctx.globalAlpha = 0.2 + 0.2 * Math.sin(time * 0.005 + p.pulse!);
        ctx.fillRect(p.x, p.y, p.size, p.size);
        ctx.restore();
    });

    const haze = ctx.createLinearGradient(0, GROUND_Y - 150, 0, GROUND_Y); 
    haze.addColorStop(0, 'transparent'); 
    haze.addColorStop(1, isBossLevel ? 'rgba(255, 68, 0, 0.15)' : 'rgba(0, 242, 255, 0.1)');
    ctx.fillStyle = haze; ctx.fillRect(0, GROUND_Y - 150, CANVAS_WIDTH, 150);
  };

  const gameLoop = useCallback(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    const p1 = fighters.current.find(f => f.id === 'player1')!;
    const p2 = fighters.current.find(f => f.id === 'player2')!;
    
    if (gameState === GameState.PLAYING || gameState === GameState.BOSS_INTRO) {
      if (gameState === GameState.BOSS_INTRO) {
        introTimer.current++;
        if (introTimer.current > 180) { // 3 seconds at ~60fps
          onIntroComplete();
        }
      }

      if (hitStop.current > 0) hitStop.current--;
      else { 
          updateFighter(p1, p2, 16); updateFighter(p2, p1, 16); 
      }
      if (gameState === GameState.PLAYING) {
          if (p1.stats.health <= 0) onGameOver();
          else if (p2.stats.health <= 0) onLevelComplete();
      }
      onStatsUpdate(p1.stats, p2.stats);
    }
    
    ctx.save(); 
    if (screenShake.current > 0) { ctx.translate((Math.random()-0.5)*screenShake.current, (Math.random()-0.5)*screenShake.current); screenShake.current *= 0.86; }
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT); 
    
    drawBackground(ctx);
    
    ctx.fillStyle = '#050505'; ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND_Y); 
    
    ctx.save();
    ctx.strokeStyle = isBossLevel ? '#6a1111' : '#111142'; 
    ctx.lineWidth = 1.2;
    for (let i = -CANVAS_WIDTH; i < CANVAS_WIDTH * 2; i += 100) { 
        ctx.beginPath(); 
        ctx.moveTo(i, GROUND_Y); 
        ctx.lineTo(i + (i - CANVAS_WIDTH/2)*4, CANVAS_HEIGHT); 
        ctx.stroke(); 
    }
    for (let i = GROUND_Y; i < CANVAS_HEIGHT; i += 40) { 
        const p = (i - GROUND_Y) / (CANVAS_HEIGHT - GROUND_Y);
        ctx.globalAlpha = p; 
        ctx.beginPath(); 
        ctx.moveTo(0, i); 
        ctx.lineTo(CANVAS_WIDTH, i); 
        ctx.stroke(); 
    }
    ctx.restore();
    
    const horizonColor = isBossLevel ? '#ff4400' : '#00f2ff'; 
    ctx.strokeStyle = horizonColor; 
    ctx.lineWidth = 6; 
    ctx.shadowBlur = 25; 
    ctx.shadowColor = horizonColor; 
    ctx.beginPath(); ctx.moveTo(0, GROUND_Y); ctx.lineTo(CANVAS_WIDTH, GROUND_Y); ctx.stroke(); 
    ctx.shadowBlur = 0;
    
    const scanY = GROUND_Y + ((Date.now() * 0.1) % (CANVAS_HEIGHT - GROUND_Y));
    ctx.save();
    ctx.globalAlpha = 0.15;
    ctx.strokeStyle = horizonColor;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, scanY); ctx.lineTo(CANVAS_WIDTH, scanY); ctx.stroke();
    ctx.restore();
    
    afterImages.current = afterImages.current.filter(ai => ai.life > 0);
    afterImages.current.forEach(ai => { drawStickmanCore(ctx, ai, ai.color, (ai.life / ai.maxLife) * 0.3); ai.life--; });
    
    blockEffects.current = blockEffects.current.filter(e => e.life > 0);
    blockEffects.current.forEach(e => {
        ctx.save();
        const p = 1 - (e.life / e.maxLife);
        ctx.strokeStyle = e.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = e.color;
        ctx.globalAlpha = (e.life / e.maxLife);
        
        if (e.isBreak) {
            for (let i = 0; i < 6; i++) {
                const angle = (i / 6) * Math.PI * 2 + p * 2;
                const r = p * 120;
                ctx.beginPath();
                ctx.moveTo(e.x + Math.cos(angle) * r, e.y + Math.sin(angle) * r);
                ctx.lineTo(e.x + Math.cos(angle) * (r + 20), e.y + Math.sin(angle) * (r + 20));
                ctx.stroke();
            }
        } else {
            ctx.lineWidth = 4 + p * 6;
            ctx.beginPath();
            ctx.arc(e.x, e.y, Math.max(0, p * 80), -Math.PI * 0.3, Math.PI * 0.3);
            ctx.stroke();
        }
        ctx.restore();
        e.life--;
    });

    groundImpacts.current = groundImpacts.current.filter(i => i.life > 0);
    groundImpacts.current.forEach(i => { ctx.save(); ctx.strokeStyle = i.color || horizonColor; ctx.globalAlpha = i.life/14; ctx.lineWidth = 3; ctx.beginPath(); const p = 1-(i.life/14); ctx.ellipse(i.x, GROUND_Y, Math.max(0, i.size*p), Math.max(0, i.size*0.25*p), 0, 0, Math.PI*2); ctx.stroke(); ctx.restore(); i.life--; });
    
    dustParticles.current = dustParticles.current.filter(p => p.life > 0);
    dustParticles.current.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.1; p.vx *= 0.95; p.life--; ctx.save(); ctx.fillStyle = '#ffffff'; ctx.globalAlpha = (p.life/40)*p.alpha; ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, Math.PI*2); ctx.fill(); ctx.restore(); });
    
    hitParticles.current = hitParticles.current.filter(p => p.life > 0);
    hitParticles.current.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += 0.85; ctx.fillStyle = p.color; ctx.globalAlpha = p.life/30; ctx.fillRect(p.x, p.y, 5, 5); p.life--; });
    
    drawStickmanCore(ctx, p1, p1.color || '#fff'); 
    drawStickmanCore(ctx, p2, isBossLevel ? '#ff5a5a' : p2.color || '#888888');
    
    if (screenFlash.current > 0) { ctx.fillStyle = `rgba(255, 255, 255, ${screenFlash.current/28})`; ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT); screenFlash.current--; }
    ctx.restore(); 
    requestRef.current = requestAnimationFrame(gameLoop);
  }, [gameState, onGameOver, onLevelComplete, isBossLevel, onStatsUpdate, isLocalPvp, level, onIntroComplete]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(gameLoop); return () => cancelAnimationFrame(requestRef.current!);
  }, [gameLoop]);

  return (
    <div className="relative group shadow-2xl border-4 border-white/5 rounded-lg overflow-hidden bg-black flex flex-col items-center">
      <canvas ref={canvasRef} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} className="max-w-full h-auto" />
      <div className="hidden md:flex absolute bottom-4 left-4 gap-4 text-[11px] text-white/30 font-orbitron uppercase tracking-widest bg-black/90 px-6 py-4 rounded-xl border border-white/5 backdrop-blur-2xl">
        {isLocalPvp ? (
            <><span className="text-yellow-500">P1: WASD + Digits 1-0</span><span>•</span><span className="text-blue-500">P2: ARROWS + NUM1-0</span></>
        ) : (
            <span>[A/D] MOVE [W] JUMP [S] GUARD [SHIFT] DASH [1-0] SUPER POWERS</span>
        )}
      </div>
      {isBossLevel && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none select-none">
          <h2 className="text-[160px] font-orbitron font-black text-red-900 opacity-5 italic uppercase leading-none tracking-tighter animate-pulse">
            {level === 5 ? "BRUTE" : level === 10 ? "CYBER" : "OVERLORD"}
          </h2>
        </div>
      )}
    </div>
  );
};

export default GameCanvas;
