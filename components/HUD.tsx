
import React from 'react';
import { RaceState } from '../../types';

interface HUDProps {
  state: RaceState;
  trackName: string;
}

const HUD: React.FC<HUDProps> = ({ state, trackName }) => {
  const speedKmh = Math.floor(state.speed / 40);
  const timeFormatted = (state.time).toFixed(2);
  const progress = Math.min(100, (state.distance / 12000) * 100); 

  // RPM LEDs
  const rpmPercent = state.rpm / 15000;
  const numLeds = 15;
  const activeLeds = Math.floor(rpmPercent * numLeds);

  // Damage handling
  const integrity = 100 - Math.floor(state.damage);
  const integrityColor = integrity > 60 ? 'bg-green-500' : integrity > 25 ? 'bg-yellow-500' : 'bg-red-600';

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-8 font-racing text-white select-none">
      {/* TOP: Track & Time */}
      <div className="flex justify-between items-start">
        <div className="flex flex-col gap-1">
          <div className="bg-black/90 backdrop-blur-xl border-l-4 border-red-600 px-6 py-2 skew-x-[-12deg] shadow-2xl">
            <h2 className="text-2xl font-black tracking-tighter skew-x-[12deg] uppercase">{trackName}</h2>
          </div>
          <div className="bg-black/70 backdrop-blur-md px-3 py-1 self-start skew-x-[-12deg] mt-1">
             <span className="text-[10px] font-black text-gray-400 skew-x-[12deg] inline-block uppercase tracking-[0.2em]">Live Telemetry Feed</span>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1">
          <div className="bg-black/90 backdrop-blur-xl px-8 py-2 skew-x-[12deg] border-r-4 border-cyan-500 shadow-2xl">
            <p className="text-3xl font-mono font-black skew-x-[-12deg] tabular-nums text-cyan-400">{timeFormatted}s</p>
          </div>
          <div className="bg-black/70 backdrop-blur-md px-3 py-1 skew-x-[12deg] mt-1">
            <p className="text-[10px] font-black text-gray-400 skew-x-[-12deg] uppercase tracking-widest">LAP {state.lap}/1</p>
          </div>
        </div>
      </div>

      {/* CENTER: Shift Lights */}
      <div className="absolute top-[15%] left-1/2 -translate-x-1/2 flex flex-col items-center">
        <div className="flex gap-1.5 mb-2 bg-black/60 p-1.5 rounded-full backdrop-blur-xl border border-white/10">
          {Array.from({ length: numLeds }).map((_, i) => {
            let colorClass = "bg-gray-800";
            if (i < activeLeds) {
              if (i < 5) colorClass = "bg-green-500 shadow-[0_0_15px_rgba(34,197,94,1)]";
              else if (i < 10) colorClass = "bg-red-500 shadow-[0_0_15px_rgba(239,68,68,1)]";
              else colorClass = "bg-purple-500 shadow-[0_0_20px_rgba(168,85,247,1)]";
            }
            return (
              <div key={i} className={`w-3.5 h-3.5 rounded-full transition-all duration-75 ${colorClass}`} />
            );
          })}
        </div>
        <div className="flex gap-4">
          {state.isTurboActive && (
            <div className="animate-pulse text-cyan-400 text-[10px] font-black tracking-[0.3em] bg-cyan-400/20 px-6 py-1.5 rounded-full border border-cyan-400/50 backdrop-blur-md">
              ERS ACTIVE
            </div>
          )}
          {state.damage > 50 && (
            <div className="animate-bounce text-red-500 text-[10px] font-black tracking-[0.3em] bg-red-600/20 px-6 py-1.5 rounded-full border border-red-600/50 backdrop-blur-md">
              CHASSIS CRITICAL
            </div>
          )}
        </div>
      </div>

      {/* BOTTOM: Telemetry Display */}
      <div className="flex justify-between items-end gap-12">
        {/* Left: Energy Systems */}
        <div className="w-56 space-y-4 bg-black/60 backdrop-blur-xl p-6 rounded-3xl border border-white/10 shadow-2xl">
           <div>
             <div className="flex justify-between text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">
                <span>ERS Energy</span>
                <span className="text-cyan-400">{Math.floor(state.turboCharge)}%</span>
             </div>
             <div className="h-2 bg-black/40 rounded-full overflow-hidden border border-white/5">
               <div className="h-full bg-cyan-500 transition-all duration-100 shadow-[0_0_10px_rgba(6,182,212,0.8)]" style={{ width: `${state.turboCharge}%` }} />
             </div>
           </div>
           <div>
             <div className="flex justify-between text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">
                <span>Integrity</span>
                <span className={integrity < 30 ? 'text-red-500' : 'text-green-400'}>{integrity}%</span>
             </div>
             <div className="h-2 bg-black/40 rounded-full overflow-hidden border border-white/5">
               <div className={`h-full ${integrityColor} transition-all duration-500 shadow-lg`} style={{ width: `${integrity}%` }} />
             </div>
           </div>
        </div>

        {/* Center: Main Instrument Cluster */}
        <div className="flex items-center gap-10 pb-4">
           <div className="flex flex-col items-center">
              <span className="text-[11px] text-gray-500 font-black uppercase mb-1">Gear</span>
              <span className="text-8xl font-black italic text-white drop-shadow-[0_10px_20px_rgba(255,255,255,0.2)]">{state.gear}</span>
           </div>
           <div className="h-24 w-px bg-white/10 shadow-lg"></div>
           <div className="flex flex-col items-start">
              <span className="text-[11px] text-gray-500 font-black uppercase mb-1 tracking-widest">Velocity</span>
              <div className="flex items-baseline gap-3">
                 <span className="text-7xl font-black italic tracking-tighter tabular-nums">{speedKmh}</span>
                 <span className="text-2xl font-black text-red-600 italic">KM/H</span>
              </div>
           </div>
        </div>

        {/* Right: Race Progress */}
        <div className="w-56 space-y-4 bg-black/60 backdrop-blur-xl p-6 rounded-3xl border border-white/10 shadow-2xl">
           <div>
             <div className="flex justify-between text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">
                <span>Race Progress</span>
                <span className="text-red-500">{Math.floor(progress)}%</span>
             </div>
             <div className="h-2 bg-black/40 rounded-full overflow-hidden border border-white/5">
               <div className="h-full bg-red-600 transition-all duration-100 shadow-[0_0_10px_rgba(220,38,38,0.8)]" style={{ width: `${progress}%` }} />
             </div>
           </div>
           <div className="flex justify-between items-center text-[10px] font-black text-gray-500 tracking-tighter">
              <div className="flex gap-2 items-center uppercase"><i className="fa-solid fa-trophy text-yellow-500"></i> POS: 1/1</div>
              <div className="flex gap-2 items-center uppercase"><i className="fa-solid fa-flag-checkered"></i> SECTOR 3</div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default HUD;
