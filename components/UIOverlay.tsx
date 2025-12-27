
import React, { useState, useEffect } from 'react';

interface UIOverlayProps {
  level: number;
  playerStats: {
    health: number;
    maxHealth: number;
    stamina: number;
    maxStamina: number;
  };
  opponentStats: {
    health: number;
    maxHealth: number;
    stamina: number;
    maxStamina: number;
  };
  playerName: string;
  playerColor: string;
  opponentName: string;
  isPvp: boolean;
  isIntro?: boolean;
}

const UIOverlay: React.FC<UIOverlayProps> = ({ level, playerStats, opponentStats, playerName, playerColor, opponentName, isPvp, isIntro = false }) => {
  const hpPercent = (playerStats.health / playerStats.maxHealth) * 100;
  const stPercent = (playerStats.stamina / playerStats.maxStamina) * 100;
  const oppHpPercent = (opponentStats.health / opponentStats.maxHealth) * 100;

  const [playerGhostHp, setPlayerGhostHp] = useState(hpPercent);
  const [oppGhostHp, setOppGhostHp] = useState(oppHpPercent);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (playerGhostHp > hpPercent) setPlayerGhostHp(Math.max(hpPercent, playerGhostHp - 0.5));
      else if (playerGhostHp < hpPercent) setPlayerGhostHp(hpPercent);
      if (oppGhostHp > oppHpPercent) setOppGhostHp(Math.max(oppHpPercent, oppGhostHp - 0.5));
      else if (oppGhostHp < oppHpPercent) setOppGhostHp(oppHpPercent);
    }, 20);
    return () => clearTimeout(timer);
  }, [hpPercent, oppHpPercent, playerGhostHp, oppGhostHp]);

  const getBossTitle = () => {
    if (level === 5) return { name: "BRUTE HULK", desc: "PRIMITIVE POWER" };
    if (level === 10) return { name: "CYBER TITAN", desc: "AUGMENTED AGGRESSION" };
    if (level === 15) return { name: "VOID GOD", desc: "THE COSMIC END" };
    return { name: "BOSS", desc: "ELITE COMBATANT" };
  };

  const bossInfo = getBossTitle();

  return (
    <div className="absolute inset-0 pointer-events-none p-4 md:p-8 flex flex-col justify-between overflow-hidden">
      {/* Cinematic Bars for Intro */}
      <div className={`absolute top-0 left-0 w-full bg-black transition-all duration-700 ${isIntro ? 'h-16 md:h-24' : 'h-0'}`} />
      <div className={`absolute bottom-0 left-0 w-full bg-black transition-all duration-700 ${isIntro ? 'h-16 md:h-24' : 'h-0'}`} />

      {/* Intro Text */}
      {isIntro && (
        <div className="absolute inset-0 flex flex-col items-center justify-center animate-in zoom-in fade-in duration-500">
           <div className="flex flex-col items-center bg-black/40 backdrop-blur-sm p-12 rounded-2xl border border-red-500/20">
              <span className="text-red-500 font-orbitron tracking-[0.8em] text-xs md:text-sm uppercase mb-4 animate-pulse">WARNING: BOSS DETECTED</span>
              <h2 className="text-6xl md:text-9xl font-orbitron font-black text-white italic tracking-tighter drop-shadow-[0_0_20px_rgba(255,0,0,0.5)]">
                {bossInfo.name}
              </h2>
              <div className="h-1 w-full bg-gradient-to-r from-transparent via-red-600 to-transparent my-4" />
              <p className="text-white/60 font-orbitron tracking-[0.4em] text-sm md:text-lg">{bossInfo.desc}</p>
           </div>
        </div>
      )}

      <div className={`flex justify-between items-start transition-opacity duration-500 ${isIntro ? 'opacity-0' : 'opacity-100'}`}>
        <div className="w-2/5 md:w-1/3">
          <div className="flex items-center gap-2 md:gap-3 mb-1">
             <span className="font-orbitron font-black italic text-sm md:text-xl drop-shadow-sm truncate max-w-[100px]" style={{ color: playerColor }}>{playerName}</span>
             <span className="text-[8px] md:text-xs bg-white text-black px-1.5 py-0.5 rounded font-bold uppercase tracking-widest">P1</span>
          </div>
          <div className="relative h-3 md:h-5 w-full bg-gray-900 border border-white/10 rounded-sm overflow-hidden mb-1 md:mb-2">
            <div className="absolute h-full bg-white/40" style={{ width: `${Math.max(0, playerGhostHp)}%` }} />
            <div className="absolute h-full shadow-[0_0_15px_rgba(255,255,255,0.2)]" style={{ width: `${Math.max(0, hpPercent)}%`, backgroundColor: playerColor }} />
          </div>
          <div className="h-1.5 md:h-2 w-3/4 bg-gray-900 border border-white/5 rounded-full overflow-hidden">
            <div className="h-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]" style={{ width: `${Math.max(0, stPercent)}%` }} />
          </div>
        </div>

        {!isPvp && (
            <div className="flex flex-col items-center">
            <div className="bg-black/80 backdrop-blur-xl px-4 md:px-10 py-2 md:py-4 rounded-full border border-white/10 shadow-[0_0_30px_rgba(0,0,0,0.5)]">
                <span className="font-orbitron font-black text-white italic text-lg md:text-4xl tracking-tighter">BATTLE {level}</span>
            </div>
            {level % 5 === 0 && (
                <div className="mt-1 md:mt-2 flex flex-col items-center animate-pulse">
                <span className="font-orbitron text-red-500 font-black tracking-[0.2em] md:tracking-[0.3em] text-[8px] md:text-xs uppercase">Elite Boss Detected</span>
                <div className="h-0.5 w-full bg-red-600 mt-0.5 shadow-[0_0_10px_#ff0000]" />
                </div>
            )}
            </div>
        )}

        <div className="w-2/5 md:w-1/3 flex flex-col items-end">
          <div className="flex items-center gap-2 md:gap-3 mb-1">
             <span className={`text-[8px] md:text-xs text-white px-1.5 py-0.5 rounded font-bold uppercase tracking-widest ${isPvp ? 'bg-blue-600' : 'bg-red-600'}`}>{isPvp ? 'P2' : 'AI'}</span>
             <span className="font-orbitron font-black text-white italic text-sm md:text-xl uppercase">{opponentName}</span>
          </div>
          <div className="relative h-3 md:h-5 w-full bg-gray-900 border border-white/10 rounded-sm overflow-hidden mb-1 md:mb-2 flex justify-end">
            <div className="absolute h-full bg-white/40" style={{ width: `${Math.max(0, oppGhostHp)}%` }} />
            <div className={`absolute h-full shadow-[0_0_15px_rgba(220,38,38,0.5)] ${isPvp ? 'bg-blue-500' : 'bg-red-600'}`} style={{ width: `${Math.max(0, oppHpPercent)}%` }} />
          </div>
          <div className="text-[8px] md:text-[10px] text-white/30 font-orbitron uppercase tracking-widest">
            {Math.ceil(opponentStats.health)} / {opponentStats.maxHealth} HP
          </div>
        </div>
      </div>

      <div className={`hidden md:flex justify-center mb-4 transition-opacity duration-500 ${isIntro ? 'opacity-0' : 'opacity-100'}`}>
         <div className="bg-black/80 backdrop-blur-3xl px-8 py-4 rounded-2xl border border-white/10 flex gap-8 shadow-3xl">
            {['K', 'U', 'O', 'P', 'M', 'N'].map((key, i) => (
                <div key={key} className="flex flex-col items-center group">
                    <span className="text-[8px] text-white/40 tracking-[0.2em] font-bold uppercase mb-1">{['Slash','Thunder','Nova','Dragon','Void','Omni'][i]}</span>
                    <span className="font-orbitron text-white text-[12px] font-black group-hover:text-yellow-400 transition-colors">[{key}]</span>
                </div>
            ))}
         </div>
      </div>
    </div>
  );
};

export default UIOverlay;
