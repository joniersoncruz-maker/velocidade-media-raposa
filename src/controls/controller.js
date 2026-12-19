import * as THREE from 'three';
import { getWalkableHeight, WATER_LEVEL } from '../world/terrain.js';

/**
 * Controlador unificado de entrada (Teclado WASD/Setas, Controles Virtuais Touch)
 * e Câmera Orbital 360° estilo plataforma atrás da raposa (mouse + toque).
 */
export class GameController {
  constructor(domElement, camera) {
    this.domElement = domElement;
    this.camera = camera;

    // Estado de teclas
    this.keys = new Set();

    // Estado de controles virtuais (celulares e tablets)
    this.virtualMove = { x: 0, y: 0 }; // x: -1..1 (esq/dir), y: -1..1 (trás/frente)
    this.virtualRun = false;

    // Callbacks opcionais
    this.onJumpPressed = null;

    // Parâmetros da câmera orbital 360°
    this.yaw = 0; // inicia atrás da raposa olhando para o norte (-Z) em direção à placa principal
    this.pitch = 0.36;
    this.distance = 8.4;
    this.minDistance = 4.6;
    this.maxDistance = 15.0;
    this.minPitch = 0.14;
    this.maxPitch = 1.12;

    this.smoothTarget = new THREE.Vector3();
    this.initializedCamera = false;

    // Controle de arrasto (mouse e toque)
    this.isPointerDragging = false;
    this.activeTouchId = null;
    this.lastX = 0;
    this.lastY = 0;

    this.paused = false;

    this._bindEvents();
  }

