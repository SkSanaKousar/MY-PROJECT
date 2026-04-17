/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, VolumeX } from 'lucide-react';

const GRID_SIZE = 20;
// Speed in ms per tick
const GAME_SPEED = 120;

type Point = { x: number; y: number };

const tracks = [
  { id: 1, title: 'CYBER_PUNK_R0ute.sys', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3' },
  { id: 2, title: 'NE0N_D1VE.wav', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3' },
  { id: 3, title: 'GHOST_IN_M4CH1NE.exe', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3' },
];

export default function App() {
  // Game State
  const [snake, setSnake] = useState<Point[]>([{ x: 10, y: 10 }]);
  const [direction, setDirection] = useState<Point>({ x: 0, y: 0 }); // Started moving?
  const [food, setFood] = useState<Point>({ x: 5, y: 5 });
  const [score, setScore] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);

  // Audio State
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);

  const spawnFood = useCallback((currentSnake: Point[]) => {
    let newFood: Point;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE),
      };
      // Make sure food doesn't spawn on the snake
      const onSnake = currentSnake.some((segment) => segment.x === newFood.x && segment.y === newFood.y);
      if (!onSnake) break;
    }
    setFood(newFood);
  }, []);

  const resetGame = () => {
    setSnake([{ x: 10, y: 10 }]);
    setDirection({ x: 0, y: 0 });
    setScore(0);
    setGameOver(false);
    setGameStarted(false);
    spawnFood([{ x: 10, y: 10 }]);
  };

  // Game Loop
  useEffect(() => {
    if (!gameStarted || gameOver) return;

    const moveSnake = () => {
      setSnake((prevSnake) => {
        const head = prevSnake[0];
        const newHead = {
          x: head.x + direction.x,
          y: head.y + direction.y,
        };

        // Wall Collision
        if (
          newHead.x < 0 ||
          newHead.x >= GRID_SIZE ||
          newHead.y < 0 ||
          newHead.y >= GRID_SIZE
        ) {
          setGameOver(true);
          return prevSnake;
        }

        // Self Collision
        if (prevSnake.some((segment) => segment.x === newHead.x && segment.y === newHead.y)) {
          setGameOver(true);
          return prevSnake;
        }

        const newSnake = [newHead, ...prevSnake];

        // Food Collision
        if (newHead.x === food.x && newHead.y === food.y) {
          setScore((s) => s + 10);
          spawnFood(newSnake);
        } else {
          newSnake.pop(); // Remove tail
        }

        return newSnake;
      });
    };

    const intervalId = setInterval(moveSnake, GAME_SPEED);
    return () => clearInterval(intervalId);
  }, [direction, food, gameOver, gameStarted, spawnFood]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Prevent default scrolling for arrow keys
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }

      if (gameOver) {
        if (e.key === 'Enter' || e.key === ' ') resetGame();
        return;
      }

      const isReverse = (dir1: Point, dir2: Point) => {
        return dir1.x === -dir2.x && dir1.y === -dir2.y;
      };

      let newDir: Point | null = null;

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
          newDir = { x: 0, y: -1 };
          break;
        case 'ArrowDown':
        case 's':
          newDir = { x: 0, y: 1 };
          break;
        case 'ArrowLeft':
        case 'a':
          newDir = { x: -1, y: 0 };
          break;
        case 'ArrowRight':
        case 'd':
          newDir = { x: 1, y: 0 };
          break;
        default:
          return;
      }

      if (newDir) {
        if (!gameStarted) {
          setGameStarted(true);
          // Auto-play music if not playing on first interaction
          if (audioRef.current && !isPlaying) {
             audioRef.current.play().catch(() => {
                 // Autoplay was prevented
             });
             setIsPlaying(true);
          }
        }

        setDirection((prev) => {
          // Prevent 180 turns if length > 1
          if (snake.length > 1 && isReverse(prev, newDir!)) return prev;
          return newDir!;
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameOver, snake, gameStarted, isPlaying]);

  // Audio Controls
  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const nextTrack = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % tracks.length);
    setIsPlaying(true);
  };

  const prevTrack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + tracks.length) % tracks.length);
    setIsPlaying(true);
  };

  const toggleMute = () => {
    if (audioRef.current) {
        audioRef.current.muted = !isMuted;
        setIsMuted(!isMuted);
    }
  }

  useEffect(() => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.log("Audio play failed:", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [currentTrackIndex]); // Re-run play if track changes and was playing


  return (
    <div className="w-screen h-screen bg-[#050505] text-[#ffffff] overflow-hidden grid grid-cols-[300px_1fr] grid-rows-[70px_1fr_100px] leading-relaxed" style={{fontFamily: "'Helvetica Neue', Arial, sans-serif"}}>
      {/* Audio Element element */}
      <audio
        ref={audioRef}
        src={tracks[currentTrackIndex].url}
        onEnded={nextTrack}
        loop={false}
      />

      {/* Header */}
      <div className="col-span-2 row-start-1 row-span-1 border-b border-[#1a1a1a] px-[30px] flex items-center justify-between bg-[#080808]">
        <div className="text-[22px] font-extrabold tracking-[2px] uppercase logo-text">NeonSynth v1.0</div>
        <div className="text-[12px] text-[#666]">Status: <span className="text-[#00f3ff]">{isPlaying ? 'Online' : 'Standby'}</span></div>
      </div>

      {/* Sidebar - Playlist */}
      <div className="col-start-1 row-start-2 border-r border-[#1a1a1a] p-[25px] bg-[#080808] flex flex-col">
        <div className="text-[11px] uppercase tracking-[1.5px] text-[#666] mb-5 font-bold">Playlist</div>
        <div className="flex flex-col">
           {tracks.map((track, i) => (
              <div key={track.id} className={`flex items-center gap-[12px] p-[12px] rounded-lg mb-2 transition-all cursor-pointer ${i === currentTrackIndex ? 'playlist-item active' : 'playlist-item'}`} onClick={() => { setCurrentTrackIndex(i); setIsPlaying(true); }}>
                 <div className="w-10 h-10 bg-[#151515] rounded flex items-center justify-center text-[#333] text-sm flex-shrink-0">
                    {String(i + 1).padStart(2, '0')}
                 </div>
                 <div className="min-w-0">
                    <div className="text-[14px] font-semibold mb-[2px] truncate">{track.title}</div>
                    <div className="text-[12px] text-[#888]">AI Generator x{i + 1}</div>
                 </div>
              </div>
           ))}
        </div>
      </div>

      {/* Game Viewport */}
      <div className="game-viewport col-start-2 row-start-2 relative flex flex-col items-center justify-center">
          {/* Score Board */}
          <div className="absolute top-[30px] right-[40px] text-right">
              <div className="text-[32px] font-black score-font leading-none">{score.toString().padStart(4, '0')}</div>
              <div className="text-[10px] uppercase text-[#888] tracking-[1px] mt-1">Current Score</div>
          </div>

          {/* Snake Canvas Container */}
          <div 
              className="relative bg-[#000] border border-[#222] p-[1px]"
              style={{
                width: '500px',
                height: '400px',
              }}
          >
              {/* grid cells bg */}
              <div className="absolute inset-x-[1px] inset-y-[1px] grid" style={{ gridTemplateColumns: `repeat(${GRID_SIZE}, 1fr)`, gridTemplateRows: `repeat(${GRID_SIZE}, 1fr)` }}>
                 {Array.from({length: GRID_SIZE * GRID_SIZE}).map((_, i) => (
                    <div key={i} className="border-[0.5px] border-[#080808] rounded-[1px]"></div>
                 ))}
              </div>

              {/* Snake */}
              {snake.map((segment, index) => (
                  <div
                      key={index}
                      className={`absolute ${index === 0 ? 'snake-head' : 'snake-body'}`}
                      style={{
                          width: `${100 / GRID_SIZE}%`,
                          height: `${100 / GRID_SIZE}%`, // Actually grids in CSS were 20x16 but logic is 20x20. We keep logic GRID_SIZE
                          left: `${(segment.x / GRID_SIZE) * 100}%`,
                          top: `${(segment.y / GRID_SIZE) * 100}%`,
                          zIndex: 10,
                          borderRadius: '1px'
                      }}
                  />
              ))}

              {/* Food */}
              <div
                  className="food absolute z-5"
                  style={{
                      width: `${100 / GRID_SIZE}%`,
                      height: `${100 / GRID_SIZE}%`,
                      left: `${(food.x / GRID_SIZE) * 100}%`,
                      top: `${(food.y / GRID_SIZE) * 100}%`,
                  }}
              />

              {/* Start & Game Over Overlays */}
              {!gameStarted && !gameOver && (
                 <div className="absolute inset-0 bg-[#000]/60 flex items-center justify-center z-20">
                     <p className="text-[#00f3ff] text-sm tracking-widest uppercase">Press Any Arrow To Start</p>
                 </div>
              )}

              {gameOver && (
                 <div className="absolute inset-0 bg-[#000]/80 flex flex-col items-center justify-center z-20">
                    <h2 className="text-[#ff00ff] text-2xl font-bold uppercase tracking-widest mb-2" style={{textShadow: '0 0 10px rgba(255,0,255,0.4)'}}>Game Over</h2>
                    <button 
                       className="mt-4 px-6 py-2 text-sm text-[#000] bg-[#00f3ff] border-none rounded uppercase font-bold tracking-widest cursor-pointer hover:bg-white transition-colors"
                       onClick={resetGame}
                    >
                       Play Again
                    </button>
                 </div>
              )}
          </div>
          
          <div className="mt-[20px] text-[12px] text-[#444]">
               Use WASD to control snake &bull; SPACE to pause music
          </div>
      </div>

      {/* Controls Bar */}
      <div className="col-span-2 row-start-3 bg-[#0a0a0a] border-t border-[#1a1a1a] grid grid-cols-3 items-center px-[30px] relative">
         {/* Progress Bar */}
         <div className="absolute top-[-1px] left-0 right-0 h-[2px] bg-[#1a1a1a]">
             <div className="progress-inner h-full" style={{width: isPlaying ? '100%' : '35%', transition: 'width 2s ease'}}></div>
         </div>

         {/* Now Playing */}
         <div className="flex items-center gap-[15px]">
             <div className="w-[40px] h-[40px] bg-[#00f3ff] text-[#000] flex items-center justify-center rounded-[4px] text-lg leading-none">&#9835;</div>
             <div>
                 <div className="text-[14px] font-semibold">{tracks[currentTrackIndex].title}</div>
                 <div className="text-[11px] text-[#666]">AI Generator x{currentTrackIndex + 1}</div>
             </div>
         </div>

         {/* Playback Controls */}
         <div className="flex items-center justify-center gap-[25px]">
            <button className="text-[#fff] hover:text-[#00f3ff] cursor-pointer bg-transparent border-none outline-none flex items-center justify-center p-0" onClick={prevTrack}>
               <SkipBack size={20}/>
            </button>
            <button className="w-[48px] h-[48px] bg-[#fff] text-[#000] rounded-full flex items-center justify-center hover:scale-105 transition-transform border-none outline-none cursor-pointer p-0" onClick={togglePlay}>
                {isPlaying ? <Pause size={24} className="fill-current" /> : <Play size={24} className="fill-current" style={{marginLeft: '2px'}} />}
            </button>
            <button className="text-[#fff] hover:text-[#00f3ff] cursor-pointer bg-transparent border-none outline-none flex items-center justify-center p-0" onClick={nextTrack}>
               <SkipForward size={20}/>
            </button>
         </div>

         {/* Volume Controls */}
         <div className="flex items-center justify-end gap-[15px] text-[#666]">
            <button onClick={toggleMute} className="hover:text-white transition-colors cursor-pointer bg-transparent border-none outline-none flex items-center justify-center p-0" title="Toggle Mute">
                {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <div className="text-[12px]">{isMuted ? '0%' : '100%'}</div>
            <div className="w-[100px] h-[3px] bg-[#222] rounded-[2px] relative overflow-hidden">
               <div className="absolute left-0 top-0 h-full bg-[#666] rounded-[2px]" style={{width: isMuted ? '0%' : '100%'}}></div>
            </div>
         </div>
      </div>
    </div>
  );
}
