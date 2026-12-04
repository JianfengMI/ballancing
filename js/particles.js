import * as THREE from 'three';

/** Round, soft-edged sprite so particles aren't drawn as squares. */
function softDot() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.4, 'rgba(255,255,255,0.8)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

/**
 * Small pooled particle system (sparkles, dust, confetti, speed trail).
 * Additive (default): particles glow and fade to black. With additive: false they keep their
 * true colour over any background (used by ball trails) and fade out by transparency.
 */
export class Particles {
  constructor(scene, max = 500, { additive = true } = {}) {
    this.max = max;
    this.additive = additive;
    this.cs = additive ? 3 : 4;   // colour components per particle (RGB, or RGBA to fade by alpha)
    this.pos = new Float32Array(max * 3);
    this.col = new Float32Array(max * this.cs);
    this.vel = new Float32Array(max * 3);
    this.base = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max);
    this.grav = new Float32Array(max);
    this.next = 0;
    for (let i = 0; i < max; i++) this.pos[i * 3 + 1] = -9999;

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, this.cs));
    this.geo = geo;
    const mat = new THREE.PointsMaterial({
      size: 0.22, map: softDot(), vertexColors: true, transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }

  emit(p, { count = 12, color = 0xffd34d, speed = 3, up = 2, life = 0.6, gravity = 8, spread = 0.1, colors = null } = {}) {
    const c = new THREE.Color();
    for (let k = 0; k < count; k++) {
      const i = this.next;
      this.next = (this.next + 1) % this.max;
      const a = Math.random() * Math.PI * 2;
      const r = Math.random() * speed;
      this.pos[i * 3] = p.x + (Math.random() - 0.5) * spread;
      this.pos[i * 3 + 1] = p.y + (Math.random() - 0.5) * spread;
      this.pos[i * 3 + 2] = p.z + (Math.random() - 0.5) * spread;
      this.vel[i * 3] = Math.cos(a) * r;
      this.vel[i * 3 + 1] = up * (0.5 + Math.random());
      this.vel[i * 3 + 2] = Math.sin(a) * r;
      c.set(colors ? colors[(Math.random() * colors.length) | 0] : color);
      this.base[i * 3] = c.r; this.base[i * 3 + 1] = c.g; this.base[i * 3 + 2] = c.b;
      this.maxLife[i] = this.life[i] = life * (0.6 + Math.random() * 0.6);
      this.grav[i] = gravity;
    }
  }

  update(dt) {
    for (let i = 0; i < this.max; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      const j = i * 3;
      const k = i * this.cs;
      if (this.life[i] <= 0) { this.pos[j + 1] = -9999; this.col.fill(0, k, k + this.cs); continue; }
      this.vel[j + 1] -= this.grav[i] * dt;
      this.pos[j] += this.vel[j] * dt;
      this.pos[j + 1] += this.vel[j + 1] * dt;
      this.pos[j + 2] += this.vel[j + 2] * dt;
      const f = this.life[i] / this.maxLife[i];
      if (this.additive) {
        this.col[k] = this.base[j] * f;
        this.col[k + 1] = this.base[j + 1] * f;
        this.col[k + 2] = this.base[j + 2] * f;
      } else {
        this.col[k] = this.base[j];
        this.col[k + 1] = this.base[j + 1];
        this.col[k + 2] = this.base[j + 2];
        this.col[k + 3] = f;
      }
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }

  clear() {
    this.life.fill(0);
    for (let i = 0; i < this.max; i++) { this.pos[i * 3 + 1] = -9999; }
    this.col.fill(0);
  }
}
