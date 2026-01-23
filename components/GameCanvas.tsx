
import React, { useEffect, useRef, useState, useCallback } from 'react';
import { GAME_CONSTANTS, AI_DRIVERS } from '../constants';
import { Engine } from '../gameEngine';
import { Track, Car, RaceState, TrackType, OpponentState } from '../types';
import { audioService } from '../services/audioService';

interface GameCanvasProps {
  track: Track;
  car: Car;
  onFinish: (finalState: RaceState) => void;
  onUpdate: (state: RaceState) => void;
  isPaused: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  alpha: number;
  type: 'smoke' | 'exhaust' | 'heat' | 'spark' | 'dirt';
  wobble?: number;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ track, car, onFinish, onUpdate, isPaused }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(undefined);
  const lastGear = useRef<number>(1);
  const [countdown, setCountdown] = useState<number | string | null>(null);
  const countdownRef = useRef<number | string | null>(null);

  const stats = car?.stats || { engine: 1, tires: 1, aero: 1, brakes: 1, boost: 1, suspension: 1, handling: 1 };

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
    damage: 0,
    opponents: []
  });

  // Cinematic variables
  const cameraInertiaX = useRef(0);
  const fovWarp = useRef(1);
  const cameraVibration = useRef(0);
  const heatHazeTimer = useRef(0);

  const keys = useRef<Record<string, boolean>>({});
  const segments = useRef<any[]>([]);
  const trackLength = useRef(0);
  const particles = useRef<Particle[]>([]);

  const addParticle = useCallback((x: number, y: number, color: string, type: Particle['type'] = 'exhaust', options: Partial<Particle> = {}) => {
    let life = options.life || (type === 'smoke' ? 1.5 : 0.4);
    particles.current.push({
      x, y,
      vx: options.vx ?? (Math.random() - 0.5) * (type === 'smoke' ? 100 : 40),
      vy: options.vy ?? (Math.random() * (type === 'smoke' ? -150 : 80)),
      life,
      maxLife: life,
      size: options.size ?? (type === 'smoke' ? 10 + Math.random() * 20 : 4 + Math.random() * 8),
      color,
      alpha: options.alpha ?? 1,
      type,
      wobble: Math.random() * Math.PI * 2
    });
  }, []);

  const initOpponents = useCallback(() => {
    const opponents: (OpponentState & { targetPosition: number, laneChangeTimer: number })[] = AI_DRIVERS.map((driver, i) => {
      const startDist = (i + 1) * 1200;
      return {
        id: `ai-${i}`,
        name: driver.name,
        color: driver.color,
        distance: startDist,
        position: (i % 2 === 0 ? -0.45 : 0.45),
        speed: 8000 + Math.random() * 3000,
        steeringAngle: 0,
        isPassed: false,
        targetPosition: (i % 2 === 0 ? -0.5 : 0.5),
        laneChangeTimer: 5 + Math.random() * 10
      };
    }) as any;
    stateRef.current.opponents = opponents;
  }, []);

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
      if (prob > 0.85) {
        const side = Math.random() > 0.5 ? 1 : -1;
        let sprite;
        if (track.type === TrackType.FOREST) {
          sprite = { type: 'tree', w: 300, h: 600 + Math.random() * 300, color: '#0d1a10', x: side * (2.2 + Math.random() * 3) };
        } else if (track.type === TrackType.CITY || track.type === TrackType.NIGHT) {
          sprite = { type: 'building', w: 500, h: 800 + Math.random() * 2000, color: '#111', x: side * 3.5 };
        } else if (track.type === TrackType.DESERT) {
          sprite = { type: 'dune', w: 2000, h: 500, color: '#3e352a', x: side * 6 };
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

    for (let s = 0; s < 100; s++) {
      addRoad(40, 80, 40, (Math.random() - 0.5) * 12, (Math.random() - 0.5) * 1500);
    }
    segments.current = segs;
    trackLength.current = segs.length * GAME_CONSTANTS.SEGMENT_LENGTH;
    initOpponents();
  }, [track, initOpponents]);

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

  const update = useCallback((dt: number) => {
    if (isPaused || stateRef.current.isFinished || (countdownRef.current && countdownRef.current !== 'GO!')) {
      audioService.updateEngine(0, stateRef.current.maxSpeed, false, false);
      return;
    }

    const s = stateRef.current;
    s.time += dt;
    const playerSegment = Engine.findSegment(segments.current, s.distance + GAME_CONSTANTS.CAMERA_HEIGHT);
    const speedPct = s.speed / s.maxSpeed;
    const dx = dt * (3.0 + stats.handling * 0.3) * speedPct;

    let targetSteering = 0;
    if (keys.current['ArrowLeft'] || keys.current['KeyA']) { s.position -= dx; targetSteering = -0.7; }
    if (keys.current['ArrowRight'] || keys.current['KeyD']) { s.position += dx; targetSteering = 0.7; }

    s.steeringAngle += (targetSteering - s.steeringAngle) * dt * 8;
    s.position -= (speedPct * dt * playerSegment.curve * GAME_CONSTANTS.CENTRIFUGAL);

    // Camera inertia and vibration logic
    cameraInertiaX.current += (s.steeringAngle * 60 - cameraInertiaX.current) * dt * 4;
    fovWarp.current += ((1 + speedPct * 0.45) - fovWarp.current) * dt * 2;
    
    // Engine vibration at high speeds and RPM
    cameraVibration.current = (speedPct * 2.5) + (s.isTurboActive ? 4 : 0);

    const accelerating = keys.current['ArrowUp'] || keys.current['KeyW'];
    const braking = keys.current['ArrowDown'] || keys.current['KeyS'];
    const turbo = !!(keys.current['Space'] && s.turboCharge > 0);

    // Physics
    if (accelerating) {
      s.speed += (s.acceleration * (turbo ? 1.6 : 1)) * dt;
      // Add subtle acceleration shake
      if (s.speed < s.maxSpeed * 0.4) s.shake = Math.max(s.shake, 2);
    } else if (braking) {
      s.speed += (GAME_CONSTANTS.BRAKING * 1.5) * dt;
    } else {
      s.speed += GAME_CONSTANTS.DECEL * dt;
    }

    // Turbo VFX
    if (turbo) {
      s.turboCharge = Math.max(0, s.turboCharge - dt * 25);
      s.isTurboActive = true;
      if (Math.random() > 0.4) {
        addParticle(GAME_CONSTANTS.WIDTH / 2 + (Math.random() - 0.5) * 40, GAME_CONSTANTS.HEIGHT - 80, '#00FFFF', 'exhaust', { vy: 200, life: 0.3, size: 5 });
      }
    } else {
      s.turboCharge = Math.min(100, s.turboCharge + dt * 5);
      s.isTurboActive = false;
    }

    // Tire Smoke & Dirt Logic
    const isBurnout = accelerating && s.speed < 4000;
    const isDrifting = Math.abs(s.steeringAngle) > 0.5 && s.speed > 6000;
    const isOffRoad = (s.position < -1.1 || s.position > 1.1);

    if ((isBurnout || isDrifting) && !isPaused) {
      const smokeColor = isOffRoad ? track.colors.grass : '#DDDDDD';
      const particleType = isOffRoad ? 'dirt' : 'smoke';
      // Left wheel smoke
      addParticle(GAME_CONSTANTS.WIDTH / 2 - 60, GAME_CONSTANTS.HEIGHT - 70, smokeColor, particleType, { alpha: 0.4, size: 8 + Math.random() * 15 });
      // Right wheel smoke
      addParticle(GAME_CONSTANTS.WIDTH / 2 + 60, GAME_CONSTANTS.HEIGHT - 70, smokeColor, particleType, { alpha: 0.4, size: 8 + Math.random() * 15 });
    }

    if (isOffRoad && s.speed > 1000) {
      s.speed += GAME_CONSTANTS.OFF_ROAD_DECEL * dt;
      s.damage = Math.min(100, s.damage + dt * 2);
      s.shake = Math.max(s.shake, 3);
    }

    s.speed = Math.max(0, Math.min(s.speed, turbo ? s.maxSpeed * 1.15 : s.maxSpeed));
    s.distance += s.speed * dt;

    const currentGear = Math.min(8, Math.floor((s.speed / s.maxSpeed) * 7.5) + 1);
    if (currentGear !== s.gear) {
        audioService.playGearShift();
        s.gear = currentGear;
    }
    s.rpm = 800 + ((s.speed % (s.maxSpeed / 8)) / (s.maxSpeed / 8)) * 14000;

    // AI logic
    s.opponents?.forEach((opt: any) => {
        opt.distance += opt.speed * dt;
        opt.laneChangeTimer -= dt;
        if (opt.laneChangeTimer <= 0) {
           opt.targetPosition = (Math.random() - 0.5) * 1.8;
           opt.laneChangeTimer = 4 + Math.random() * 8;
        }
        opt.position += (opt.targetPosition - opt.position) * dt * 0.5;
        if (Math.abs(s.distance - opt.distance) < 400 && Math.abs(s.position - opt.position) < 0.35) {
           s.speed *= 0.85;
           s.damage = Math.min(100, s.damage + 5);
           s.shake = 25; // Large shake on impact
           audioService.playBeep();
        }
    });

    // Heat Haze Generation
    heatHazeTimer.current += dt;
    if (s.speed > 0 && Math.random() > 0.3) {
      addParticle(GAME_CONSTANTS.WIDTH / 2, GAME_CONSTANTS.HEIGHT - 85, 'rgba(255,255,255,0.05)', 'heat', { 
        vy: -100 - Math.random() * 100, 
        vx: (Math.random() - 0.5) * 20, 
        size: 15 + Math.random() * 25, 
        life: 0.5 
      });
    }

    if (s.distance >= trackLength.current) { s.isFinished = true; onFinish(s); }
    onUpdate({ ...s });
    audioService.updateEngine(s.speed, s.maxSpeed, braking, s.isTurboActive);
  }, [isPaused, onFinish, onUpdate, stats, trackLength, track.colors.grass, addParticle]);

  const draw3DCar = useCallback((ctx: CanvasRenderingContext2D, carColor: string, x: number, y: number, state: RaceState, isPlayer: boolean) => {
    const steer = state.steeringAngle;
    const speedPct = state.speed / state.maxSpeed;
    const roll = steer * 0.15; // Body roll
    const tilt = speedPct * 0.05; // Pitch

    ctx.save();
    ctx.translate(x, y);
    
    const cinematicScale = isPlayer ? 1.0 + speedPct * 0.06 : 1.0;
    ctx.scale(cinematicScale, cinematicScale);
    
    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.beginPath();
    ctx.ellipse(0, 15, 125, 45, 0, 0, Math.PI * 2);
    ctx.fill();

    const drawComponent = (color: string, points: [number, number][], isGlow = false) => {
      ctx.fillStyle = color;
      if (isGlow) {
        ctx.shadowBlur = 15;
        ctx.shadowColor = color;
      }
      ctx.beginPath();
      ctx.moveTo(points[0][0], points[0][1]);
      for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      
      const grad = ctx.createLinearGradient(-50, -20, 50, 20);
      grad.addColorStop(0, 'rgba(255,255,255,0.2)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0)');
      grad.addColorStop(1, 'rgba(0,0,0,0.3)');
      ctx.fillStyle = grad;
      ctx.fill();
    };

    ctx.rotate(roll);
    ctx.translate(0, tilt * 25);

    // Rear Wing
    drawComponent('#0a0a0a', [[-72, -45], [72, -45], [72, -58], [-72, -58]]);
    ctx.fillStyle = carColor; ctx.fillRect(-72, -55, 144, 3);

    // Main Body
    drawComponent(carColor, [[-38, 35], [38, 35], [22, -75], [-22, -75]]);

    // Sidepods
    const sidepodCol = '#151515';
    drawComponent(sidepodCol, [[-48, 25], [-32, 25], [-18, -45], [-45, -15]]); 
    drawComponent(sidepodCol, [[48, 25], [32, 25], [18, -45], [45, -15]]);

    // Nose
    drawComponent(carColor, [[-14, -65], [14, -65], [9, -115], [-9, -115]]);

    // Front Wing
    drawComponent('#050505', [[-90, -110], [90, -110], [90, -122], [-90, -122]]);
    ctx.fillStyle = carColor; ctx.fillRect(-90, -118, 180, 2);

    // Wheels
    const drawWheel = (wx: number, wy: number, isFront: boolean) => {
        ctx.save();
        ctx.translate(wx, wy);
        if (isFront) ctx.rotate(steer * 0.45);
        ctx.fillStyle = '#0a0a0a';
        ctx.beginPath();
        ctx.roundRect(-20, -30, 40, 60, 10);
        ctx.fill();
        // Sidewall details
        ctx.strokeStyle = '#222'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(0, 0, 18, 0, Math.PI * 2); ctx.stroke();
        // Rim
        ctx.strokeStyle = carColor; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(0, 0, 12, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
    };

    drawWheel(-65, 12, false);
    drawWheel(65, 12, false);
    drawWheel(-58, -90, true);
    drawWheel(58, -90, true);

    // Engine Exhaust Glow
    if (state.speed > 1000) {
      const heatFactor = (state.rpm / 14000) * 0.6 + (state.isTurboActive ? 0.4 : 0);
      ctx.fillStyle = `rgba(255, 69, 0, ${heatFactor})`;
      ctx.beginPath(); ctx.arc(0, 32, 8, 0, Math.PI * 2); ctx.fill();
    }

    ctx.restore();
  }, []);

  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const s = stateRef.current;
    const speedPct = s.speed / s.maxSpeed;

    // Apply overall camera vibration based on speed and s.shake
    const totalShakeX = (s.shake > 0 ? (Math.random() - 0.5) * s.shake : 0) + (Math.random() - 0.5) * cameraVibration.current;
    const totalShakeY = (s.shake > 0 ? (Math.random() - 0.5) * s.shake : 0) + (Math.random() - 0.5) * cameraVibration.current;
    
    if (s.shake > 0) s.shake *= 0.92; // Decay impact shake

    ctx.save();
    ctx.translate(totalShakeX, totalShakeY);

    // Background Layer
    ctx.fillStyle = track.colors.sky;
    ctx.fillRect(-50, -50, canvas.width + 100, canvas.height + 100);

    const baseSegment = Engine.findSegment(segments.current, s.distance);
    const playerPercent = (s.distance % GAME_CONSTANTS.SEGMENT_LENGTH) / GAME_CONSTANTS.SEGMENT_LENGTH;
    const playerY = Engine.easeInOut(baseSegment.world.y, Engine.findSegment(segments.current, s.distance + GAME_CONSTANTS.SEGMENT_LENGTH).world.y, playerPercent);

    let maxy = canvas.height;
    let x = 0;
    let dx = -(baseSegment.curve * playerPercent);

    // Render Track Segments
    for (let n = 0; n < GAME_CONSTANTS.DRAW_DISTANCE; n++) {
      const segment = segments.current[(baseSegment.index + n) % segments.current.length];
      const looped = segment.index < baseSegment.index;
      
      const dynamicCameraDepth = GAME_CONSTANTS.CAMERA_DEPTH * fovWarp.current;
      Engine.project(segment, (s.position * GAME_CONSTANTS.ROAD_WIDTH - x) + cameraInertiaX.current, playerY + GAME_CONSTANTS.CAMERA_HEIGHT, s.distance - (looped ? trackLength.current : 0), dynamicCameraDepth, canvas.width, canvas.height, GAME_CONSTANTS.ROAD_WIDTH);

      x = x + dx;
      dx = dx + segment.curve;

      if (segment.camera.z <= dynamicCameraDepth || segment.screen.y >= maxy) continue;

      const prev = segments.current[(segment.index + segments.current.length - 1) % segments.current.length];
      Engine.renderSegment(ctx, canvas.width, GAME_CONSTANTS.LANES, prev.screen.x, prev.screen.y, prev.screen.w, segment.screen.x, segment.screen.y, segment.screen.w, Engine.exponentialFog(n / GAME_CONSTANTS.DRAW_DISTANCE, 5), segment.color);

      maxy = segment.screen.y;
    }

    // Render Sprites and AI
    for (let n = GAME_CONSTANTS.DRAW_DISTANCE - 1; n > 0; n--) {
      const segment = segments.current[(baseSegment.index + n) % segments.current.length];
      segment.sprites.forEach((sprite: any) => {
        const scale = segment.screen.scale;
        const destX = segment.screen.x + (scale * sprite.x * GAME_CONSTANTS.ROAD_WIDTH * canvas.width / 2);
        Engine.renderSprite(ctx, canvas.width, canvas.height, 1, GAME_CONSTANTS.ROAD_WIDTH, sprite, scale, destX, segment.screen.y, -0.5, -1, 0);
      });

      s.opponents?.forEach(opt => {
        const optSeg = Engine.findSegment(segments.current, opt.distance);
        if (optSeg.index === segment.index) {
          const scale = segment.screen.scale;
          const destX = segment.screen.x + (scale * opt.position * GAME_CONSTANTS.ROAD_WIDTH * canvas.width / 2);
          if (scale > 0.05) {
            draw3DCar(ctx, opt.color, destX, segment.screen.y, opt as any, false);
          }
        }
      });
    }

    // Heat Haze Rendering (Distortion Blobs)
    particles.current.forEach((p) => {
      if (p.type === 'heat') {
        const wobbleX = Math.sin(p.wobble! + heatHazeTimer.current * 10) * 10;
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        const grad = ctx.createRadialGradient(p.x + wobbleX, p.y, 0, p.x + wobbleX, p.y, p.size);
        grad.addColorStop(0, `rgba(255,255,255,${0.08 * (p.life / p.maxLife)})`);
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(p.x + wobbleX, p.y, p.size, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
    });

    // Player Car
    draw3DCar(ctx, car.color, canvas.width / 2, canvas.height - 110, s, true);

    // Particles (Smoke, Exhaust, Dirt)
    particles.current.forEach((p, i) => {
      p.x += p.vx * 0.016; p.y += p.vy * 0.016; p.life -= 0.016; 
      const alpha = Math.max(0, p.life / p.maxLife);
      
      if (p.life <= 0) {
        particles.current.splice(i, 1);
      } else if (p.type !== 'heat') {
        ctx.save();
        ctx.globalAlpha = alpha * (p.alpha || 1);
        ctx.fillStyle = p.color;
        
        if (p.type === 'smoke' || p.type === 'dirt') {
          // Softer smoke shapes
          const wobbleX = Math.sin(p.wobble! + heatHazeTimer.current * 5) * 5;
          ctx.beginPath();
          ctx.arc(p.x + wobbleX, p.y, p.size * (1 + (1 - alpha) * 2), 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    });

    // Post-Processing Speed Lines
    if (speedPct > 0.75) {
       ctx.strokeStyle = `rgba(255,255,255,${(speedPct - 0.75) * 0.5})`;
       ctx.lineWidth = 1.5;
       for(let i=0; i<20; i++) {
         const lx = Math.random() * canvas.width;
         const ly = Math.random() * canvas.height;
         const dx = (lx - canvas.width/2) * 0.25;
         const dy = (ly - canvas.height/2) * 0.25;
         ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + dx, ly + dy); ctx.stroke();
       }
    }

    ctx.restore();
    requestRef.current = requestAnimationFrame(render);
  }, [car, track, draw3DCar]);

  useEffect(() => {
    const loop = () => { update(GAME_CONSTANTS.STEP); render(); };
    requestRef.current = requestAnimationFrame(loop);
    return () => { if (requestRef.current) cancelAnimationFrame(requestRef.current); };
  }, [update, render]);

  return (
    <div className="relative w-full h-full bg-black flex items-center justify-center">
      <canvas
        ref={canvasRef}
        width={GAME_CONSTANTS.WIDTH}
        height={GAME_CONSTANTS.HEIGHT}
        className="w-full h-full object-contain chromatic-aberration"
      />
      {countdown && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <h1 className="text-[12rem] font-black italic font-racing text-red-600 drop-shadow-[0_0_50px_rgba(0,0,0,1)] animate-pulse">
            {countdown}
          </h1>
        </div>
      )}
    </div>
  );
};

export default GameCanvas;
