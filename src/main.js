import * as THREE from 'three';
import { SIGNS_DATA, TRACKS_DATA, CHALLENGES_DATA } from './data/content.js';
import { WORLD_RADIUS, getWalkableHeight, isDeepWater } from './world/terrain.js';
import { buildMagicalForest } from './world/forest.js';
import { FoxCharacter } from './entities/fox.js';
import { GameController } from './controls/controller.js';
import { GameHUD } from './ui/hud.js';
import { sound } from './audio/sound.js';
import { formatTimeOfDay } from './config/forms.js';

// ==================== CONFIGURAÇÃO DA CENA 3D ====================
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 260);
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
container.appendChild(renderer.domElement);

// ==================== CONSTRUÇÃO DO MUNDO E PERSONAGEM ====================
const forest = buildMagicalForest(scene);
const fox = new FoxCharacter(scene);
const startX = -6;
const startZ = 0;
fox.root.position.set(startX, getWalkableHeight(startX, startZ), startZ);
fox.root.rotation.y = Math.PI; // olhando para a primeira placa educativa (-Z)

const controller = new GameController(renderer.domElement, camera);
controller.paused = true; // inicia pausado na tela de boas-vindas
controller.onJumpPressed = () => {
  if (fox.jump()) sound.playJump();
};

// Liga controles virtuais (celulares e tablets)
controller.bindVirtualControls({
  padButtons: Array.from(document.querySelectorAll('.dpad .vbtn')).map((el) => ({
    el,
    dir: el.dataset.dir
  })),
  runBtn: document.getElementById('vbtn-run'),
  jumpBtn: document.getElementById('vbtn-jump')
});

// ==================== ESTADO DO JOGO ====================
const gameState = {
  studentName: 'Estudante',
  studentClass: 'Turma',
  startedAt: null,
  startedClock: '',
  finishedAt: null,
  finishedClock: '',
  activityDurationSeconds: null,
  score: 0,
  correctCount: 0,
  wrongAttempts: 0,
  completedChallenges: new Set(),
  readSigns: new Set(),
  completedTracks: new Set(),
  trackRuns: [],
  activeTrack: null, // { track, startTime, totalDist }
  victoryShown: false,
  lastWaterToastAt: 0
};

function getActivityElapsedSeconds() {
  if (gameState.activityDurationSeconds !== null) {
    return gameState.activityDurationSeconds;
  }
  if (!gameState.startedAt) return 0;
  return (performance.now() - gameState.startedAt) / 1000;
}

// Controle de histerese para coleta automática (evita reabrir card enquanto a raposa ainda está dentro do anel)
const insideZones = new Set();

const hud = new GameHUD({
  onPauseChange: (paused) => {
    controller.paused = paused;
  },
  onStartGame: ({ studentName, studentClass }) => {
    gameState.studentName = studentName;
    gameState.studentClass = studentClass;
    gameState.startedAt = performance.now();
    gameState.startedClock = formatTimeOfDay(new Date());
    gameState.finishedAt = null;
    gameState.finishedClock = '';
    gameState.activityDurationSeconds = null;
    hud.updateActivityTimer(0, false);
    sound.playSignOpen();
    hud.showToast(`🦊 Bem-vindo(a), ${studentName}! Cronômetro da atividade iniciado.`);
  },
  onStudentInfoUpdate: ({ studentName, studentClass }) => {
    gameState.studentName = studentName;
    gameState.studentClass = studentClass;
    try {
      localStorage.setItem('vm_student_name', studentName);
      localStorage.setItem('vm_student_class', studentClass);
    } catch {
      // ignora
    }
  },
  getSubmissionData: () => {
    return {
      studentName: gameState.studentName,
      studentClass: gameState.studentClass,
      score: gameState.score,
      completedCount: gameState.completedChallenges.size,
      totalChallenges: CHALLENGES_DATA.length,
      readSignsCount: gameState.readSigns.size,
      totalSigns: SIGNS_DATA.length,
      trackRunsCount: gameState.trackRuns.length,
      wrongAttempts: gameState.wrongAttempts,
      elapsedSeconds: getActivityElapsedSeconds(),
      startedClock: gameState.startedClock,
      finishedClock: gameState.finishedClock
    };
  },
  onToggleMute: () => sound.toggleMute(),
  onCancelTrack: () => {
    if (gameState.activeTrack) {
      gameState.activeTrack = null;
      hud.hideTrackBanner();
      hud.showToast('Medição cancelada. Passe em PARTIDA quando quiser tentar novamente!');
    }
  },
  onChallengeCorrect: (challenge) => {
    sound.playCorrect();
    fox.triggerCelebrate();

    if (!gameState.completedChallenges.has(challenge.id)) {
      gameState.completedChallenges.add(challenge.id);
      gameState.correctCount += 1;
      gameState.score += challenge.points;
      forest.markChallengeCompleted(challenge.id);

      // Ao finalizar o último desafio (9/9), congela o tempo exato de duração da atividade!
      if (gameState.completedChallenges.size === CHALLENGES_DATA.length && gameState.finishedAt === null) {
        gameState.finishedAt = performance.now();
        gameState.finishedClock = formatTimeOfDay(new Date());
        gameState.activityDurationSeconds = gameState.startedAt
          ? Math.max(1, (gameState.finishedAt - gameState.startedAt) / 1000)
          : 0;
        hud.updateActivityTimer(gameState.activityDurationSeconds, true);
      }

      hud.updateStats(gameState);
      hud.showToast(`🎉 +${challenge.points} pontos! Desafio "${challenge.title}" concluído!`, true);
    }
  },
  onChallengeWrong: () => {
    gameState.wrongAttempts += 1;
    sound.playWrong();
    fox.triggerSad();
  },
  onChallengeClosed: () => {
    if (gameState.completedChallenges.size === CHALLENGES_DATA.length && !gameState.victoryShown) {
      gameState.victoryShown = true;
      setTimeout(() => {
        sound.playVictory();
        fox.triggerCelebrate();
        hud.showVictory({
          score: gameState.score,
          correctCount: gameState.correctCount,
          readSignsCount: gameState.readSigns.size,
          trackRunsCount: gameState.trackRuns.length,
          durationSeconds: getActivityElapsedSeconds(),
          startedClock: gameState.startedClock,
          finishedClock: gameState.finishedClock
        });
      }, 450);
    }
  }
});

