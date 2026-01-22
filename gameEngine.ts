
import { GAME_CONSTANTS } from './constants';

export class Engine {
  static project(p: any, cameraX: number, cameraY: number, cameraZ: number, cameraDepth: number, width: number, height: number, roadWidth: number) {
    p.camera.x = (p.world.x || 0) - cameraX;
    p.camera.y = (p.world.y || 0) - cameraY;
    p.camera.z = (p.world.z || 0) - cameraZ;
    p.screen.scale = cameraDepth / p.camera.z;
    p.screen.x = Math.round((width / 2) + (p.screen.scale * p.camera.x * width / 2));
    p.screen.y = Math.round((height / 2) - (p.screen.scale * p.camera.y * height / 2));
    p.screen.w = Math.round((p.screen.scale * roadWidth * width / 2));
  }

  static findSegment(segments: any[], z: number) {
    return segments[Math.floor(z / GAME_CONSTANTS.SEGMENT_LENGTH) % segments.length];
  }

  static exponentialFog(distance: number, density: number) {
    return 1 / (Math.pow(Math.E, (distance * distance * density)));
  }

  static easeIn(a: number, b: number, percent: number) {
    return a + (b - a) * Math.pow(percent, 2);
  }

  static easeInOut(a: number, b: number, percent: number) {
    return a + (b - a) * ((-Math.cos(percent * Math.PI) / 2) + 0.5);
  }

  static renderSegment(ctx: CanvasRenderingContext2D, width: number, lanes: number, x1: number, y1: number, w1: number, x2: number, y2: number, w2: number, fog: number, color: any) {
    const r1 = w1 / Math.max(6, 2 * lanes);
    const r2 = w2 / Math.max(6, 2 * lanes);
    const l1 = w1 / lanes;
    const l2 = w2 / lanes;

    // Grass/Terrain
    ctx.fillStyle = color.grass;
    ctx.fillRect(0, y2, width, y1 - y2);

    // Rumble Strips (Curbs)
    Engine.polygon(ctx, x1 - w1 - r1, y1, x1 - w1, y1, x2 - w2, y2, x2 - w2 - r2, y2, color.rumble);
    Engine.polygon(ctx, x1 + w1 + r1, y1, x1 + w1, y1, x2 + w2, y2, x2 + w2 + r2, y2, color.rumble);

    // Road Surface
    Engine.polygon(ctx, x1 - w1, y1, x1 + w1, y1, x2 + w2, y2, x2 - w2, y2, color.road);

    // Lane Markings
    if (color.lane) {
      const lanew1 = w1 * 2 / lanes;
      const lanew2 = w2 * 2 / lanes;
      let lanex1 = x1 - w1 + lanew1;
      let lanex2 = x2 - w2 + lanew2;
      for (let lane = 1; lane < lanes; lanex1 += lanew1, lanex2 += lanew2, lane++) {
        Engine.polygon(ctx, lanex1 - l1 / 20, y1, lanex1 + l1 / 20, y1, lanex2 + l2 / 20, y2, lanex2 - l2 / 20, y2, color.lane);
      }
    }

    // Safety Barriers
    const barrierW1 = r1 * 0.4;
    const barrierW2 = r2 * 0.4;
    Engine.polygon(ctx, x1 - w1 - r1, y1, x1 - w1 - r1 + barrierW1, y1, x2 - w2 - r2 + barrierW2, y2, x2 - w2 - r2, y2, '#333');
    Engine.polygon(ctx, x1 + w1 + r1, y1, x1 + w1 + r1 - barrierW1, y1, x2 + w2 + r2 - barrierW2, y2, x2 + w2 + r2, y2, '#333');

    // Fog Overlay
    if (fog < 1.0) {
      ctx.globalAlpha = 1.0 - fog;
      ctx.fillStyle = '#000';
      ctx.fillRect(0, y2, width, y1 - y2);
      ctx.globalAlpha = 1.0;
    }
  }

  static renderSprite(ctx: CanvasRenderingContext2D, width: number, height: number, resolution: number, roadWidth: number, sprite: any, scale: number, destX: number, destY: number, offsetX: number, offsetY: number, clipY: number) {
    // Basic Procedural Sprite Drawer
    const destW = (sprite.w * scale * width / 2) * (GAME_CONSTANTS.ROAD_WIDTH / roadWidth);
    const destH = (sprite.h * scale * width / 2) * (GAME_CONSTANTS.ROAD_WIDTH / roadWidth);

    destX = destX + (destW * (offsetX || 0));
    destY = destY + (destH * (offsetY || 0));

    const clipH = clipY ? Math.max(0, destY + destH - clipY) : 0;
    if (clipH >= destH) return;

    ctx.save();
    ctx.translate(destX, destY);
    
    // Draw procedural shapes based on sprite type
    switch (sprite.type) {
      case 'tree':
        ctx.fillStyle = sprite.color || '#1B3022';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-destW/2, -destH);
        ctx.lineTo(destW/2, -destH);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#3E2723';
        ctx.fillRect(-destW/10, -destH/4, destW/5, destH/4);
        break;
      case 'building':
        ctx.fillStyle = sprite.color || '#444';
        ctx.fillRect(-destW/2, -destH, destW, destH);
        ctx.strokeStyle = 'rgba(255,255,255,0.2)';
        ctx.lineWidth = Math.max(1, destW/20);
        for(let i=1; i<4; i++) {
          ctx.strokeRect(-destW/2 + destW/5, -destH + (destH/4)*i, destW*0.6, 1);
        }
        break;
      case 'palm':
        ctx.fillStyle = '#795548';
        ctx.fillRect(-destW/15, -destH, destW/7, destH);
        ctx.fillStyle = '#4CAF50';
        for(let i=0; i<5; i++) {
          ctx.beginPath();
          ctx.ellipse(0, -destH, destW/2, destH/5, (i*Math.PI/2.5), 0, Math.PI*2);
          ctx.fill();
        }
        break;
      case 'lamp':
        ctx.fillStyle = '#333';
        ctx.fillRect(-destW/20, -destH, destW/10, destH);
        ctx.fillStyle = '#FFEB3B';
        ctx.beginPath();
        ctx.arc(0, -destH, destW/3, 0, Math.PI*2);
        ctx.fill();
        break;
      case 'dune':
        ctx.fillStyle = sprite.color || '#C2B280';
        ctx.beginPath();
        ctx.moveTo(-destW/2, 0);
        ctx.quadraticCurveTo(0, -destH, destW/2, 0);
        ctx.fill();
        break;
    }
    
    ctx.restore();
  }

  static polygon(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, x4: number, y4: number, color: string) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.lineTo(x4, y4);
    ctx.closePath();
    ctx.fill();
  }
}
