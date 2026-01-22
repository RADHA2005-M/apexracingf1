
export class AudioService {
  private ctx: AudioContext | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private secondaryOsc: OscillatorNode | null = null;
  private windGain: GainNode | null = null;
  private screechOsc: OscillatorNode | null = null;
  private screechGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private isSfxEnabled = true;
  private isMusicEnabled = true;
  private musicVolume = 0.2;

  constructor() {
    try {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.masterGain = this.ctx.createGain();
      this.masterGain.connect(this.ctx.destination);
      this.initEngine();
      this.initWind();
      this.initScreech();
      this.initMusic();
    } catch (e) {
      console.warn("Web Audio API not supported", e);
    }
  }

  private initEngine() {
    if (!this.ctx || !this.masterGain) return;
    this.engineOsc = this.ctx.createOscillator();
    this.engineOsc.type = 'sawtooth';
    this.engineGain = this.ctx.createGain();
    this.engineGain.gain.value = 0;
    this.secondaryOsc = this.ctx.createOscillator();
    this.secondaryOsc.type = 'square';
    const secondaryGain = this.ctx.createGain();
    secondaryGain.gain.value = 0.3;
    this.secondaryOsc.connect(secondaryGain);
    secondaryGain.connect(this.engineGain);
    this.engineOsc.connect(this.engineGain);
    this.engineGain.connect(this.masterGain);
    this.engineOsc.start();
    this.secondaryOsc.start();
  }

  private initWind() {
    if (!this.ctx || !this.masterGain) return;
    const bufferSize = 4096;
    const node = this.ctx.createScriptProcessor(bufferSize, 1, 1);
    node.onaudioprocess = (e) => {
      const output = e.outputBuffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) output[i] = Math.random() * 2 - 1;
    };
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 500;
    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0;
    node.connect(filter);
    filter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
  }

  private initScreech() {
    if (!this.ctx || !this.masterGain) return;
    this.screechOsc = this.ctx.createOscillator();
    this.screechOsc.type = 'triangle';
    this.screechGain = this.ctx.createGain();
    this.screechGain.gain.value = 0;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1000;
    this.screechOsc.connect(filter);
    filter.connect(this.screechGain);
    this.screechGain.connect(this.masterGain);
    this.screechOsc.start();
  }

  private initMusic() {
    if (!this.ctx || !this.masterGain) return;
    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.value = this.isMusicEnabled ? this.musicVolume : 0;
    this.musicGain.connect(this.masterGain);
  }

  private playTone(freq: number, duration: number, volume: number) {
    if (!this.ctx || !this.masterGain || !this.isSfxEnabled) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  }

  public playBeep() { this.playTone(440, 0.2, 0.2); }
  public playStartBeep() { this.playTone(880, 0.5, 0.3); }

  public updateEngine(speed: number, maxSpeed: number, isBraking: boolean, isTurbo: boolean) {
    if (!this.ctx || !this.engineOsc || !this.engineGain || !this.secondaryOsc || !this.windGain || !this.screechGain) return;
    if (!this.isSfxEnabled) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
      this.windGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
      this.screechGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1);
      return;
    }
    const ratio = speed / maxSpeed;
    const gearRpm = 80 + (ratio * 400) + ((ratio * 7) % 1) * 200;
    this.engineOsc.frequency.setTargetAtTime(gearRpm, this.ctx.currentTime, 0.05);
    this.secondaryOsc.frequency.setTargetAtTime(gearRpm * 2, this.ctx.currentTime, 0.05);
    this.engineGain.gain.setTargetAtTime(0.1 + ratio * 0.2 + (isTurbo ? 0.2 : 0), this.ctx.currentTime, 0.1);
    this.windGain.gain.setTargetAtTime(ratio * 0.15, this.ctx.currentTime, 0.2);
    this.screechGain.gain.setTargetAtTime(isBraking && speed > 1000 ? 0.1 : 0, this.ctx.currentTime, 0.05);
  }

  public playGearShift() {
    if (!this.ctx || !this.engineOsc || !this.isSfxEnabled) return;
    const now = this.ctx.currentTime;
    this.engineOsc.frequency.setValueAtTime(this.engineOsc.frequency.value * 0.8, now);
    this.engineOsc.frequency.exponentialRampToValueAtTime(this.engineOsc.frequency.value, now + 0.1);
  }

  public toggleMusic(enabled: boolean) {
    this.isMusicEnabled = enabled;
    if (this.musicGain && this.ctx) this.musicGain.gain.setTargetAtTime(enabled ? this.musicVolume : 0, this.ctx.currentTime, 0.5);
  }

  public toggleSfx(enabled: boolean) { this.isSfxEnabled = enabled; }
  public setVolumes(master: number, sfx: number, music: number) { if (this.masterGain && this.ctx) this.masterGain.gain.setTargetAtTime(master, this.ctx.currentTime, 0.1); this.musicVolume = music; }
  public resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); }
}

export const audioService = new AudioService();
