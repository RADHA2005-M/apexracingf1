
import React from 'react';
import { RaceState } from '../types';
import { AI_DRIVERS } from '../constants';

interface HUDProps {
  state: RaceState;
  trackName: string;
}

const HUD: React.FC<HUDProps> = ({ state, trackName }) => {
  const speedKmh = Math.floor(state.speed / 40);
  const timeFormatted = (state.time).toFixed(2);
  const progress = Math.min(100, (state.distance / 12000) * 100); 

  // RPM LEDs
  const rpmPercent = Math.min(1, state.rpm / 14000);
  const numLeds = 18;
  const activeLeds = Math.floor(rpmPercent * numLeds);

  // G-Force (Simulated based on steering and speed)
  const gForceX = state.steeringAngle * (speedKmh / 150);
  const gForceY = (state.speed / 12000) * 1.5;

  const opponentsAhead = state.opponents?.filter(o => o.distance > state.distance).length || 0;
  const rank = opponentsAhead + 1;

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-10 font-racing text-white select-none">
      {/* Broadcast Style Top Banner */}
      <div className="flex justify-between items-start">
        <div className="flex flex-col gap-0 shadow-2xl">
          <div className="bg-red-600 px-6 py-2 skew-x-[-15deg] border-l-8 border-white">
            <h2 className="text-xl font-black skew-x-[15deg] uppercase tracking-tighter">{trackName}</h2>
          </div>
          <div className="bg-black/80 backdrop-blur-md px-4 py-1 skew-x-[-15deg] border-l-4 border-red-600 mt-1">
             <span className="text-[10px] font-black text-white skew-x-[15deg] inline-block uppercase tracking-widest">
               <i className="fa-solid fa-trophy mr-2 text-yellow-500"></i> POS {rank} / {AI_DRIVERS.length + 1}
             </span>
          </div>
        </div>

        <div className="flex flex-col items-end">
          <div className="bg-black/90 backdrop-blur-xl px-8 py-3 skew-x-[15deg] border-r-8 border-cyan-500 shadow-2xl">
            <p className="text-4xl font-mono font-black skew-x-[-15deg] tabular-nums text-white">{timeFormatted}</p>
          </div>
          <div className="bg-cyan-600/90 px-4 py-1 skew-x-[15deg] mt-1">
             <span className="text-[10px] font-black text-black skew-x-[-15deg] inline-block uppercase tracking-[0.3em]">LIVE DATA</span>
          </div>
        </div>
      </div>

      {/* Central Shift Indicator */}
      <div className="absolute top-[12%] left-1/2 -translate-x-1/2 flex flex-col items-center">
        <div className="flex gap-1.5 p-2 bg-black/40 rounded-full backdrop-blur-xl border border-white/5">
          {Array.from({ length: numLeds }).map((_, i) => {
            let colorClass = "bg-gray-800";
            if (i < activeLeds) {
              if (i < 6) colorClass = "bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.8)]";
              else if (i < 12) colorClass = "bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.8)]";
              else colorClass = "bg-purple-500 shadow-[0_0_15px_rgba(168,85,247,1)] animate-pulse";
            }
            return (
              <div key={i} className={`w-3 h-5 rounded-sm transition-all duration-75 ${colorClass}`} />
            );
          })}
        </div>
      </div>

      {/* Bottom Telemetry Cluster */}
      <div className="flex justify-between items-end gap-16">
        {/* Left: ERS & Tires */}
        <div className="w-64 space-y-4 bg-black/40 backdrop-blur-2xl p-6 rounded-t-3xl border-x border-t border-white/10 shadow-2xl">
           <div>
             <div className="flex justify-between text-[9px] font-black text-cyan-400 uppercase tracking-widest mb-2">
                <span>ERS CHARGE</span>
                <span>{Math.floor(state.turboCharge)}%</span>
             </div>
             <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
               <div className="h-full bg-cyan-500 transition-all duration-100 shadow-[0_0_10px_cyan]" style={{ width: `${state.turboCharge}%` }} />
             </div>
           </div>
           
           <div className="flex justify-between items-center pt-2">
              <div className="flex flex-col items-center gap-1">
                 <div className={`w-3 h-8 rounded ${state.damage > 50 ? 'bg-red-600' : 'bg-green-500'}`}></div>
                 <span className="text-[7px] font-black text-gray-500">FL</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                 <div className={`w-3 h-8 rounded ${state.damage > 50 ? 'bg-red-600' : 'bg-green-500'}`}></div>
                 <span className="text-[7px] font-black text-gray-500">FR</span>
              </div>
              <div className="w-px h-10 bg-white/10 mx-2"></div>
              <div className="text-center">
                 <p className="text-[9px] font-black text-gray-500 uppercase">CHASSIS</p>
                 <p className={`text-xl font-black ${state.damage > 30 ? 'text-red-500' : 'text-green-400'}`}>{100 - Math.floor(state.damage)}%</p>
              </div>
           </div>
        </div>

        {/* Center: Velocity & Gear */}
        <div className="flex items-center gap-12 pb-2">
           <div className="flex flex-col items-center">
              <span className="text-[12px] text-gray-400 font-black uppercase mb-[-10px]">GEAR</span>
              <span className="text-[10rem] font-black italic text-white drop-shadow-[0_10px_30px_rgba(255,255,255,0.2)]">{state.gear}</span>
           </div>
           <div className="flex flex-col items-start border-l border-white/20 pl-12">
              <div className="flex items-baseline gap-4">
                 <span className="text-8xl font-black italic tracking-tighter tabular-nums">{speedKmh}</span>
                 <span className="text-3xl font-black text-red-600 italic">KM/H</span>
              </div>
              <div className="flex gap-4 mt-2">
                <div className="flex items-center gap-2">
                   <div className="w-16 h-2 bg-white/5 rounded-full overflow-hidden">
                      <div className="h-full bg-red-600" style={{ width: `${(state.speed / 12000) * 100}%` }}></div>
                   </div>
                   <span className="text-[8px] font-black text-red-500">THR</span>
                </div>
              </div>
           </div>
        </div>

        {/* Right: G-Force & Sector */}
        <div className="w-64 space-y-4 bg-black/40 backdrop-blur-2xl p-6 rounded-t-3xl border-x border-t border-white/10 shadow-2xl flex flex-col items-center">
           <div className="relative w-20 h-20 border border-white/10 rounded-full flex items-center justify-center">
              <div className="absolute w-full h-px bg-white/5"></div>
              <div className="absolute h-full w-px bg-white/5"></div>
              <div 
                className="w-3 h-3 bg-red-600 rounded-full shadow-[0_0_10px_red] transition-transform duration-75"
                style={{ transform: `translate(${gForceX * 20}px, ${-gForceY * 10}px)` }}
              ></div>
              <span className="absolute -top-4 text-[7px] font-black text-gray-500">G-FORCE</span>
           </div>
           
           <div className="w-full">
              <div className="flex justify-between text-[9px] font-black text-gray-400 mb-1">
                 <span>TRACK PROGRESS</span>
                 <span className="text-white">{Math.floor(progress)}%</span>
              </div>
              <div className="h-1 bg-white/10 rounded-full">
                 <div className="h-full bg-white transition-all duration-300" style={{ width: `${progress}%` }}></div>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
};

export default HUD;
