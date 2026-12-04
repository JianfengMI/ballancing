import * as THREE from 'three';
import { BALL_R } from './physics.js';

/**
 * Cosmetic trails behind the ball. Looks only: they never change how the ball handles.
 * 'none' is always available; the others are unlocked by watching a rewarded ad.
 */
export const TRAILS = [
  { id: 'none', name: 'None', icon: '○' },
  { id: 'sparks', name: 'Sparks', icon: '✨', colors: [0xffd34d, 0xfff3b0, 0xffa94d] },
  { id: 'flame', name: 'Flame', icon: '🔥', colors: [0xff3d00, 0xff8c1a, 0xffd34d], up: 0.9 },
  { id: 'frost', name: 'Frost', icon: '❄️', colors: [0x9fe8ff, 0xffffff, 0x67e8f9], gravity: 1.5 },
  { id: 'rainbow', name: 'Rainbow', icon: '🌈', rainbow: true },
  { id: 'stardust', name: 'Stardust', icon: '💫', colors: [0xb084ff, 0xff7be5, 0xffffff], up: 0.4 },
];

export const trailById = (id) => TRAILS.find((t) => t.id === id) || TRAILS[0];

const RATE = 45;        // particles per second at full speed
const FULL_SPEED = 4;   // m/s at which the trail is at its densest

export class TrailEmitter {
  constructor(fx) {
    this.fx = fx;
    this.trail = TRAILS[0];
    this.carry = 0;
    this.hue = 0;
    this.p = new THREE.Vector3();
    this.c = new THREE.Color();
  }

  set(id) { this.trail = trailById(id); this.carry = 0; }

  /** Call once per frame while the ball is rolling. */
  update(dt, pos, speed) {
    const t = this.trail;
    if (t.id === 'none') return;
    this.carry += RATE * Math.min(1, speed / FULL_SPEED) * dt;
    const n = Math.floor(this.carry);
    if (!n) return;
    this.carry -= n;
    this.p.copy(pos);
    this.p.y -= BALL_R * 0.35;
    let colors = t.colors;
    if (t.rainbow) {
      this.hue = (this.hue + dt * 0.6) % 1;
      colors = [this.c.setHSL(this.hue, 1, 0.6).getHex()];
    }
    this.fx.emit(this.p, {
      count: n, colors, speed: 0.25, up: t.up ?? 0.2, life: 0.5,
      gravity: t.gravity ?? 0, spread: BALL_R * 0.8,
    });
  }
}
