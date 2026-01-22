
import React, { useEffect, useState } from 'react';
import { Track, Car } from '../types';

interface RaceIntroProps {
  track: Track;
  car: Car;
  briefing: string;
  onReady: () => void;
}

const RaceIntro: React.FC<RaceIntroProps> = ({ track, car, briefing, onReady }) => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    setVisible(true);
    const timer = setTimeout(onReady, 6000); // Auto-start after 6s or manual click
    return () => clearTimeout(timer);
  }, [onReady]);

  return (
    <div className={`fixed inset-0 z-[150] bg-black flex flex-col items-center justify-center p-8 transition-opacity duration-1000 ${visible ? 'opacity-100' : 'opacity-0'}`}>
      <div className="absolute inset-0 overflow-hidden opacity-20 pointer-events-none">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-red-600/20 via-transparent to-transparent"></div>
        <div className="grid grid-cols-12 h-full w-full">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="border-r border-white/5 h-full"></div>
          ))}
        </div>
      </div>

      <div className="max-w-5xl w-full relative z-10">
        <div className="flex flex-col lg:flex-row gap-12 items-center lg:items-end mb-12">
          <div className="flex-1 text-center lg:text-left">
            <h3 className="text-red-600 font-black tracking-[0.5em] text-xs mb-2 uppercase">Current Event • Season 2025</h3>
            <h1 className="text-7xl lg:text-9xl font-black italic tracking-tighter font-racing uppercase leading-none mb-4">
              {track.name}
            </h1>
            <div className="flex flex-wrap gap-4 justify-center lg:justify-start">
              <span className="px-4 py-1 bg-white/10 rounded-full text-[10px] font-bold uppercase tracking-widest border border-white/10">Length: {track.length}m</span>
              <span className="px-4 py-1 bg-white/10 rounded-full text-[10px] font-bold uppercase tracking-widest border border-white/10">Type: {track.type}</span>
              <span className="px-4 py-1 bg-red-600/20 text-red-500 rounded-full text-[10px] font-bold uppercase tracking-widest border border-red-500/20">Diff: {track.difficulty}</span>
            </div>
          </div>
          
          <div className="w-64 h-64 border-2 border-white/10 rounded-full flex items-center justify-center relative group">
             <div className="absolute inset-0 bg-red-600/5 rounded-full animate-ping"></div>
             <i className={`fa-solid ${track.type === 'CITY' ? 'fa-city' : 'fa-flag-checkered'} text-6xl text-white/20`}></i>
             <div className="absolute -bottom-4 bg-black px-6 py-2 border border-white/10 rounded-full text-[10px] font-black tracking-widest uppercase">
               Circuit Layout
             </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
          <div className="lg:col-span-2 bg-white/[0.03] border-l-4 border-cyan-500 p-8 rounded-r-3xl backdrop-blur-md">
            <h4 className="text-cyan-500 text-[10px] font-black uppercase tracking-[0.3em] mb-4 flex items-center gap-2">
              <i className="fa-solid fa-headset"></i> Race Engineer Comms
            </h4>
            <p className="text-2xl font-serif italic text-white/90 leading-relaxed">
              {briefing || "Telemetry synchronized. Systems green. We're ready when you are, driver."}
            </p>
          </div>

          <div className="bg-white/[0.03] border border-white/10 p-8 rounded-3xl backdrop-blur-md">
            <h4 className="text-gray-500 text-[10px] font-black uppercase tracking-[0.3em] mb-6">Chassis Specs</h4>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-[10px] text-gray-400 font-bold uppercase">Model</span>
                <span className="text-sm font-bold font-racing italic">{car.name}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[10px] text-gray-400 font-bold uppercase">Power Unit</span>
                <span className="text-sm font-bold">1.6L V6 Hybrid</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[10px] text-gray-400 font-bold uppercase">Compound</span>
                <span className="text-xs font-bold text-red-500">Soft (C5)</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center gap-6">
          <button 
            onClick={onReady}
            className="px-16 py-6 bg-red-600 hover:bg-red-700 text-white font-black text-xl font-racing italic tracking-widest rounded-full shadow-[0_20px_50px_rgba(220,38,38,0.3)] transition-all hover:scale-110 active:scale-95 group"
          >
            CONFIRM START <i className="fa-solid fa-chevron-right ml-4 group-hover:translate-x-2 transition-transform"></i>
          </button>
          <p className="text-[10px] text-gray-600 font-bold uppercase tracking-[0.4em] animate-pulse">Syncing with race control...</p>
        </div>
      </div>
    </div>
  );
};

export default RaceIntro;