// Exibe controles virtuais automaticamente em telas sensíveis ao toque / telas pequenas
if ('ontouchstart' in window || navigator.maxTouchPoints > 0 || window.innerWidth <= 900) {
  hud.enableTouchControlsByDefault();
}

hud.updateStats(gameState);

// ==================== LÓGICA DE COLETA AUTOMÁTICA NO CHÃO ====================
function checkAutomaticZones(nowSec) {
  if (controller.paused) return;
  const fx = fox.root.position.x;
  const fz = fox.root.position.z;

  // 1. Placas educativas
  for (const sign of SIGNS_DATA) {
    const dist = Math.hypot(fx - sign.position.x, fz - sign.position.z);
    const zoneKey = `sign:${sign.id}`;
    if (dist < 2.25) {
      if (!insideZones.has(zoneKey)) {
        insideZones.add(zoneKey);
        sound.playSignOpen();
        if (!gameState.readSigns.has(sign.id)) {
          gameState.readSigns.add(sign.id);
          gameState.score += 30;
          forest.markSignRead(sign.id);
          hud.updateStats(gameState);
          hud.showToast(`📘 Placa descoberta! +30 pontos`, true);
        }
        hud.openSign(sign);
        return;
      }
    } else if (dist > 3.1) {
      insideZones.delete(zoneKey);
    }
  }

  // 2. Percursos cronometrados (Partida e Chegada)
  for (const track of TRACKS_DATA) {
    const distStart = Math.hypot(fx - track.start.x, fz - track.start.z);
    const startKey = `track-start:${track.id}`;
    if (distStart < 2.3) {
      if (!insideZones.has(startKey)) {
        insideZones.add(startKey);
        const totalDist = Math.hypot(track.end.x - track.start.x, track.end.z - track.start.z);
        gameState.activeTrack = {
          track,
          startTime: performance.now(),
          totalDist
        };
        sound.playTrackStart();
        hud.showTrackBanner(track);
        hud.showToast(`⏱️ Cronômetro iniciado na ${track.name}! Corra até a CHEGADA!`);
      }
    } else if (distStart > 3.2) {
      insideZones.delete(startKey);
    }

    const distEnd = Math.hypot(fx - track.end.x, fz - track.end.z);
    const endKey = `track-end:${track.id}`;
    if (distEnd < 2.4) {
      if (!insideZones.has(endKey) && gameState.activeTrack && gameState.activeTrack.track.id === track.id) {
        insideZones.add(endKey);
        const elapsedSec = Math.max(0.25, (performance.now() - gameState.activeTrack.startTime) / 1000);
        const vmMs = track.distanceMeters / elapsedSec;
        const vmKmh = vmMs * 3.6;
        const runRecord = {
          trackId: track.id,
          trackName: track.name,
          distanceMeters: track.distanceMeters,
          elapsedSec,
          vmMs,
          vmKmh,
          benchmarkNote: track.benchmarkNote
        };

        gameState.activeTrack = null;
        gameState.trackRuns.push(runRecord);
        hud.hideTrackBanner();
        sound.playTrackFinish();
        fox.triggerCelebrate();

        if (!gameState.completedTracks.has(track.id)) {
          gameState.completedTracks.add(track.id);
          gameState.score += 50;
          hud.showToast(`🏁 +50 pontos! Percurso "${track.name}" medido!`, true);
        }
        hud.updateStats(gameState);
        hud.showTrackResult(runRecord);
        return;
      }
    } else if (distEnd > 3.3) {
      insideZones.delete(endKey);
    }
  }

  // 3. Desafios Educativos (ignora desafios já concluídos para nunca se repetirem)
  for (const ch of CHALLENGES_DATA) {
    if (gameState.completedChallenges.has(ch.id)) continue;

    const dist = Math.hypot(fx - ch.position.x, fz - ch.position.z);
    const chKey = `ch:${ch.id}`;
    if (dist < 2.45) {
      if (!insideZones.has(chKey)) {
        insideZones.add(chKey);
        sound.playChallengeOpen();
        hud.openChallenge(ch, false);
        return;
      }
    } else if (dist > 3.35) {
      insideZones.delete(chKey);
    }
  }

  // Atualiza cronômetro ao vivo se houver pista ativa
  if (gameState.activeTrack) {
    const { track, startTime, totalDist } = gameState.activeTrack;
    const elapsedSec = (performance.now() - startTime) / 1000;
    const distToFinish = Math.hypot(fx - track.end.x, fz - track.end.z);
    const progress = 1 - Math.min(1, distToFinish / Math.max(1, totalDist));
    hud.updateTrackBanner(elapsedSec, progress);
  }
}

