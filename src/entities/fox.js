import * as THREE from 'three';

/**
 * Personagem Raposa 3D estilizada com animações expressivas:
 * - Caminhada e corrida naturais (patas, orelhas e cauda articuladas)
 * - Descanso (respiração, olhar para os lados e cauda balançando)
 * - Pulo alegre com partículas positivas ao acertar desafios
 * - Reação suave (orelhas baixando e leve balançar de cabeça) ao errar
 */
export class FoxCharacter {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.meshGroup = new THREE.Group();
    this.root.add(this.meshGroup);

    this.animTime = 0;
    this.idleTimer = 0;
    this.celebrateTimer = 0;
    this.sadTimer = 0;
    this.verticalVelocity = 0;
    this.jumpOffset = 0;
    this.isGrounded = true;

    this.burstParticles = [];
    this.stepDustTimer = 0;

    this._buildModel();
    scene.add(this.root);
  }

  _buildModel() {
    const orangeMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.62 });
    const deepOrangeMat = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.68 });
    const creamMat = new THREE.MeshStandardMaterial({ color: '#fff7ed', roughness: 0.65 });
    const darkMat = new THREE.MeshStandardMaterial({ color: '#292524', roughness: 0.55 });
    const noseMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.25, metalness: 0.2 });
    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.3 });
    const scarfMat = new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.5 });

    // Corpo principal (pivô central)
    this.bodyPivot = new THREE.Group();
    this.bodyPivot.position.y = 0.62;
    this.meshGroup.add(this.bodyPivot);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.44, 0.94), orangeMat);
    torso.castShadow = true;
    torso.receiveShadow = true;
    this.bodyPivot.add(torso);

    // Peito fofo creme
    const chest = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), creamMat);
    chest.scale.set(0.95, 0.9, 1.0);
    chest.position.set(0, -0.04, 0.34);
    chest.castShadow = true;
    this.bodyPivot.add(chest);

    // Barriga creme
    const belly = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 0.72), creamMat);
    belly.position.set(0, -0.18, 0.02);
    this.bodyPivot.add(belly);

    // Lenço de exploradora da Física
    const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.065, 8, 18), scarfMat);
    scarf.rotation.x = Math.PI / 2 + 0.22;
    scarf.position.set(0, 0.12, 0.38);
    this.bodyPivot.add(scarf);

    const scarfTail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.04, 0.28), scarfMat);
    scarfTail.position.set(0.16, 0.08, 0.22);
    scarfTail.rotation.y = 0.45;
    scarfTail.rotation.x = -0.25;
    this.bodyPivot.add(scarfTail);
    this.scarfTail = scarfTail;

    // ==================== CABEÇA ARTICULADA ====================
    this.headPivot = new THREE.Group();
    this.headPivot.position.set(0, 0.24, 0.46);
    this.bodyPivot.add(this.headPivot);

    const headBox = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.44, 0.48), orangeMat);
    headBox.position.set(0, 0.14, 0.1);
    headBox.castShadow = true;
    this.headPivot.add(headBox);

    // Bochechas creme fofas
    for (const side of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.19, 0.34), creamMat);
      cheek.position.set(side * 0.24, 0.02, 0.12);
      this.headPivot.add(cheek);
    }

    // Focinho
    const snoutTop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.17, 0.32), orangeMat);
    snoutTop.position.set(0, 0.06, 0.42);
    snoutTop.castShadow = true;
    this.headPivot.add(snoutTop);

    const snoutBottom = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.28), creamMat);
    snoutBottom.position.set(0, -0.02, 0.39);
    this.headPivot.add(snoutBottom);

    // Nariz brilhante
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), noseMat);
    nose.position.set(0, 0.09, 0.59);
    this.headPivot.add(nose);

    // Olhos expressivos com brilho
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), noseMat);
      eye.position.set(side * 0.16, 0.18, 0.34);
      this.headPivot.add(eye);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeWhiteMat);
      glint.position.set(side * 0.175, 0.20, 0.388);
      this.headPivot.add(glint);
    }

    // Orelhas articuladas (balançam ao caminhar e reagem!)
    this.ears = [];
    for (const side of [-1, 1]) {
      const earPivot = new THREE.Group();
      earPivot.position.set(side * 0.19, 0.35, 0.05);

      const earOuter = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.34, 4), deepOrangeMat);
      earOuter.position.y = 0.14;
      earOuter.rotation.y = Math.PI / 4;
      earOuter.castShadow = true;
      earPivot.add(earOuter);

      const earTip = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.15, 4), darkMat);
      earTip.position.y = 0.26;
      earTip.rotation.y = Math.PI / 4;
      earPivot.add(earTip);

      const earInner = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.2, 4), creamMat);
      earInner.position.set(0, 0.11, 0.045);
      earInner.rotation.y = Math.PI / 4;
      earPivot.add(earInner);

      earPivot.rotation.z = -side * 0.16;
      this.headPivot.add(earPivot);
      this.ears.push(earPivot);
    }

    // ==================== 4 PATAS ARTICULADAS ====================
    this.legs = [];
    const legSpecs = [
      { x: -0.17, z: 0.31, phase: 0 }, // frente esq
      { x: 0.17, z: 0.31, phase: Math.PI }, // frente dir
      { x: -0.17, z: -0.32, phase: Math.PI }, // trás esq
      { x: 0.17, z: -0.32, phase: 0 } // trás dir
    ];

    for (const spec of legSpecs) {
      const legPivot = new THREE.Group();
      legPivot.position.set(spec.x, -0.16, spec.z);

      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.26, 0.16), orangeMat);
      upper.position.y = -0.12;
      upper.castShadow = true;
      legPivot.add(upper);

      const paw = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.22, 0.16), darkMat);
      paw.position.y = -0.34;
      paw.castShadow = true;
      legPivot.add(paw);

      this.bodyPivot.add(legPivot);
      this.legs.push({ pivot: legPivot, phase: spec.phase });
    }

    // ==================== CAUDA FOFA MULTI-SEGMENTO ====================
    this.tailBase = new THREE.Group();
    this.tailBase.position.set(0, 0.04, -0.45);
    this.bodyPivot.add(this.tailBase);

    const tailSeg1 = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), orangeMat);
    tailSeg1.scale.set(0.88, 0.9, 1.55);
    tailSeg1.position.set(0, 0.05, -0.26);
    tailSeg1.castShadow = true;
    this.tailBase.add(tailSeg1);

    this.tailTipPivot = new THREE.Group();
    this.tailTipPivot.position.set(0, 0.08, -0.52);
    this.tailBase.add(this.tailTipPivot);

    const tailSeg2 = new THREE.Mesh(new THREE.SphereGeometry(0.21, 12, 10), creamMat);
    tailSeg2.scale.set(0.85, 0.85, 1.45);
    tailSeg2.position.set(0, 0.02, -0.22);
    tailSeg2.castShadow = true;
    this.tailTipPivot.add(tailSeg2);
  }

  /**
   * Dispara pulinho alegre + efeitos visuais positivos ao acertar um desafio!
   */
  triggerCelebrate() {
    this.celebrateTimer = 1.65;
    this.sadTimer = 0;
    this._spawnCelebrationBurst();
  }

  /**
   * Dispara reação suave de erro (orelhas baixam e leve balançar de cabeça).
   */
  triggerSad() {
    this.sadTimer = 1.15;
    this.celebrateTimer = 0;
  }

  /**
   * Pulo manual do jogador (barra de espaço ou botão virtual).
   */
  jump() {
    if (this.isGrounded) {
      this.verticalVelocity = 7.6;
      this.isGrounded = false;
      return true;
    }
    return false;
  }

  _spawnCelebrationBurst() {
    const colors = ['#facc15', '#22c55e', '#38bdf8', '#f472b6', '#ffffff'];
    for (let i = 0; i < 28; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: colors[i % colors.length],
        transparent: true,
        opacity: 1
      });
      const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), mat);
      mesh.position.copy(this.root.position);
      mesh.position.y += 1.0 + Math.random() * 0.4;
      const angle = (i / 28) * Math.PI * 2 + Math.random() * 0.3;
      const speed = 2.0 + Math.random() * 3.2;
      this.scene.add(mesh);
      this.burstParticles.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(angle) * speed, 3.2 + Math.random() * 3.0, Math.sin(angle) * speed),
        life: 1.0 + Math.random() * 0.55,
        maxLife: 1.5
      });
    }
  }

  _spawnPawDust() {
    const mat = new THREE.MeshBasicMaterial({
      color: '#fef3c7',
      transparent: true,
      opacity: 0.7
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), mat);
    mesh.position.copy(this.root.position);
    mesh.position.y += 0.14;
    this.scene.add(mesh);
    this.burstParticles.push({
      mesh,
      vel: new THREE.Vector3((Math.random() - 0.5) * 0.8, 0.7 + Math.random() * 0.5, (Math.random() - 0.5) * 0.8),
      life: 0.45,
      maxLife: 0.45
    });
  }

  update(dt, moveSpeed, isRunning) {
    this.animTime += dt;

    // Física simples de salto
    if (!this.isGrounded) {
      this.verticalVelocity -= 21.0 * dt;
      this.jumpOffset += this.verticalVelocity * dt;
      if (this.jumpOffset <= 0) {
        this.jumpOffset = 0;
        this.verticalVelocity = 0;
        this.isGrounded = true;
      }
    }

    // Atualiza partículas de comemoração e poeira das patas
    for (let i = this.burstParticles.length - 1; i >= 0; i--) {
      const p = this.burstParticles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
        this.burstParticles.splice(i, 1);
        continue;
      }
      p.vel.y -= 6.5 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += 5 * dt;
      p.mesh.rotation.y += 6 * dt;
      const frac = p.life / p.maxLife;
      p.mesh.material.opacity = frac;
      p.mesh.scale.setScalar(0.5 + frac * 0.8);
    }

    // Estado 1: Comemoração alegre!
    if (this.celebrateTimer > 0) {
      this.celebrateTimer = Math.max(0, this.celebrateTimer - dt);
      const prog = 1 - this.celebrateTimer / 1.65;
      // Dois pulinhos alegres
      const hop = Math.abs(Math.sin(prog * Math.PI * 2)) * 1.05;
      this.meshGroup.position.y = hop;
      this.meshGroup.rotation.y = prog * Math.PI * 2;
      this.bodyPivot.rotation.x = -0.12;
      this.headPivot.rotation.set(-0.22, 0, Math.sin(this.animTime * 16) * 0.1);
      this.ears[0].rotation.x = -0.18;
      this.ears[1].rotation.x = -0.18;
      this.ears[0].rotation.z = 0.08;
      this.ears[1].rotation.z = -0.08;
      this.tailBase.rotation.y = Math.sin(this.animTime * 22) * 0.65;
      this.tailBase.rotation.x = 0.45;
      this.tailTipPivot.rotation.y = Math.sin(this.animTime * 22 - 0.5) * 0.45;
      this.legs.forEach((l) => (l.pivot.rotation.x = -0.38));
      return;
    }

    this.meshGroup.rotation.y = 0;

    // Estado 2: Reação suave ao errar
    if (this.sadTimer > 0) {
      this.sadTimer = Math.max(0, this.sadTimer - dt);
      const t = this.animTime * 10;
      this.meshGroup.position.y = this.jumpOffset;
      this.bodyPivot.rotation.x = 0.08;
      this.headPivot.rotation.set(0.22, Math.sin(t) * 0.32, 0);
      this.ears[0].rotation.z = 0.68;
      this.ears[1].rotation.z = -0.68;
      this.ears[0].rotation.x = 0.25;
      this.ears[1].rotation.x = 0.25;
      this.tailBase.rotation.x = -0.35;
      this.tailBase.rotation.y = Math.sin(this.animTime * 3) * 0.12;
      this.tailTipPivot.rotation.y = 0;
      this.legs.forEach((l) => (l.pivot.rotation.x = 0));
      return;
    }

    // Estado 3: Caminhando / Correndo vs Descanso (Idle)
    const isMoving = moveSpeed > 0.25;

    if (isMoving) {
      this.idleTimer = 0;
      const strideFreq = isRunning ? 15.5 : 10.0;
      const strideAmp = isRunning ? 0.78 : 0.48;
      const t = this.animTime * strideFreq;

      // Ciclo natural das 4 patas
      for (const leg of this.legs) {
        if (!this.isGrounded) {
          leg.pivot.rotation.x = -0.45;
        } else {
          leg.pivot.rotation.x = Math.sin(t + leg.phase) * strideAmp;
        }
      }

      // Balanço vertical do corpo e leve inclinação ao correr
      const bounce = this.isGrounded ? Math.abs(Math.sin(t)) * (isRunning ? 0.11 : 0.055) : 0;
      this.meshGroup.position.y = this.jumpOffset + bounce;
      this.bodyPivot.rotation.x = isRunning ? 0.08 + Math.sin(t) * 0.04 : Math.sin(t) * 0.025;
      this.bodyPivot.rotation.z = Math.cos(t) * 0.04;

      // Cabeça equilibrada com orelhas balançando
      this.headPivot.rotation.x = -this.bodyPivot.rotation.x * 0.5 + Math.sin(t) * 0.05;
      this.headPivot.rotation.y = Math.sin(t * 0.5) * 0.06;
      this.headPivot.rotation.z = 0;

      const earBob = Math.sin(t - 0.5) * (isRunning ? 0.24 : 0.14);
      this.ears[0].rotation.x = earBob;
      this.ears[1].rotation.x = -earBob * 0.65;
      this.ears[0].rotation.z = 0.18 + Math.abs(earBob) * 0.35;
      this.ears[1].rotation.z = -0.18 - Math.abs(earBob) * 0.35;

      // Cauda ondulando com fluidez
      this.tailBase.rotation.y = Math.sin(t * 0.75) * (isRunning ? 0.42 : 0.32);
      this.tailBase.rotation.x = isRunning ? 0.12 : 0.22 + Math.sin(t) * 0.08;
      this.tailTipPivot.rotation.y = Math.sin(t * 0.75 - 0.7) * 0.38;

      // Lenço esvoaçando
      this.scarfTail.rotation.y = 0.45 + Math.sin(t * 0.9) * 0.25;

      // Poeira brilhante ao correr
      if (isRunning && this.isGrounded) {
        this.stepDustTimer += dt;
        if (this.stepDustTimer > 0.13) {
          this.stepDustTimer = 0;
          this._spawnPawDust();
        }
      }
    } else {
      // Animação de descanso (Idle): respiração suave, olha para os lados e mexe a cauda!
      this.idleTimer += dt;
      const breath = Math.sin(this.animTime * 2.4) * 0.02;
      this.meshGroup.position.y = this.jumpOffset + breath;
      this.bodyPivot.rotation.x = breath * 0.6;
      this.bodyPivot.rotation.z = 0;

      this.legs.forEach((l) => {
        l.pivot.rotation.x = THREE.MathUtils.lerp(l.pivot.rotation.x, this.isGrounded ? 0 : -0.4, dt * 10);
      });

      // Olha curiosamente para esquerda e direita com pausas naturais
      const lookWave = Math.sin(this.idleTimer * 0.85);
      const lookYaw = Math.sign(lookWave) * Math.pow(Math.abs(lookWave), 1.6) * 0.46;
      const lookTilt = Math.sin(this.idleTimer * 0.85) * 0.09;
      this.headPivot.rotation.y = THREE.MathUtils.lerp(this.headPivot.rotation.y, lookYaw, dt * 4.5);
      this.headPivot.rotation.x = THREE.MathUtils.lerp(this.headPivot.rotation.x, Math.sin(this.animTime * 1.4) * 0.05, dt * 5);
      this.headPivot.rotation.z = THREE.MathUtils.lerp(this.headPivot.rotation.z, lookTilt, dt * 4.5);

      // Orelhinhas mexendo sutilmente
      const earTwitch = Math.sin(this.animTime * 3.1) > 0.94 ? 0.22 : 0;
      this.ears[0].rotation.z = THREE.MathUtils.lerp(this.ears[0].rotation.z, 0.16 + earTwitch, dt * 10);
      this.ears[1].rotation.z = THREE.MathUtils.lerp(this.ears[1].rotation.z, -0.16, dt * 10);
      this.ears[0].rotation.x = THREE.MathUtils.lerp(this.ears[0].rotation.x, Math.sin(this.animTime * 1.7) * 0.06, dt * 6);
      this.ears[1].rotation.x = THREE.MathUtils.lerp(this.ears[1].rotation.x, Math.cos(this.animTime * 1.7) * 0.06, dt * 6);

      // Cauda balançando tranquilamente
      this.tailBase.rotation.y = Math.sin(this.animTime * 2.8) * 0.36;
      this.tailBase.rotation.x = 0.28 + Math.sin(this.animTime * 1.6) * 0.07;
      this.tailTipPivot.rotation.y = Math.sin(this.animTime * 2.8 - 0.65) * 0.32;
    }
  }
}
