// Pointer → film: a ray that parts the leaves, press-and-hold to speed up time, taps that pick things.
import * as THREE from 'three/webgpu';

// presses on these never reach the film
const UI_SELECTOR = 'a, button, input, label, video, select, textarea, .hdr, .rail';
const TAP_MAX_S = 0.35;   // a press shorter than this is a tap
const HOLD_AFTER_S = 0.22; // a press longer than this starts the hold

export class Input {
  constructor() {
    this.ndc = new THREE.Vector2();    // raw pointer, -1..1
    this.smooth = new THREE.Vector2(); // pointer, lightly damped (picking)
    this.look = new THREE.Vector2();   // pointer, heavily damped (camera parallax)
    this.rayOrigin = new THREE.Vector3();
    this.rayDir = new THREE.Vector3(0, 0, -1);
    this.present = false;  // the pointer is over the page
    this.active = 0;       // 0..1, fades out when the pointer rests
    this.hold = 0;         // 0..1, eases in while the visitor presses and holds
    this.holding = false;
    this.enabled = false;
    this.time = 0;
    this.lastMove = -10;
    this.down = false;
    this.downAt = 0;
    this.downPos = { x: 0, y: 0 };
    this.raycaster = new THREE.Raycaster();
    this.tapListeners = [];

    addEventListener('pointermove', (e) => this.onMove(e), { passive: true });
    addEventListener('pointerdown', (e) => this.onDown(e));
    addEventListener('pointerup', () => this.onUp());
    addEventListener('pointercancel', () => this.cancel());
    addEventListener('blur', () => this.cancel());
    document.documentElement.addEventListener('pointerleave', () => { this.present = false; });
  }

  /** fn() runs on a tap or click on the film (not on the page's controls). */
  onTap(fn) { this.tapListeners.push(fn); }

  onMove(e) {
    this.ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    this.present = true;
    this.lastMove = this.time;
    // a finger that moves is scrolling, not pressing
    const moved = Math.hypot(e.clientX - this.downPos.x, e.clientY - this.downPos.y) > 14;
    if (this.down && !this.holding && moved && e.pointerType === 'touch') this.down = false;
  }

  onDown(e) {
    if (!this.enabled || e.button > 0 || e.target?.closest?.(UI_SELECTOR)) return;
    this.onMove(e);
    this.down = true;
    this.downAt = this.time;
    this.downPos = { x: e.clientX, y: e.clientY };
  }

  onUp() {
    if (!this.down) return;
    this.down = false;
    if (this.holding) this.holding = false;
    else if (this.time - this.downAt < TAP_MAX_S) this.tapListeners.forEach((fn) => fn());
  }

  cancel() { this.down = false; this.holding = false; }

  update(dt, camera) {
    this.time += dt;
    this.smooth.lerp(this.ndc, 1 - Math.exp(-dt * 10));
    this.look.lerp(this.present ? this.ndc : this.look.clone().multiplyScalar(0.98), 1 - Math.exp(-dt * 3));
    const idle = this.time - this.lastMove;
    const want = this.enabled && this.present ? (idle < 2.5 ? 1 : Math.max(0, 1 - (idle - 2.5))) : 0;
    this.active += (want - this.active) * (1 - Math.exp(-dt * 6));

    this.raycaster.setFromCamera(this.smooth, camera);
    this.rayOrigin.copy(this.raycaster.ray.origin);
    this.rayDir.copy(this.raycaster.ray.direction);

    if (this.down && !this.holding && this.time - this.downAt > HOLD_AFTER_S) this.holding = true;
    this.hold += ((this.holding ? 1 : 0) - this.hold) * (1 - Math.exp(-dt * (this.holding ? 1.6 : 7)));
  }
}
