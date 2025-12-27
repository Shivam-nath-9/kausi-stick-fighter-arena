
import React, { useState, useEffect, useCallback, useRef } from 'react';
import GameCanvas from './components/GameCanvas';
import UIOverlay from './components/UIOverlay';
import MenuScreen from './components/MenuScreen';
import CharacterSelect from './components/CharacterSelect';
import MobileControls from './components/MobileControls';
import { GameState, Character, FighterStats } from './types';
import { CHARACTERS, INITIAL_PLAYER_STATS } from './constants';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [level, setLevel] = useState(1);
  const [isLocalPvp, setIsLocalPvp] = useState(false);
  
  const [selectedCharacter, setSelectedCharacter] = useState<Character>(CHARACTERS[0]);
  const [selectedCharacterP2, setSelectedCharacterP2] = useState<Character>(CHARACTERS[1]);
  
  const [playerCurrentStats, setPlayerCurrentStats] = useState<FighterStats>(CHARACTERS[0].stats);
  const [opponentCurrentStats, setOpponentCurrentStats] = useState<FighterStats>(INITIAL_PLAYER_STATS);
  
  const mobileInput = useRef<Record<string, boolean | number>>({});

  const handleStartMenu = (pvp: boolean = false) => {
    setIsLocalPvp(pvp);
    setGameState(GameState.CHARACTER_SELECT);
  };

  const handleSelectCharacter = (char: Character) => {
    if (gameState === GameState.CHARACTER_SELECT) {
      setSelectedCharacter(char);
      setPlayerCurrentStats({ ...char.stats });
      if (isLocalPvp) {
        setGameState(GameState.CHARACTER_SELECT_P2);
      } else {
        startNextLevel(1);
      }
    } else if (gameState === GameState.CHARACTER_SELECT_P2) {
      setSelectedCharacterP2(char);
      setOpponentCurrentStats({ ...char.stats });
      setGameState(GameState.PLAYING);
    }
  };

  const startNextLevel = (lvl: number) => {
    setLevel(lvl);
    if (!isLocalPvp && lvl % 5 === 0) {
      setGameState(GameState.BOSS_INTRO);
    } else {
      setGameState(GameState.PLAYING);
    }
  };

  const resetStats = (char1: Character, char2: Character) => {
    setPlayerCurrentStats({
      ...char1.stats,
      health: char1.stats.maxHealth,
      stamina: char1.stats.maxStamina,
      damageBuffer: 0
    });
    setOpponentCurrentStats({
      ...char2.stats,
      health: char2.stats.maxHealth,
      stamina: char2.stats.maxStamina,
      damageBuffer: 0
    });
  };

  const handleLevelComplete = useCallback(() => {
    if (isLocalPvp) {
        setGameState(GameState.LEVEL_COMPLETE);
    } else {
        const nextLvl = level + 1;
        setLevel(nextLvl);
        setGameState(GameState.LEVEL_COMPLETE);
    }
    resetStats(selectedCharacter, selectedCharacterP2);
  }, [selectedCharacter, selectedCharacterP2, isLocalPvp, level]);

  const handleGameOver = () => {
    setGameState(GameState.GAME_OVER);
  };

  const handleReset = () => {
    setLevel(1);
    setIsLocalPvp(false);
    setGameState(GameState.MENU);
  };

  const handleStatsUpdate = useCallback((playerStats: FighterStats, aiStats: FighterStats) => {
    setPlayerCurrentStats({ ...playerStats });
    setOpponentCurrentStats({ ...aiStats });
  }, []);

  const handleMobileInput = (input: Record<string, boolean | number>) => {
    mobileInput.current = input;
  };

  return (
    <div className="relative w-screen h-screen bg-black flex items-center justify-center overflow-hidden">
      {gameState === GameState.MENU && (
        <MenuScreen onStart={(pvp) => handleStartMenu(pvp)} />
      )}

      {(gameState === GameState.CHARACTER_SELECT || gameState === GameState.CHARACTER_SELECT_P2) && (
        <CharacterSelect 
          onSelect={handleSelectCharacter} 
          onBack={() => setGameState(GameState.MENU)} 
          isP2={gameState === GameState.CHARACTER_SELECT_P2}
        />
      )}

      {(gameState === GameState.PLAYING || gameState === GameState.LEVEL_COMPLETE || gameState === GameState.BOSS_INTRO) && (
        <>
          <GameCanvas 
            level={level} 
            playerCharacter={selectedCharacter}
            player2Character={isLocalPvp ? selectedCharacterP2 : undefined}
            onGameOver={handleGameOver} 
            onLevelComplete={handleLevelComplete}
            onStatsUpdate={handleStatsUpdate}
            gameState={gameState}
            onIntroComplete={() => setGameState(GameState.PLAYING)}
            mobileInputRef={mobileInput}
            isLocalPvp={isLocalPvp}
          />
          <UIOverlay 
            level={level} 
            playerStats={playerCurrentStats} 
            opponentStats={opponentCurrentStats}
            playerName={selectedCharacter.name}
            playerColor={selectedCharacter.color}
            opponentName={isLocalPvp ? selectedCharacterP2.name : 'Opponent'}
            isPvp={isLocalPvp}
            isIntro={gameState === GameState.BOSS_INTRO}
          />
          {gameState === GameState.PLAYING && (
            <MobileControls onInput={handleMobileInput} isPvp={isLocalPvp} />
          )}
        </>
      )}

      {gameState === GameState.LEVEL_COMPLETE && (
        <div className="absolute inset-0 bg-black/80 flex flex-col items-center justify-center z-50 animate-in fade-in duration-500 backdrop-blur-sm">
          <h1 className="text-6xl md:text-8xl font-orbitron font-black text-yellow-400 mb-4 italic tracking-tighter drop-shadow-[0_0_30px_rgba(250,204,21,0.4)]">
            {isLocalPvp ? "ROUND OVER" : `LEVEL ${level - 1} CLEARED!`}
          </h1>
          <p className="text-white text-xl md:text-2xl mb-8 font-orbitron tracking-widest opacity-80">
            {isLocalPvp ? "Ready for another match?" : "You are becoming a legend."}
          </p>
          <div className="flex gap-4">
            <button 
                onClick={() => {
                    resetStats(selectedCharacter, selectedCharacterP2);
                    startNextLevel(level);
                }}
                className="px-10 py-5 bg-yellow-500 hover:bg-yellow-400 text-black font-black font-orbitron rounded-lg transition-transform active:scale-95 shadow-2xl"
            >
                {isLocalPvp ? "REMATCH" : "NEXT FIGHT"}
            </button>
            <button 
                onClick={handleReset}
                className="px-10 py-5 bg-white/10 hover:bg-white/20 text-white font-black font-orbitron rounded-lg transition-transform border border-white/20"
            >
                MENU
            </button>
          </div>
        </div>
      )}

      {gameState === GameState.GAME_OVER && (
        <div className="absolute inset-0 bg-red-950/95 flex flex-col items-center justify-center z-50 animate-in fade-in zoom-in duration-300 backdrop-blur-md">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,0,0,0.1)_0%,transparent_70%)] pointer-events-none"></div>
          <h1 className="text-8xl md:text-[160px] font-orbitron font-black text-red-600 mb-4 italic tracking-tighter drop-shadow-[0_0_60px_rgba(220,38,38,0.8)] animate-pulse">
            DEFEATED
          </h1>
          <div className="h-1 w-64 bg-red-600 mb-8 blur-[1px]"></div>
          <p className="text-white text-2xl md:text-3xl mb-12 font-orbitron tracking-[0.6em] uppercase opacity-70">
            {isLocalPvp ? `${selectedCharacterP2.name} WAS VICTORIOUS` : `DIED AT LEVEL ${level}`}
          </p>
          <div className="flex flex-col items-center gap-6">
            <button 
                onClick={handleReset}
                className="px-14 py-7 bg-red-600 hover:bg-red-500 text-white font-black font-orbitron text-2xl rounded-full transition-all hover:scale-110 shadow-[0_0_50px_rgba(220,38,38,0.5)] active:scale-95"
            >
                RESTART FROM LEVEL 1
            </button>
            <button 
                onClick={handleReset}
                className="text-white/40 hover:text-white uppercase tracking-widest text-sm font-bold border-b border-transparent hover:border-white/20 transition-all"
            >
                Return to character selection
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
