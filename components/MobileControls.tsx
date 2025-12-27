
import React, { useState, useRef, useEffect, useCallback } from 'react';

interface MobileControlsProps {
  onInput: (input: Record<string, boolean | number>) => void;
  isPvp?: boolean;
}

interface ControlSetProps {
  id: string;
  mirrored?: boolean;
  onUpdate: (key: string, value: boolean | number) => void;
}

const ControlSet: React.FC<ControlSetProps> = ({ id, mirrored = false, onUpdate }) => {
  const [joystickPos, setJoystickPos] = useState({ x: 0, y: 0 });
  const [isJoystickActive, setIsJoystickActive] = useState(false);
  const joystickBaseRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);

  const handleJoystickMove = (e: React.PointerEvent) => {
    if (!isJoystickActive || pointerIdRef.current !== e.pointerId || !joystickBaseRef.current) return;
    
    const rect = joystickBaseRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    let dx = e.clientX - centerX;
    let dy = e.clientY - centerY;
    
    const distance = Math.sqrt(dx * dx + dy * dy);
    const maxRadius = 55; // Radius for the boundary
    
    if (distance > maxRadius) {
      dx *= maxRadius / distance;
      dy *= maxRadius / distance;
    }
    
    setJoystickPos({ x: dx, y: dy });

    // Thresholds for triggering binary movements
    const threshold = 12;
    onUpdate(`${id}_ArrowLeft`, dx < -threshold);
    onUpdate(`${id}_ArrowRight`, dx > threshold);
    onUpdate(`${id}_ArrowUp`, dy < -threshold * 1.5);
    onUpdate(`${id}_ArrowDown`, dy > threshold);

    // ANALOG VALUES (-1 to 1)
    onUpdate(`${id}_JoystickX`, dx / maxRadius);
    onUpdate(`${id}_JoystickY`, dy / maxRadius);
  };

  const startJoystick = (e: React.PointerEvent) => {
    e.preventDefault();
    const target = e.currentTarget as HTMLElement;
    target.setPointerCapture(e.pointerId);
    pointerIdRef.current = e.pointerId;
    setIsJoystickActive(true);
    
    // Immediate response on start
    const rect = target.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    handleJoystickMove(e);
  };

  const stopJoystick = (e: React.PointerEvent) => {
    if (pointerIdRef.current !== e.pointerId) return;
    
    setIsJoystickActive(false);
    setJoystickPos({ x: 0, y: 0 });
    pointerIdRef.current = null;
    
    // Reset all joystick related inputs
    onUpdate(`${id}_ArrowLeft`, false);
    onUpdate(`${id}_ArrowRight`, false);
    onUpdate(`${id}_ArrowUp`, false);
    onUpdate(`${id}_ArrowDown`, false);
    onUpdate(`${id}_JoystickX`, 0);
    onUpdate(`${id}_JoystickY`, 0);
  };

  const renderBtn = (label: string, keySuffix: string, color: string) => (
    <div
      onPointerDown={(e) => {
        e.preventDefault();
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        onUpdate(`${id}_${keySuffix}`, true);
      }}
      onPointerUp={(e) => {
        e.preventDefault();
        onUpdate(`${id}_${keySuffix}`, false);
      }}
      onPointerCancel={(e) => {
        e.preventDefault();
        onUpdate(`${id}_${keySuffix}`, false);
      }}
      className="w-11 h-11 md:w-16 md:h-16 rounded-full border-2 flex items-center justify-center active:scale-75 transition-all shadow-lg select-none touch-none backdrop-blur-md"
      style={{ borderColor: `${color}44`, backgroundColor: `${color}11` }}
    >
      <span className="font-orbitron font-black text-white text-[9px] md:text-xs text-center leading-none pointer-events-none drop-shadow-[0_0_5px_rgba(255,255,255,0.5)]">
        {label}
      </span>
    </div>
  );

  return (
    <div className={`w-full flex items-end justify-between px-8 py-6 ${mirrored ? 'rotate-180 mb-auto' : 'mt-auto'}`}>
      {/* Joystick */}
      <div 
        ref={joystickBaseRef}
        onPointerDown={startJoystick}
        onPointerMove={handleJoystickMove}
        onPointerUp={stopJoystick}
        onPointerCancel={stopJoystick}
        className="w-28 h-28 md:w-36 md:h-36 rounded-full bg-white/5 border-2 border-white/10 flex items-center justify-center backdrop-blur-xl relative touch-none select-none"
      >
        {/* Visual energy line */}
        {isJoystickActive && (
           <div 
             className="absolute bg-white/20 origin-left pointer-events-none"
             style={{
               width: `${Math.sqrt(joystickPos.x**2 + joystickPos.y**2)}px`,
               height: '2px',
               left: '50%',
               top: '50%',
               transform: `rotate(${Math.atan2(joystickPos.y, joystickPos.x)}rad)`
             }}
           />
        )}

        {/* Boundary Guide */}
        <div className="absolute inset-4 rounded-full border border-white/5 pointer-events-none"></div>
        
        {/* Thumb Knob */}
        <div 
          className={`w-14 h-14 md:w-16 md:h-16 rounded-full border-2 shadow-2xl pointer-events-none transition-all duration-75 ease-out flex items-center justify-center ${isJoystickActive ? 'bg-white/30 border-white/60 scale-110' : 'bg-white/10 border-white/20'}`} 
          style={{ transform: `translate(${joystickPos.x}px, ${joystickPos.y}px)` }} 
        >
          <div className="w-4 h-4 rounded-full bg-white/80 blur-[2px] animate-pulse"></div>
        </div>
      </div>
      
      {/* Buttons Grid */}
      <div className="grid grid-cols-4 gap-2 md:gap-4 max-w-[240px] md:max-w-none">
        {renderBtn('JAB', 'Jab', '#f59e0b')}
        {renderBtn('KICK', 'Kick', '#f59e0b')}
        {renderBtn('UPPER', 'Upper', '#f59e0b')}
        {renderBtn('DASH', 'Dash', '#ffffff')}
        
        {renderBtn('SWORD', 'Sword', '#fbbf24')}
        {renderBtn('BEAM', 'Beam', '#60a5fa')}
        {renderBtn('SPHERE', 'Sphere', '#60a5fa')}
        {renderBtn('DRAGON', 'Dragon', '#ef4444')}
        
        {renderBtn('VOID', 'Void', '#a855f7')}
        {renderBtn('OMNI', 'Omni', '#fbbf24')}
      </div>
    </div>
  );
};

const MobileControls: React.FC<MobileControlsProps> = ({ onInput, isPvp = false }) => {
  const activeKeys = useRef<Record<string, boolean | number>>({});

  const handleUpdate = useCallback((key: string, value: boolean | number) => {
    if (activeKeys.current[key] === value) return;
    activeKeys.current[key] = value;
    // Creating a new object to ensure the ref reference change if it were being watched, 
    // although GameCanvas uses the ref directly.
    onInput({ ...activeKeys.current });
  }, [onInput]);

  return (
    <div className="absolute inset-0 pointer-events-none z-40 flex flex-col justify-between">
      {isPvp ? (
        <>
          <div className="pointer-events-auto w-full">
            <ControlSet id="P2" mirrored={true} onUpdate={handleUpdate} />
          </div>
          <div className="pointer-events-auto w-full">
            <ControlSet id="P1" onUpdate={handleUpdate} />
          </div>
        </>
      ) : (
        <div className="pointer-events-auto w-full mt-auto">
          <ControlSet id="P1" onUpdate={handleUpdate} />
        </div>
      )}
    </div>
  );
};

export default MobileControls;
