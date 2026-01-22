
import React, { useState, useEffect, useCallback } from 'react';
import { GameView, Track, Car, RaceState, UpgradeStats } from './types';
import { TRACKS, CARS } from './constants';
import Menu from './components/Menu';
import Garage from './components/Garage';
import GameCanvas from './components/GameCanvas';
import HUD from './components/HUD';
import RaceIntro from './components/RaceIntro';
import { getEngineerBriefing, getPostRaceCommentary, getStrategicAdvice } from './services/geminiService';
import { audioService } from './services/audioService';

const App: React.FC = () => {
  const [view, setView] = useState<GameView>(GameView.MENU);
  const [isShowingIntro, setIsShowingIntro] = useState(false);
  const [selectedTrack, setSelectedTrack] = useState<Track>(TRACKS[0]);
  
  const [cars, setCars] = useState<Car[]>(CARS);
  const [selectedCarId, setSelectedCarId] = useState<string>(CARS[0].id);
  const selectedCar = cars.find(c => c.id === selectedCarId) || cars[0];

  const [currentRaceState, setCurrentRaceState] = useState<RaceState | null>(null);
  const [briefing, setBriefing] = useState<string>('');
  const [commentary, setCommentary] = useState<string>('');
  const [advice, setAdvice] = useState<string>('');
  const [isPaused, setIsPaused] = useState(false);
  const [hudState, setHudState] = useState<RaceState | null>(null);
  
  const [showSettings, setShowSettings] = useState(false);
  const [masterVol, setMasterVol] = useState(0.5);
  const [sfxEnabled, setSfxEnabled] = useState(true);
  const [musicEnabled, setMusicEnabled] = useState(true);

  const startRace = async () => {
    audioService.resume();
    // Fetch briefing first
    const text = await getEngineerBriefing(selectedTrack, selectedCar);
    setBriefing(text);
    setIsShowingIntro(true);
  };

  const handleFinishIntro = () => {
    setIsShowingIntro(false);
    setView(GameView.RACING);
    setIsPaused(false);
    // Briefing text remains visible on HUD briefly
    setTimeout(() => setBriefing(''), 5000);
  };

  const finishRace = async (finalState: RaceState) => {
    setCurrentRaceState(finalState);
    setView(GameView.RESULTS);
    const [comm, adv] = await Promise.all([
      getPostRaceCommentary(selectedTrack, finalState),
      getStrategicAdvice(selectedTrack, selectedCar, finalState)
    ]);
    setCommentary(comm);
    setAdvice(adv);
  };

  const handleUpdate = useCallback((state: RaceState) => {
    setHudState(state);
  }, []);

  const updateCarStats = (carId: string, newStats: UpgradeStats) => {
    setCars(prev => prev.map(c => c.id === carId ? { ...c, stats: newStats } : c));
  };

  useEffect(() => {
    audioService.setVolumes(masterVol, 0.5, 0.3);
  }, [masterVol]);

  useEffect(() => {
    audioService.toggleSfx(sfxEnabled);
  }, [sfxEnabled]);

  useEffect(() => {
    audioService.toggleMusic(musicEnabled);
  }, [musicEnabled]);

  return (
    <div className="relative w-full h-screen bg-[#050505] select-none text-white overflow-hidden">
      {view === GameView.MENU && (
        <Menu 
          selectedTrack={selectedTrack}
          selectedCar={selectedCar}
          onSelectTrack={setSelectedTrack}
          onSelectCar={(car) => setSelectedCarId(car.id)}
          onStart={startRace}
          onGoToGarage={() => setView(GameView.GARAGE)}
        />
      )}

      {isShowingIntro && (
        <RaceIntro 
          track={selectedTrack} 
          car={selectedCar} 
          briefing={briefing} 
          onReady={handleFinishIntro} 
        />
      )}

      {view === GameView.GARAGE && (
        <Garage 
          car={selectedCar}
          onUpdateStats={(stats) => updateCarStats(selectedCar.id, stats)}
          onBack={() => setView(GameView.MENU)}
        />
      )}

      {view === GameView.RACING && !isShowingIntro && (
        <>
          <GameCanvas 
            track={selectedTrack} 
            car={selectedCar} 
            onFinish={finishRace}
            onUpdate={handleUpdate}
            isPaused={isPaused} 
          />
          
          <div className="absolute inset-0 pointer-events-none">
             {briefing && (
               <div className="absolute top-12 left-1/2 -translate-x-1/2 flex flex-col items-center">
                  <div className="bg-black/90 border-t-2 border-cyan-500 p-4 rounded shadow-2xl max-w-sm animate-in fade-in slide-in-from-top-4 duration-500 pointer-events-auto">
                    <p className="text-cyan-400 text-[9px] font-black mb-1 tracking-widest uppercase">Engineer Insight</p>
                    <p className="italic text-xs leading-relaxed">"{briefing}"</p>
                  </div>
               </div>
             )}
             {hudState && <HUD state={hudState} trackName={selectedTrack.name} />}
          </div>

          <div className="absolute top-6 right-6 flex gap-3 pointer-events-auto items-center">
             <button onClick={() => setShowSettings(!showSettings)} className="w-10 h-10 rounded-full bg-white/5 hover:bg-white/20 flex items-center justify-center border border-white/10 transition-all active:scale-90">
               <i className="fa-solid fa-gear text-xs"></i>
             </button>
             <button onClick={() => { setIsPaused(!isPaused); audioService.resume(); }} className={`w-12 h-12 rounded-full flex items-center justify-center border transition-all active:scale-90 ${isPaused ? 'bg-red-600 border-red-500 shadow-lg shadow-red-600/20' : 'bg-white/10 border-white/20'}`}>
               <i className={`fa-solid ${isPaused ? 'fa-play' : 'fa-pause'}`}></i>
             </button>
          </div>

          {showSettings && (
            <div className="absolute top-20 right-6 bg-black/90 border border-white/10 rounded-2xl p-6 w-72 backdrop-blur-2xl shadow-2xl animate-in slide-in-from-top-4 duration-300 z-50">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xs font-black tracking-widest flex items-center gap-2 uppercase">Audio Settings</h3>
                <button onClick={() => setShowSettings(false)} className="text-gray-500 hover:text-white"><i className="fa-solid fa-xmark"></i></button>
              </div>
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between text-[9px] mb-2 font-black opacity-40 uppercase tracking-widest">
                    <span>Volume</span>
                    <span>{Math.floor(masterVol * 100)}%</span>
                  </div>
                  <input type="range" min="0" max="1" step="0.01" value={masterVol} onChange={(e) => setMasterVol(parseFloat(e.target.value))} className="w-full accent-cyan-500 h-1 bg-white/10 rounded-full appearance-none cursor-pointer" />
                </div>
                <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                  <span className="text-[10px] font-black opacity-40 uppercase tracking-widest">SFX</span>
                  <button onClick={() => setSfxEnabled(!sfxEnabled)} className={`w-12 h-6 rounded-full relative transition-colors ${sfxEnabled ? 'bg-cyan-500' : 'bg-white/10'}`}>
                    <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow-lg transition-all ${sfxEnabled ? 'right-1' : 'left-1'}`}></div>
                  </button>
                </div>
              </div>
            </div>
          )}

          {isPaused && (
            <div className="absolute inset-0 bg-black/60 backdrop-blur-md flex flex-col items-center justify-center z-[100] animate-in fade-in duration-300">
               <div className="text-center">
                  <h2 className="text-8xl font-black italic tracking-tighter mb-8 font-racing text-white/90">PAUSED</h2>
                  <div className="flex gap-4">
                     <button onClick={() => setIsPaused(false)} className="px-12 py-4 bg-red-600 hover:bg-red-700 text-white font-bold rounded-full transition-all hover:scale-105 active:scale-95">RESUME</button>
                     <button onClick={() => setView(GameView.MENU)} className="px-12 py-4 bg-white/10 hover:bg-white/20 text-white font-bold rounded-full transition-all hover:scale-105 active:scale-95">EXIT</button>
                  </div>
               </div>
            </div>
          )}
        </>
      )}

      {view === GameView.RESULTS && currentRaceState && (
        <div className="fixed inset-0 bg-[#050505] z-[200] flex flex-col items-center justify-center p-8 animate-in fade-in duration-1000 overflow-y-auto">
           <div className="max-w-4xl w-full text-center py-12">
              <h2 className="text-6xl font-black italic tracking-tighter font-racing mb-2 text-red-600 drop-shadow-[0_0_20px_rgba(220,38,38,0.5)]">CHEQUERED FLAG</h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-12">
                 <div className="bg-white/5 border border-white/10 rounded-3xl p-8 text-left">
                    <h3 className="text-xs font-black text-cyan-400 tracking-[0.3em] uppercase mb-6">Telemetry</h3>
                    <div className="space-y-6">
                       <div className="flex justify-between items-end border-b border-white/5 pb-4"><span className="text-[10px] text-gray-500 font-bold uppercase">Time</span><span className="text-3xl font-mono text-white font-black">{currentRaceState.time.toFixed(3)}s</span></div>
                       <div className="flex justify-between items-end border-b border-white/5 pb-4"><span className="text-[10px] text-gray-500 font-bold uppercase">Condition</span><span className={`text-xl font-bold ${currentRaceState.damage > 50 ? 'text-red-500' : 'text-green-400'}`}>{100 - Math.floor(currentRaceState.damage)}%</span></div>
                    </div>
                 </div>
                 <div className="bg-white/5 border border-white/10 rounded-3xl p-8 text-left flex flex-col">
                    <h3 className="text-xs font-black text-red-500 tracking-[0.3em] uppercase mb-6">Analysis</h3>
                    {commentary ? <p className="text-xl italic font-serif leading-relaxed text-white/90 mb-8">"{commentary}"</p> : <div className="animate-pulse text-gray-600 text-[10px] font-black uppercase tracking-widest">Processing...</div>}
                    {advice && <div className="mt-auto bg-black/40 p-5 rounded-2xl border border-white/5"><h4 className="text-[9px] font-black text-gray-500 uppercase mb-3">Engineer Advice</h4><div className="text-xs text-gray-300 space-y-2 whitespace-pre-line">{advice}</div></div>}
                 </div>
              </div>
              <div className="flex gap-6 justify-center">
                 <button onClick={() => { setCommentary(''); setAdvice(''); setView(GameView.MENU); }} className="px-12 py-5 bg-white/5 border border-white/10 text-white font-black text-sm uppercase tracking-widest rounded-full hover:bg-white/10">Return to Hub</button>
                 <button onClick={() => { setCommentary(''); setAdvice(''); startRace(); }} className="px-12 py-5 bg-red-600 text-white font-black text-sm uppercase tracking-widest rounded-full hover:bg-red-700">Replay Race</button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default App;