  _bindEvents() {
    // Teclado
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        if (!this._isInputFocused()) e.preventDefault();
      }
      this.keys.add(e.code);
      if (e.code === 'Space' && !this.paused && !this._isInputFocused()) {
        if (this.onJumpPressed) this.onJumpPressed();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keys.clear();
      this.isPointerDragging = false;
      this.activeTouchId = null;
    });

    // Mouse orbital 360° no canvas (arrastar com botão esquerdo ou direito)
    this.domElement.addEventListener('mousedown', (e) => {
      if (e.button !== 0 && e.button !== 2) return;
      this.isPointerDragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });

    window.addEventListener('mousemove', (e) => {
      if (!this.isPointerDragging) return;
      const dx = e.clientX - this.lastX;
      const dy = e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      this.yaw -= dx * 0.0068;
      this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.0052, this.minPitch, this.maxPitch);
    });

    window.addEventListener('mouseup', () => {
      this.isPointerDragging = false;
    });

    this.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

    // Zoom com rodinha do mouse
    this.domElement.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.distance = THREE.MathUtils.clamp(this.distance + e.deltaY * 0.005, this.minDistance, this.maxDistance);
      },
      { passive: false }
    );

    // Toque orbital 360° na tela (multi-touch amigável com controles virtuais)
    this.domElement.addEventListener(
      'touchstart',
      (e) => {
        if (this.activeTouchId === null && e.changedTouches.length > 0) {
          const t = e.changedTouches[0];
          this.activeTouchId = t.identifier;
          this.lastX = t.clientX;
          this.lastY = t.clientY;
        }
      },
      { passive: true }
    );

    this.domElement.addEventListener(
      'touchmove',
      (e) => {
        if (this.activeTouchId === null) return;
        for (const t of e.changedTouches) {
          if (t.identifier === this.activeTouchId) {
            const dx = t.clientX - this.lastX;
            const dy = t.clientY - this.lastY;
            this.lastX = t.clientX;
            this.lastY = t.clientY;
            this.yaw -= dx * 0.0085;
            this.pitch = THREE.MathUtils.clamp(this.pitch + dy * 0.0062, this.minPitch, this.maxPitch);
            break;
          }
        }
      },
      { passive: true }
    );

    const endTouch = (e) => {
      for (const t of e.changedTouches) {
        if (t.identifier === this.activeTouchId) {
          this.activeTouchId = null;
          break;
        }
      }
    };
    this.domElement.addEventListener('touchend', endTouch, { passive: true });
    this.domElement.addEventListener('touchcancel', endTouch, { passive: true });
  }

  _isInputFocused() {
    const tag = document.activeElement?.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  }

  /**
   * Conecta botões virtuais na tela (celulares/tablets).
   */
  bindVirtualControls({ padButtons, runBtn, jumpBtn }) {
    const activeDirs = new Set();

    const recomputeVirtualMove = () => {
      let x = 0;
      let y = 0;
      if (activeDirs.has('up')) y += 1;
      if (activeDirs.has('down')) y -= 1;
      if (activeDirs.has('left')) x -= 1;
      if (activeDirs.has('right')) x += 1;
      this.virtualMove.x = x;
      this.virtualMove.y = y;
    };

    for (const { el, dir } of padButtons) {
      if (!el) continue;
      const start = (e) => {
        e.preventDefault();
        activeDirs.add(dir);
        el.classList.add('active');
        recomputeVirtualMove();
      };
      const end = (e) => {
        e.preventDefault();
        activeDirs.delete(dir);
        el.classList.remove('active');
        recomputeVirtualMove();
      };
      el.addEventListener('pointerdown', start);
      el.addEventListener('pointerup', end);
      el.addEventListener('pointerleave', end);
      el.addEventListener('pointercancel', end);
    }

    if (runBtn) {
      runBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        this.virtualRun = !this.virtualRun;
        runBtn.classList.toggle('active', this.virtualRun);
      });
    }

    if (jumpBtn) {
      jumpBtn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        jumpBtn.classList.add('active');
        if (!this.paused && this.onJumpPressed) this.onJumpPressed();
      });
      const releaseJump = () => jumpBtn.classList.remove('active');
      jumpBtn.addEventListener('pointerup', releaseJump);
      jumpBtn.addEventListener('pointerleave', releaseJump);
      jumpBtn.addEventListener('pointercancel', releaseJump);
    }
  }

  /**
   * Retorna direção de movimento no plano XZ já orientada pela câmera orbital 360°!
   */
  getMovementInput() {
    if (this.paused || this._isInputFocused()) {
      return { moveX: 0, moveZ: 0, magnitude: 0, isRunning: false };
    }

    let forward = 0;
    let right = 0;

    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) forward += 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) forward -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) right += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) right -= 1;

    forward += this.virtualMove.y;
    right += this.virtualMove.x;

    const len = Math.hypot(forward, right);
    if (len < 0.01) {
      return { moveX: 0, moveZ: 0, magnitude: 0, isRunning: false };
    }

    const nf = forward / Math.max(1, len);
    const nr = right / Math.max(1, len);

    // Vetor "para frente" da câmera no plano XZ (apontando da câmera para a raposa)
    const camForwardX = -Math.sin(this.yaw);
    const camForwardZ = -Math.cos(this.yaw);
    const camRightX = Math.cos(this.yaw);
    const camRightZ = -Math.sin(this.yaw);

    const moveX = camForwardX * nf + camRightX * nr;
    const moveZ = camForwardZ * nf + camRightZ * nr;
    const isRunning = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.virtualRun;

    return {
      moveX,
      moveZ,
      magnitude: Math.min(1, len),
      isRunning
    };
  }

  /**
   * Atualiza a câmera orbital suavemente atrás da raposa sem atravessar o chão.
   */
  updateCamera(foxPosition, dt) {
    const desiredTarget = new THREE.Vector3(foxPosition.x, foxPosition.y + 1.35, foxPosition.z);
    if (!this.initializedCamera) {
      this.smoothTarget.copy(desiredTarget);
      this.initializedCamera = true;
    } else {
      this.smoothTarget.lerp(desiredTarget, 1 - Math.exp(-10 * dt));
    }

    const horizDist = this.distance * Math.cos(this.pitch);
    const vertDist = this.distance * Math.sin(this.pitch);

    const camX = this.smoothTarget.x + Math.sin(this.yaw) * horizDist;
    const camZ = this.smoothTarget.z + Math.cos(this.yaw) * horizDist;
    let camY = this.smoothTarget.y + vertDist;

    // Garante que a câmera não atravesse colinas nem água
    const groundAtCam = Math.max(WATER_LEVEL + 0.5, getWalkableHeight(camX, camZ));
    if (camY < groundAtCam + 0.85) {
      camY = groundAtCam + 0.85;
    }

    this.camera.position.set(camX, camY, camZ);
    this.camera.lookAt(this.smoothTarget);
  }
}
