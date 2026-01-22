
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GAME_CONSTANTS } from '../constants';
import { Engine } from '../gameEngine';
import { Track, Car, RaceState, TrackType } from '../types';
import { audioService } from '../services/audioService';

interface GameCanvasProps {
  track: Track;
  car: Car;
  onFinish: (finalState: RaceState) => void;
  onUpdate: (state: RaceState) => void;
  isPaused: boolean;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ track, car, onFinish, onUpdate, isPaused }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>();
  const lastGear = useRef<number>(1);
  const [countdown, setCountdown] = useState<number | string | null>(null);
  const countdownRef = useRef<number | string | null>(null);

  const stats = car.stats;
  const stateRef = useRef<RaceState>({
    distance: 0,
    speed: 0,
    maxSpeed: GAME_CONSTANTS.MAX_SPEED + (stats.engine * 400) + (stats.aero * 100),
    acceleration: GAME_CONSTANTS.ACCEL + (stats.engine * 200) + (stats.boost * 100),
    grip: 1 + (stats.tires * 0.08) + (stats.aero * 0.05),
    position: 0,
    lap: 1,
    time: 0,
    isFinished: false,
    isTurboActive: false,
    turboCharge: 100,
    steeringAngle: 0,
    shake: 0,
    rpm: 800,
    gear: 1,
    damage: 0
  });

  const keys = useRef<Record<string, boolean>>({});
  const segments = useRef<any[]>([]);
  const trackLength = useRef(0);
  const particles = useRef<{x: number, y: number, vx: number, vy: number, life: number, size: number, color: string, alpha: number, type?: string}[]>([]);

  const resetTrack = useCallback(() => {
    const segs: any[] = [];
    const addSegment = (curve: number, y: number) => {
      const n = segs.length;
      const segment: any = {
        index: n,
        world: { y, z: n * GAME_CONSTANTS.SEGMENT_LENGTH },
        camera: { x: 0, y: 0, z: 0 },
        screen: { scale: 0, x: 0, y: 0, w: 0 },
        curve,
        sprites: [],
        color: Math.floor(n / GAME_CONSTANTS.RUMBLE_LENGTH) % 2 ? 
          { road: track.colors.road, grass: track.colors.grass, rumble: track.colors.rumble, lane: '#FFF' } : 
          { road: track.colors.road, grass: track.colors.grass, rumble: '#EEE' }
      };

      const prob = Math.random();
      if (prob > 0.8) {
        const side = Math.random() > 0.5 ? 1 : -1;
        let sprite;
        if (track.type === TrackType.FOREST) {
          sprite = { type: 'tree', w: 200, h: 400 + Math.random() * 200, color: '#1B3022', x: side * (1.5 + Math.random() * 2) };
        } else if (track.type === TrackType.CITY || track.type === TrackType.NIGHT) {
          sprite = { type: 'building', w: 400, h: 600 + Math.random() * 1000, color: '#333', x: side * 2.5 };
        } else if (track.type === TrackType.DESERT) {
          sprite = { type: 'dune', w: 1200, h: 400, color: '#C2B280', x: side * 4 };
        }
        if (sprite) segment.sprites.push(sprite);
      }
      segs.push(segment);
    };

    const addRoad = (enter: number, hold: number, leave: number, curve: number, y: number) => {
      for (let i = 0; i < enter; i++) addSegment(Engine.easeIn(0, curve, i / enter), Engine.easeIn(0, y, i / enter));
      for (let i = 0; i < hold; i++) addSegment(curve, y);
      for (let i = 0; i < leave; i++) addSegment(Engine.easeInOut(curve, 0, i / leave), Engine.easeInOut(y, 0, i / leave));
    };

    const totalSectors = Math.floor(track.length / 100);
    for (let s = 0; s < totalSectors; s++) {
      addRoad(40, 80, 40, (Math.random() - 0.5) * 8, (Math.random() - 0.5) * 1000);
    }
    segments.current = segs;
    trackLength.current = segs.length * GAME_CONSTANTS.SEGMENT_LENGTH;
  }, [track]);

  const startCountdown = useCallback(() => {
    let count = 3;
    setCountdown(count);
    countdownRef.current = count;
    audioService.playBeep();
    const timer = setInterval(() => {
      count--;
      if (count > 0) {
        setCountdown(count);
        countdownRef.current = count;
        audioService.playBeep();
      } else if (count === 0) {
        setCountdown('GO!');
        countdownRef.current = 'GO!';
        audioService.playStartBeep();
      } else {
        setCountdown(null);
        countdownRef.current = null;
        clearInterval(timer);
      }
    }, 1000);
  }, []);

  useEffect(() => {
    resetTrack();
    startCountdown();
    const handleKeyDown = (e: KeyboardEvent) => { keys.current[e.code] = true; audioService.resume(); };
    const handleKeyUp = (e: KeyboardEvent) => keys.current[e.code] = false;
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => { window.removeEventListener('keydown', handleKeyDown); window.removeEventListener('keyup', handleKeyUp); };
  }, [resetTrack, startCountdown]);

  const addParticle = (x: number, y: number, color: string, isExhaust = false, type = 'default') => {
    particles.current.push({
      x, y,
      vx: isExhaust ? (Math.random() - 0.5) * 40 : (Math.random() - 0.5) * 200,
      vy: isExhaust ? Math.random() * 80 : -Math.random() * 150,
      life: isExhaust ? 0.4 : 0.8,
      size: isExhaust ? 3 + Math.random() * 5 : 2 + Math.random() * 3,
      color,
      alpha: 1,
      type
    });
  };

  const update = (dt: number) => {
    if (isPaused || stateRef.current.isFinished || (countdownRef.current && countdownRef.current !== 'GO!')) {
      audioService.updateEngine(0, stateRef.current.maxSpeed, false, false);
      return;
    }

    const s = stateRef.current;
    s.time += dt;
    const playerSegment = Engine.findSegment(segments.current, s.distance + GAME_CONSTANTS.CAMERA_HEIGHT);
    const speedPct = s.speed / s.maxSpeed;
    const dx = dt * (2.5 + stats.handling * 0.2) * speedPct;

    let targetSteering = 0;
    if (keys.current['ArrowLeft'] || keys.current['KeyA']) { s.position -= dx; targetSteering = -0.6; }
    if (keys.current['ArrowRight'] || keys.current['KeyD']) { s.position += dx; targetSteering = 0.6; }
    s.steeringAngle += (targetSteering - s.steeringAngle) * 0.15;

    s.position -= dx * speedPct * playerSegment.curve * (GAME_CONSTANTS.CENTRIFUGAL / (1 + stats.aero * 0.05));

    const barrierLimit = 1.15;
    if (Math.abs(s.position) > barrierLimit && s.speed > 1000) {
      const collisionIntensity = (Math.abs(s.position) - barrierLimit) * (s.speed / 500);
      s.damage = Math.min(100, s.damage + collisionIntensity * dt * 5);
      s.speed *= 0.985;
      if (Math.random() > 0.4) addParticle(GAME_CONSTANTS.WIDTH / 2 + (s.position > 0 ? 90 : -90), GAME_CONSTANTS.HEIGHT - 40, '#FFA500', false, 'spark');
    }

    const damageFactor = s.damage / 100;
    const finalMaxSpeed = (GAME_CONSTANTS.MAX_SPEED + (stats.engine * 400) + (stats.aero * 100)) * (1 - damageFactor * 0.4);
    const finalAccel = (GAME_CONSTANTS.ACCEL + (stats.engine * 200) + (stats.boost * 100)) * (1 - damageFactor * 0.3);

    const isBraking = keys.current['ArrowDown'] || keys.current['KeyS'];
    if (keys.current['ArrowUp'] || keys.current['KeyW']) { s.speed += finalAccel * dt; }
    else if (isBraking) { s.speed += (GAME_CONSTANTS.BRAKING - (stats.brakes * 600)) * dt; if (s.speed > 500) addParticle(GAME_CONSTANTS.WIDTH / 2 + (Math.random() - 0.5) * 60, GAME_CONSTANTS.HEIGHT - 30, '#FF4500'); }
    else { s.speed += GAME_CONSTANTS.DECEL * dt; }

    if ((s.position < -1 || s.position > 1) && s.speed > 1000) {
      s.speed += (GAME_CONSTANTS.OFF_ROAD_DECEL / (1 + stats.tires * 0.1)) * dt;
      addParticle(GAME_CONSTANTS.WIDTH / 2 + (s.position > 0 ? 80 : -80), GAME_CONSTANTS.HEIGHT - 30, track.colors.grass);
    }

    const isTurbo = !!(keys.current['Space'] && s.turboCharge > 0);
    if (isTurbo) {
      s.speed += finalAccel * (1.3 + (stats.boost * 0.15)) * dt;
      s.turboCharge -= (25 - stats.boost) * dt;
      s.isTurboActive = true;
      addParticle(GAME_CONSTANTS.WIDTH / 2 + (Math.random() - 0.5) * 15, GAME_CONSTANTS.HEIGHT - 20, '#00E5FF', true);
    } else {
      s.isTurboActive = false;
      if (s.turboCharge < 100) s.turboCharge += (4 + stats.boost * 0.2) * dt;
    }

    s.position = Math.max(-3, Math.min(3, s.position));
    s.speed = Math.max(0, Math.min(s.speed, finalMaxSpeed));
    s.distance += s.speed * dt;
    s.shake = ((s.speed / s.maxSpeed) * 3.5 / (1 + stats.suspension * 0.2)) + (damageFactor * 5);

    const gearSteps = 8;
    const currentGear = Math.max(1, Math.min(gearSteps, Math.floor((s.speed / finalMaxSpeed) * (gearSteps - 1)) + 1));
    s.gear = currentGear;
    s.rpm = 800 + ((s.speed % (finalMaxSpeed / gearSteps)) / (finalMaxSpeed / gearSteps)) * 14200;

    if (s.damage > 40 && Math.random() > 0.8) addParticle(GAME_CONSTANTS.WIDTH / 2, GAME_CONSTANTS.HEIGHT - 60, s.damage > 75 ? '#333' : '#999', true, 'smoke');

    audioService.updateEngine(s.speed, finalMaxSpeed, isBraking, isTurbo);
    if (currentGear !== lastGear.current) { audioService.playGearShift(); lastGear.current = currentGear; }

    particles.current.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; p.alpha = Math.max(0, p.life / 0.8); });
    particles.current = particles.current.filter(p => p.life > 0);
    onUpdate({ ...s });
    if (s.distance >= trackLength.current) { s.isFinished = true; onFinish(s); }
  };

  const drawDetailedCar = (ctx: CanvasRenderingContext2D, car: Car, state: RaceState) => {
    const x = GAME_CONSTANTS.WIDTH / 2;
    const y = GAME_CONSTANTS.HEIGHT - 100;
    const bounce = Math.sin(Date.now() / 40) * (1 + (state.speed / state.maxSpeed) * 4);
    const dmg = state.damage;
    const steer = state.steeringAngle;

    ctx.save();
    ctx.translate(x + (Math.random() - 0.5) * state.shake, y + bounce);
    ctx.rotate(steer * 8 * Math.PI / 180);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 60, 100, 30, 0, 0, Math.PI * 2);
    ctx.fill();

    const drawTire = (tx: number, ty: number, isFront = false) => {
      ctx.save();
      ctx.translate(tx, ty);
      if (isFront) ctx.rotate(steer * 0.3);
      // Main Tire
      ctx.fillStyle = '#0a0a0a';
      ctx.beginPath();
      ctx.roundRect(-16, -26, 32, 52, 6);
      ctx.fill();
      // Rim
      ctx.strokeStyle = car.color;
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#111';
      ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    };

    // Rear Tires
    drawTire(-60, 30);
    drawTire(60, 30);

    // Front Tires
    drawTire(-55, -45, true);
    drawTire(55, -45, true);

    // Main Chassis Base
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.moveTo(-45, 45); ctx.lineTo(45, 45); ctx.lineTo(15, -95); ctx.lineTo(-15, -95);
    ctx.closePath();
    ctx.fill();

    // Bodywork (Color)
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.moveTo(-32, 40);
    ctx.bezierCurveTo(-35, -20, -18, -80, -12, -90);
    ctx.lineTo(12, -90);
    ctx.bezierCurveTo(18, -80, 35, -20, 32, 40);
    ctx.fill();

    // Sidepods
    ctx.fillStyle = '#080808';
    ctx.beginPath();
    ctx.ellipse(-28, -10, 18, 40, 0.1, 0, Math.PI * 2);
    ctx.ellipse(28, -10, 18, 40, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.ellipse(-28, -10, 15, 35, 0.1, 0, Math.PI * 2);
    ctx.ellipse(28, -10, 15, 35, -0.1, 0, Math.PI * 2);
    ctx.fill();

    // Cockpit & Halo
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.ellipse(0, -35, 12, 25, 0, 0, Math.PI * 2);
    ctx.fill();
    // Halo bar
    ctx.strokeStyle = '#1a1a1a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-14, -40); ctx.quadraticCurveTo(0, -75, 14, -40);
    ctx.stroke();

    // Rear Wing
    const wingW = 75 + stats.aero * 2;
    ctx.fillStyle = '#050505';
    ctx.fillRect(-wingW/2, 45, wingW, 18);
    ctx.fillStyle = car.color;
    ctx.fillRect(-wingW/2, 48, wingW, 4);

    // Front Wing
    const fWingW = 85 + steer * 10;
    ctx.save();
    ctx.translate(steer * 5, -95);
    ctx.fillStyle = '#0a0a0a';
    // If damaged, make wing look bent
    if (dmg > 50) ctx.rotate(0.1);
    ctx.fillRect(-fWingW/2, 0, fWingW, 14);
    ctx.fillStyle = car.color;
    ctx.fillRect(-fWingW/2, 4, fWingW, 3);
    ctx.restore();

    // Carbon fiber damage effects
    if (dmg > 20) {
      ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.lineWidth = 2;
      for (let i = 0; i < dmg / 10; i++) {
        const dx = (Math.random() - 0.5) * 60;
        const dy = (Math.random() - 0.5) * 100;
        ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx + 10, dy + 10); ctx.stroke();
      }
    }

    ctx.restore();
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const s = stateRef.current;
    const speedPct = s.speed / s.maxSpeed;

    // Enhanced Motion Blur Effect
    if (speedPct > 0.75) {
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }

    const baseSegment = Engine.findSegment(segments.current, s.distance);
    const basePercent = (s.distance % GAME_CONSTANTS.SEGMENT_LENGTH) / GAME_CONSTANTS.SEGMENT_LENGTH;
    const playerY = Engine.easeInOut(baseSegment.world.y, Engine.findSegment(segments.current, baseSegment.index + 1).world.y, basePercent);
    
    let x = 0;
    let dx = -(baseSegment.curve * basePercent);

    // Sky
    const skyGrad = ctx.createLinearGradient(0, 0, 0, canvas.height / 2);
    skyGrad.addColorStop(0, track.colors.sky);
    skyGrad.addColorStop(1, track.type === TrackType.NIGHT ? '#0a0a1a' : '#E1E1E1');
    ctx.fillStyle = skyGrad; ctx.fillRect(0, 0, canvas.width, canvas.height / 2);

    // Dynamic Speed Lines
    if (speedPct > 0.6) {
       ctx.strokeStyle = `rgba(255,255,255,${(speedPct - 0.6) * 0.3})`;
       ctx.lineWidth = 1.5;
       for(let i=0; i<20; i++) {
         const sx = Math.random() * canvas.width;
         const sy = Math.random() * canvas.height;
         const len = 40 + Math.random() * 150 * speedPct;
         ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + (sx - canvas.width/2) * 0.15, sy + (sy - canvas.height/2) * 0.15); ctx.stroke();
       }
    }

    let maxy = canvas.height;
    for (let n = 0; n < GAME_CONSTANTS.DRAW_DISTANCE; n++) {
      const segment = segments.current[(baseSegment.index + n) % segments.current.length];
      segment.looped = segment.index < baseSegment.index;
      segment.fog = Engine.exponentialFog(n / GAME_CONSTANTS.DRAW_DISTANCE, 4);

      Engine.project(segment, (s.position * GAME_CONSTANTS.ROAD_WIDTH) - x, playerY + GAME_CONSTANTS.CAMERA_HEIGHT, s.distance - (segment.looped ? trackLength.current : 0), GAME_CONSTANTS.CAMERA_DEPTH, canvas.width, canvas.height, GAME_CONSTANTS.ROAD_WIDTH);
      x = x + dx; dx = dx + segment.curve;
      if ((segment.camera.z <= GAME_CONSTANTS.CAMERA_DEPTH) || (segment.screen.y >= maxy)) continue;
      if (n > 0) {
        const prev = segments.current[(baseSegment.index + n - 1) % segments.current.length];
        Engine.renderSegment(ctx, canvas.width, GAME_CONSTANTS.LANES, prev.screen.x, prev.screen.y, prev.screen.w, segment.screen.x, segment.screen.y, segment.screen.w, segment.fog, segment.color);
      }
      maxy = segment.screen.y;
    }

    for (let n = GAME_CONSTANTS.DRAW_DISTANCE - 1; n > 0; n--) {
      const segment = segments.current[(baseSegment.index + n) % segments.current.length];
      segment.sprites.forEach((sprite: any) => {
        const scale = segment.screen.scale;
        const destX = segment.screen.x + (scale * sprite.x * canvas.width / 2);
        Engine.renderSprite(ctx, canvas.width, canvas.height, 1, GAME_CONSTANTS.ROAD_WIDTH, sprite, scale, destX, segment.screen.y, (sprite.x < 0 ? -1 : 0), -1, segment.clip);
      });
    }

    // Particle Rendering
    particles.current.forEach(p => { ctx.globalAlpha = p.alpha; ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.fill(); });
    ctx.globalAlpha = 1.0;

    drawDetailedCar(ctx, car, s);
  };

  const loop = () => { update(GAME_CONSTANTS.STEP); draw(); requestRef.current = requestAnimationFrame(loop); };
  useEffect(() => { requestRef.current = requestAnimationFrame(loop); return () => cancelAnimationFrame(requestRef.current!); }, [track, car, isPaused]);

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-black overflow-hidden">
      <canvas ref={canvasRef} width={GAME_CONSTANTS.WIDTH} height={GAME_CONSTANTS.HEIGHT} className="max-w-full max-h-full object-contain" />
      {countdown !== null && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none animate-in zoom-in fade-in duration-300">
          <h1 className={`text-[12rem] font-black italic font-racing drop-shadow-[0_0_50px_rgba(0,0,0,0.5)] ${countdown === 'GO!' ? 'text-green-500 scale-125' : 'text-red-600'}`}>
            {countdown}
          </h1>
        </div>
      )}
    </div>
  );
};

export default GameCanvas;
