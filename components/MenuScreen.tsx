
import React from 'react';

interface MenuScreenProps {
  onStart: (pvp: boolean) => void;
}

const MenuScreen: React.FC<MenuScreenProps> = ({ onStart }) => {
  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-blue-900 to-black overflow-hidden">
      {/* Decorative background stickmen */}
      <div className="absolute top-1/4 left-1/4 animate-bounce opacity-20 pointer-events-none">
         <svg width="200" height="400" viewBox="0 0 100 200">
            <circle cx="50" cy="40" r="15" fill="white" />
            <line x1="50" y1="55" x2="50" y2="120" stroke="white" strokeWidth="8" />
            <line x1="50" y1="70" x2="10" y2="40" stroke="white" strokeWidth="8" />
            <line x1="50" y1="70" x2="90" y2="40" stroke="white" strokeWidth="8" />
            <line x1="50" y1="120" x2="20" y2="180" stroke="white" strokeWidth="8" />
            <line x1="50" y1="120" x2="80" y2="180" stroke="white" strokeWidth="8" />
         </svg>
      </div>

      <h1 className="text-7xl md:text-9xl font-orbitron font-black text-white italic tracking-tighter mb-4 z-10 drop-shadow-2xl">
        KAUSI <span className="text-yellow-500">STICK</span>
      </h1>
      <p className="text-2xl md:text-3xl font-orbitron text-yellow-500/80 mb-12 tracking-widest z-10">FIGHTER ARENA</p>
      
      <div className="flex flex-col gap-4 z-10 w-full max-w-sm px-4">
        <button 
          onClick={() => onStart(false)}
          className="group relative px-12 py-5 bg-white overflow-hidden rounded-xl transition-all hover:scale-105 active:scale-95 shadow-[0_0_40px_rgba(255,255,255,0.2)]"
        >
          <div className="absolute inset-0 bg-yellow-400 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
          <span className="relative text-black font-black text-2xl italic font-orbitron">SOLO JOURNEY</span>
        </button>

        <button 
          onClick={() => onStart(true)}
          className="group relative px-12 py-5 bg-blue-600 border-2 border-blue-400 overflow-hidden rounded-xl transition-all hover:scale-105 active:scale-95 shadow-[0_0_40px_rgba(59,130,246,0.2)]"
        >
          <div className="absolute inset-0 bg-blue-400 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
          <span className="relative text-white font-black text-2xl italic font-orbitron">LOCAL 1V1 (OFFLINE)</span>
        </button>
      </div>

      <div className="mt-12 text-white/40 text-sm font-medium uppercase tracking-[0.3em] flex gap-8">
        <span>No Cheating AI</span>
        <span>•</span>
        <span>Stamina Parity</span>
        <span>•</span>
        <span>Epic Bosses</span>
      </div>

      {/* Floating particles */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {[...Array(20)].map((_, i) => (
          <div 
            key={i}
            className="absolute bg-white/10 rounded-full animate-pulse"
            style={{
              width: Math.random() * 4 + 2 + 'px',
              height: Math.random() * 4 + 2 + 'px',
              left: Math.random() * 100 + '%',
              top: Math.random() * 100 + '%',
              animationDelay: Math.random() * 5 + 's',
              animationDuration: Math.random() * 5 + 3 + 's'
            }}
          />
        ))}
      </div>
    </div>
  );
};

export default MenuScreen;
