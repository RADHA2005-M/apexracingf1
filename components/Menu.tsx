
import React, { useEffect } from 'react';
import { TRACKS, CARS } from '../constants';
import { Track, Car } from '../types';

interface MenuProps {
  selectedTrack: Track;
  selectedCar: Car;
  onSelectTrack: (track: Track) => void;
  onSelectCar: (car: Car) => void;
  onStart: () => void;
  onGoToGarage: () => void;
}

const Menu: React.FC<MenuProps> = ({ selectedTrack, selectedCar, onSelectTrack, onSelectCar, onStart, onGoToGarage }) => {
  // Add keyboard listener to start the game
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        onStart();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onStart]);

  return (
    <div className="min-h-screen w-full bg-[#050505] text-white flex flex-col items-center p-8 lg:p-12 overflow-y-auto">
      <div className="max-w-6xl w-full">
        {/* Header Section */}
        <div className="flex flex-col items-center mb-12 lg:mb-20 text-center relative">
          <div className="absolute -top-10 text-[10vw] font-black opacity-[0.02] font-racing italic tracking-tighter select-none pointer-events-none">FORMULA</div>
          <h1 className="text-6xl lg:text-9xl font-black italic tracking-tighter text-transparent bg-clip-text bg-gradient-to-br from-red-600 via-orange-500 to-yellow-400 font-racing drop-shadow-[0_10px_30px_rgba(220,38,38,0.3)] leading-none animate-in slide-in-from-top-12 duration-1000">
            APEX FORMULA
          </h1>
          <div className="flex items-center gap-4 mt-4 animate-in fade-in zoom-in duration-700 delay-300">
            <span className="h-px w-12 bg-white/20"></span>
            <p className="text-gray-500 tracking-[0.5em] text-[10px] lg:text-xs font-bold uppercase">Pro Racing Series • 2025 Edition</p>
            <span className="h-px w-12 bg-white/20"></span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16">
          {/* Track Selection Card */}
          <section className="bg-white/[0.02] border border-white/5 p-6 lg:p-10 rounded-[2.5rem] backdrop-blur-xl animate-in slide-in-from-left-12 duration-1000">
            <h2 className="text-xl lg:text-2xl font-black mb-8 flex items-center gap-4 tracking-tighter italic font-racing text-red-600">
              <span className="w-8 h-8 rounded-lg bg-red-600/10 flex items-center justify-center text-sm not-italic font-sans">01</span>
              SELECT CIRCUIT
            </h2>
            <div className="space-y-4">
              {TRACKS.map((track) => (
                <button
                  key={track.id}
                  onClick={() => onSelectTrack(track)}
                  className={`w-full group relative overflow-hidden rounded-2xl border-2 transition-all duration-500 ${
                    selectedTrack.id === track.id 
                      ? 'border-red-600 bg-red-600/10 scale-[1.02] shadow-[0_0_30px_rgba(220,38,38,0.15)]' 
                      : 'border-white/5 bg-white/5 hover:border-white/20'
                  }`}
                >
                  <div className="flex p-5 lg:p-6 items-center gap-6 relative z-10">
                    <div className={`w-16 h-16 lg:w-20 lg:h-20 rounded-xl flex items-center justify-center text-2xl lg:text-3xl transition-colors ${selectedTrack.id === track.id ? 'bg-red-600 text-white' : 'bg-black/40 text-gray-400'}`}>
                       <i className={`fa-solid ${track.type === 'CITY' ? 'fa-city' : track.type === 'DESERT' ? 'fa-sun' : track.type === 'FOREST' ? 'fa-tree' : 'fa-moon'}`}></i>
                    </div>
                    <div className="text-left flex-1">
                      <div className="flex justify-between items-center mb-1">
                        <h3 className="text-lg lg:text-xl font-black font-racing italic tracking-tight">{track.name}</h3>
                        <span className={`text-[9px] font-black px-2 py-0.5 rounded-full border ${
                          track.difficulty === 'Easy' ? 'border-green-500/50 text-green-500 bg-green-500/5' : 
                          track.difficulty === 'Medium' ? 'border-yellow-500/50 text-yellow-500 bg-yellow-500/5' : 
                          'border-red-500/50 text-red-500 bg-red-500/5'
                        }`}>
                          {track.difficulty.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 line-clamp-1 font-medium tracking-wide">{track.description}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>

          {/* Car Selection Card */}
          <section className="bg-white/[0.02] border border-white/5 p-6 lg:p-10 rounded-[2.5rem] backdrop-blur-xl animate-in slide-in-from-right-12 duration-1000">
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-xl lg:text-2xl font-black flex items-center gap-4 tracking-tighter italic font-racing text-cyan-500">
                <span className="w-8 h-8 rounded-lg bg-cyan-500/10 flex items-center justify-center text-sm not-italic font-sans">02</span>
                YOUR MACHINE
              </h2>
              <button 
                onClick={onGoToGarage}
                className="px-4 py-2 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-500 text-[10px] font-black uppercase tracking-widest rounded-full border border-cyan-500/20 transition-all hover:scale-105 active:scale-95 shadow-lg shadow-cyan-500/5"
              >
                Go to Garage <i className="fa-solid fa-screwdriver-wrench ml-1"></i>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {CARS.map((car) => (
                <button
                  key={car.id}
                  onClick={() => onSelectCar(car)}
                  className={`group relative p-6 rounded-2xl border-2 transition-all duration-500 text-left flex flex-col justify-between min-h-[160px] ${
                    selectedCar.id === car.id 
                      ? 'border-cyan-500 bg-cyan-500/10 scale-[1.02] shadow-[0_0_30px_rgba(6,182,212,0.15)]' 
                      : 'border-white/5 bg-white/5 hover:border-white/20'
                  }`}
                >
                  <div className="relative">
                    <div 
                      className="w-10 h-10 rounded-full mb-4 shadow-xl border-2 border-white/20 transition-transform group-hover:scale-110 flex items-center justify-center"
                      style={{ backgroundColor: car.color, boxShadow: `0 0 20px ${car.color}44` }}
                    >
                       <i className="fa-solid fa-car-side text-white/50 text-xs"></i>
                    </div>
                    <h3 className="text-lg font-black font-racing italic tracking-tight leading-tight">{car.name}</h3>
                  </div>
                  
                  <div className="space-y-2 mt-4">
                    {Object.entries(car.stats).slice(0, 3).map(([key, val]) => (
                      <div key={key} className="flex items-center gap-2">
                        <span className="text-[8px] text-gray-600 w-12 uppercase font-black">{key}</span>
                        <div className="flex-1 h-0.5 bg-white/5 rounded-full overflow-hidden">
                          <div className={`h-full transition-all duration-700 ${selectedCar.id === car.id ? 'bg-cyan-500' : 'bg-white/20'}`} style={{ width: `${(val / 10) * 100}%` }}></div>
                        </div>
                      </div>
                    ))}
                  </div>
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* Start Button & Footer */}
        <div className="mt-16 lg:mt-24 flex flex-col items-center animate-in slide-in-from-bottom-12 duration-1000 delay-500">
           <button 
             onClick={onStart}
             className="relative px-20 py-8 bg-red-600 hover:bg-red-700 text-white font-black text-3xl font-racing italic tracking-tighter rounded-full animate-pulse-red shadow-[0_20px_60px_rgba(220,38,38,0.4)] transition-all hover:scale-110 active:scale-95 group overflow-hidden"
           >
             <span className="relative z-10 flex items-center gap-4">
               IGNITE ENGINE <i className="fa-solid fa-bolt-lightning text-yellow-400 group-hover:rotate-12 transition-transform"></i>
             </span>
             <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
           </button>
           
           <div className="mt-10 flex flex-col items-center gap-6">
             <div className="flex items-center gap-8 text-gray-500">
               <div className="flex items-center gap-2">
                 <kbd className="px-2 py-1 bg-white/5 border border-white/10 rounded text-xs font-mono">WASD</kbd>
                 <span className="text-[10px] font-bold uppercase tracking-widest">To Control</span>
               </div>
               <div className="flex items-center gap-2">
                 <kbd className="px-3 py-1 bg-white/5 border border-white/10 rounded text-xs font-mono italic">SPACE</kbd>
                 <span className="text-[10px] font-bold uppercase tracking-widest">For ERS Boost</span>
               </div>
             </div>
             
             <div className="flex items-center gap-2 text-cyan-500/60 animate-bounce">
                <kbd className="px-3 py-1 bg-cyan-500/10 border border-cyan-500/20 rounded text-[10px] font-black uppercase tracking-widest font-racing">Enter</kbd>
                <span className="text-[9px] font-black uppercase tracking-[0.2em]">Press to Start Immediately</span>
             </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default Menu;
