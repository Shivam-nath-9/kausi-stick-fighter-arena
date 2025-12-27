
import React from 'react';
import { CHARACTERS } from '../constants';
import { Character } from '../types';

interface CharacterSelectProps {
  onSelect: (char: Character) => void;
  onBack: () => void;
  isP2?: boolean;
}

const CharacterSelect: React.FC<CharacterSelectProps> = ({ onSelect, onBack, isP2 = false }) => {
  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center bg-black overflow-hidden p-8">
      <div className="mb-4 flex flex-col items-center">
        <span className={`font-orbitron font-bold text-xs uppercase tracking-[0.4em] mb-2 ${isP2 ? 'text-blue-400' : 'text-yellow-500'}`}>
          {isP2 ? 'Player 2' : 'Player 1'}
        </span>
        <h1 className="text-5xl font-orbitron font-black text-white italic tracking-tighter">
          SELECT YOUR <span className={isP2 ? 'text-blue-500' : 'text-yellow-500'}>WARRIOR</span>
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 w-full max-w-6xl z-10">
        {CHARACTERS.map((char) => (
          <button
            key={char.id}
            onClick={() => onSelect(char)}
            className="group relative bg-white/5 border-2 border-white/10 p-6 rounded-2xl transition-all hover:border-white/50 hover:bg-white/10 hover:-translate-y-2 flex flex-col items-center"
          >
            {/* Stickman Preview */}
            <div className="h-32 flex items-end justify-center mb-6">
               <svg width="60" height="100" viewBox="0 0 60 100" className="drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">
                  <circle cx="30" cy="20" r="10" fill={char.color} stroke="white" strokeWidth="2" />
                  <line x1="30" y1="30" x2="30" y2="70" stroke={char.color} strokeWidth="4" />
                  <line x1="30" y1="40" x2="10" y2="20" stroke={char.color} strokeWidth="4" />
                  <line x1="30" y1="40" x2="50" y2="20" stroke={char.color} strokeWidth="4" />
                  <line x1="30" y1="70" x2="15" y2="95" stroke={char.color} strokeWidth="4" />
                  <line x1="30" y1="70" x2="45" y2="95" stroke={char.color} strokeWidth="4" />
               </svg>
            </div>

            <h2 className="text-2xl font-orbitron font-bold text-white mb-2" style={{ color: char.color }}>
              {char.name}
            </h2>
            <p className="text-gray-400 text-sm mb-4 text-center leading-tight">
              {char.description}
            </p>

            {/* Stats Preview */}
            <div className="w-full space-y-2">
               <StatBar label="Health" value={char.stats.maxHealth} max={2000} color="rgb(239 68 68)" />
               <StatBar label="Speed" value={char.stats.speed} max={10} color="rgb(34 197 94)" />
               <StatBar label="Power" value={char.stats.power} max={2} color="rgb(234 179 8)" />
            </div>

            <div className={`absolute inset-0 border-2 rounded-2xl scale-105 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none ${isP2 ? 'border-blue-500' : 'border-yellow-500'}`} />
          </button>
        ))}
      </div>

      <button
        onClick={onBack}
        className="mt-12 text-white/40 hover:text-white transition-colors font-orbitron tracking-widest uppercase text-sm"
      >
        &lt; Back to Menu
      </button>

      {/* Background Ambience */}
      <div className="absolute inset-0 pointer-events-none -z-10">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.05)_0%,transparent_70%)]" />
      </div>
    </div>
  );
};

const StatBar = ({ label, value, max, color }: { label: string, value: number, max: number, color: string }) => (
  <div className="flex flex-col gap-1">
    <div className="flex justify-between text-[10px] text-gray-500 uppercase font-bold tracking-tighter">
      <span>{label}</span>
      <span>{Math.floor(value)}</span>
    </div>
    <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
      <div 
        className="h-full transition-all duration-500" 
        style={{ width: `${(value / max) * 100}%`, backgroundColor: color }} 
      />
    </div>
  </div>
);

export default CharacterSelect;