// ==================== MOVIMENTAÇÃO FLUIDA DA RAPOSA ====================
const WALK_SPEED = 5.4;
const RUN_SPEED = 9.6;

function updateFoxMovement(dt, nowSec) {
  const input = controller.getMovementInput();
  let actualSpeed = 0;

  if (input.magnitude > 0.01) {
    const targetSpeed = (input.isRunning ? RUN_SPEED : WALK_SPEED) * input.magnitude;
    const nextX = fox.root.position.x + input.moveX * targetSpeed * dt;
    const nextZ = fox.root.position.z + input.moveZ * targetSpeed * dt;

    let finalX = nextX;
    let finalZ = nextZ;

    // Limite circular da floresta
    const distFromOrigin = Math.hypot(finalX, finalZ);
    const maxR = WORLD_RADIUS - 1.2;
    if (distFromOrigin > maxR) {
      finalX = (finalX / distFromOrigin) * maxR;
      finalZ = (finalZ / distFromOrigin) * maxR;
    }

    // Colisão suave com troncos grandes e rochas
    const foxRadius = 0.52;
    for (const col of forest.animatedObjects.colliders) {
      const dx = finalX - col.x;
      const dz = finalZ - col.z;
      const d = Math.hypot(dx, dz);
      const minD = foxRadius + col.r;
      if (d < minD && d > 0.001) {
        const push = (minD - d) / d;
        finalX += dx * push;
        finalZ += dz * push;
      }
    }

    // Evita cair em água funda (incentivando o uso das pontes!)
    if (isDeepWater(finalX, finalZ)) {
      // Tenta deslizar separadamente em X ou Z
      if (!isDeepWater(finalX, fox.root.position.z)) {
        finalZ = fox.root.position.z;
      } else if (!isDeepWater(fox.root.position.x, finalZ)) {
        finalX = fox.root.position.x;
      } else {
        finalX = fox.root.position.x;
        finalZ = fox.root.position.z;
        if (nowSec - gameState.lastWaterToastAt > 4.5) {
          gameState.lastWaterToastAt = nowSec;
          hud.showToast('🌉 A água é funda! Atravesse o rio pelas pontes de madeira.');
        }
      }
    }

    actualSpeed = Math.hypot(finalX - fox.root.position.x, finalZ - fox.root.position.z) / Math.max(0.001, dt);
    fox.root.position.x = finalX;
    fox.root.position.z = finalZ;

    // Rotação suave na direção do movimento
    const targetYaw = Math.atan2(input.moveX, input.moveZ);
    let diff = targetYaw - fox.root.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    fox.root.rotation.y += diff * Math.min(1, dt * 11);
  }

  // Segue suavemente a altura do terreno / pontes
  const groundY = getWalkableHeight(fox.root.position.x, fox.root.position.z);
  fox.root.position.y = THREE.MathUtils.lerp(fox.root.position.y, groundY, Math.min(1, dt * 16));

  fox.update(dt, actualSpeed, input.isRunning);
}

// ==================== LOOP PRINCIPAL 60 FPS ====================
const clock = new THREE.Clock();

let lastTimerSecond = -1;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  // Atualiza cronômetro geral da atividade no HUD (para automaticamente ao concluir 9/9)
  if (gameState.startedAt && gameState.finishedAt === null) {
    const sec = Math.floor(getActivityElapsedSeconds());
    if (sec !== lastTimerSecond) {
      lastTimerSecond = sec;
      hud.updateActivityTimer(sec, false);
    }
  }

  updateFoxMovement(dt, elapsed);
  checkAutomaticZones(elapsed);
  forest.update(elapsed, dt);
  controller.updateCamera(fox.root.position, dt);
  hud.updateMinimap(fox.root.position, fox.root.rotation.y, gameState);

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
