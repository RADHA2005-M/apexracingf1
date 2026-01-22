
import React, { useState } from 'react';
import { Car, UpgradeStats } from '../types';

interface GarageProps {
  car: Car;
  onUpdateStats: (stats: UpgradeStats) => void;
  onBack: () => void;
}

// Explicitly type the categories to avoid string inference issues and ensure id matches UpgradeStats keys
const UPGRADE_CATEGORIES: { id: keyof UpgradeStats; name: string; icon: string; description: string }[] = [
  { id: 'engine', name: 'Power Unit', icon: 'fa-engine', description: 'Increases top speed and acceleration.' },
  { id: 'tires', name: 'Compound', icon: 'fa-circle-notch', description: 'Improves mechanical grip and off-road stability.' },
  { id: 'aero', name: 'Aerodynamics', icon: 'fa-wind', description: 'Reduces drag and increases cornering downforce.' },
  { id: 'brakes', name: 'Carbon Brakes', icon: 'fa-gauge-high', description: 'Shortens stopping distance significantly.' },
  { id: 'suspension', name: 'Suspension', icon: 'fa-arrows-up-down', description: 'Improves stability on hills and bumps.' },
  { id: 'boost', name: 'ERS System', icon: 'fa-bolt-lightning', description: 'Enhances turbo duration and power.' },
  { id: 'handling', name: 'Steering Rack', icon: 'fa-crosshairs', description: 'Increases responsiveness and steering speed.' },
];

const Garage: React.FC<GarageProps> = ({ car, onUpdateStats, onBack }) => {
  const [tempStats, setTempStats] = useState<UpgradeStats>({ ...car.stats });

  // Ensure id is correctly typed as keyof UpgradeStats for arithmetic safety
  const handleUpgrade = (id: keyof UpgradeStats) => {
    if (tempStats[id] < 10) {
      const newStats = { ...tempStats, [id]: tempStats[id] + 1 };
      setTempStats(newStats);
      onUpdateStats(newStats);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#050505] text-white flex flex-col p-8 lg:p-12 overflow-y-auto animate-in fade-in duration-500">
      <div className="max-w-6xl w-full mx-auto">
        {/* Header */}
        <div className="flex justify-between items-end mb-12">
          <div>
            <h1 className="text-5xl font-black font-racing italic tracking-tighter text-cyan-500 uppercase">
              Pro Garage
            </h1>
            <p className="text-gray-500 tracking-[0.3em] text-[10px] font-bold uppercase mt-2">
              Optimization • Calibration • {car.name.toUpperCase()}
            </p>
          </div>
          <button 
            onClick={onBack}
            className="px-8 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full font-bold uppercase tracking-widest text-xs transition-all"
          >
            <i className="fa-solid fa-arrow-left mr-2"></i> Back to Hub
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left: Car Preview & Stats */}
          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white/[0.02] border border-white/5 p-8 rounded-[2.5rem] relative overflow-hidden group">
              <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/5 to-transparent"></div>
              <div className="relative z-10 flex flex-col items-center">
                <div 
                  className="w-32 h-32 rounded-full mb-6 shadow-[0_0_50px_rgba(255,255,255,0.1)] border-4 border-white/10 flex items-center justify-center overflow-hidden"
                  style={{ backgroundColor: car.color }}
                >
                   <i className="fa-solid fa-car-side text-5xl text-white/90"></i>
                </div>
                <h2 className="text-3xl font-black font-racing italic tracking-tight">{car.name}</h2>
                <div className="mt-8 w-full space-y-4">
                  {/* Iterate over stats with explicit keys for type safety */}
                  {(Object.keys(tempStats) as Array<keyof UpgradeStats>).map((key) => {
                    const val = tempStats[key];
                    return (
                      <div key={key}>
                        <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">
                          <span>{key}</span>
                          <span className="text-cyan-400">{val}/10</span>
                        </div>
                        <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-cyan-500 transition-all duration-500" 
                            style={{ width: `${(val / 10) * 100}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
            
            <div className="bg-red-600/10 border border-red-600/20 p-6 rounded-2xl">
               <p className="text-[10px] font-black uppercase tracking-widest text-red-500 mb-2">Technician Note</p>
               <p className="text-sm text-gray-400 leading-relaxed italic">
                 "Every adjustment counts. Prioritize Aerodynamics for city tracks and Engine power for desert sprints."
               </p>
            </div>
          </div>

          {/* Right: Upgrade Cards */}
          <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4">
            {UPGRADE_CATEGORIES.map((cat) => {
              const currentLevel = tempStats[cat.id];
              return (
                <div key={cat.id} className="bg-white/[0.02] border border-white/5 p-6 rounded-3xl hover:border-cyan-500/30 transition-all group relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 text-white/5 group-hover:text-cyan-500/10 transition-colors">
                    <i className={`fa-solid ${cat.icon} text-6xl`}></i>
                  </div>
                  <div className="relative z-10">
                    <h3 className="text-lg font-black font-racing italic tracking-tight mb-2 uppercase group-hover:text-cyan-400 transition-colors">{cat.name}</h3>
                    <p className="text-xs text-gray-500 mb-6 leading-relaxed">{cat.description}</p>
                    
                    <div className="flex items-center justify-between">
                      <div className="flex gap-1">
                        {Array.from({ length: 10 }).map((_, i) => (
                          <div 
                            key={i} 
                            className={`w-2 h-4 rounded-sm transition-all duration-300 ${
                              // Using strictly typed number currentLevel for safe comparison
                              i < currentLevel ? 'bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.5)]' : 'bg-white/10'
                            }`} 
                          />
                        ))}
                      </div>
                      <button 
                        onClick={() => handleUpgrade(cat.id)}
                        disabled={currentLevel >= 10}
                        className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                          currentLevel >= 10 
                            ? 'bg-white/5 text-gray-600 cursor-not-allowed' 
                            : 'bg-cyan-500 hover:bg-cyan-400 text-white shadow-lg active:scale-90'
                        }`}
                      >
                        <i className="fa-solid fa-plus"></i>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Garage;
