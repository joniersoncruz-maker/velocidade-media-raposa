import { SIGNS_DATA, TRACKS_DATA, MOVEMENT_MODES, CHALLENGES_DATA, EVERYDAY_EXAMPLES } from '../data/content.js';
import { WORLD_RADIUS, TRAIL_SEGMENTS, BRIDGES, getRiverCenterX, getRiverHalfWidth } from '../world/terrain.js';
import { buildSubmissionPayload, submitResultDirectly, formatTimerClock, formatDuration } from '../config/forms.js';

function fmtPt(num, decimals = 2) {
  return Number(num).toFixed(decimals).replace('.', ',');
}

export class GameHUD {
  constructor(callbacks) {
    this.cb = callbacks; // { onPauseChange, onChallengeCorrect, onChallengeWrong, onToggleMute, onCancelTrack, onStartGame }
    this.currentChallenge = null;
    this.challengeState = {
      answeredCorrectly: false,
      solutionViewed: false,
      hadWrongAttempt: false
    };
    this.openModal = 'welcome'; // 'welcome' | 'sign' | 'trackResult' | 'challenge' | 'notebook' | 'victory' | null
    this.hasSubmitted = false;
    this.isSubmitting = false;

    this._cacheElements();
    this._populateStaticNotebook();
    this._bindEvents();
    this._observeTopHudHeight();
  }

  _observeTopHudHeight() {
    const topHud = document.getElementById('top-hud');
    if (!topHud) return;
    const syncOffset = () => {
      const rect = topHud.getBoundingClientRect();
      document.documentElement.style.setProperty('--hud-offset', `${Math.ceil(rect.bottom + 12)}px`);
    };
    syncOffset();
    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(syncOffset).observe(topHud);
    }
    window.addEventListener('resize', syncOffset);
  }

  _syncTouchControlsState(visible) {
    this.el.virtualControls.classList.toggle('hidden', !visible);
    document.body.classList.toggle('touch-controls-open', visible);
    this.el.btnToggleTouch.classList.toggle('active', visible);
    this.el.btnToggleTouch.setAttribute('aria-pressed', String(visible));
  }

  _cacheElements() {
    this.el = {
      progressLabel: document.getElementById('progress-label'),
      progressFill: document.getElementById('progress-fill'),
      progressPercent: document.getElementById('progress-percent'),
      statScore: document.getElementById('stat-score'),
      statCorrect: document.getElementById('stat-correct'),
      statSigns: document.getElementById('stat-signs'),
      statTimerPill: document.getElementById('stat-timer-pill'),
      statTimer: document.getElementById('stat-timer'),
      btnNotebook: document.getElementById('btn-notebook'),
      btnInstructions: document.getElementById('btn-instructions'),
      btnOpenSubmit: document.getElementById('btn-open-submit'),
      btnToggleTouch: document.getElementById('btn-toggle-touch'),
      btnMute: document.getElementById('btn-mute'),
      virtualControls: document.getElementById('virtual-controls'),

      // Track banner
      trackBanner: document.getElementById('track-banner'),
      trackName: document.getElementById('track-name'),
      trackModePill: document.getElementById('track-mode-pill'),
      trackDistance: document.getElementById('track-distance'),
      trackTime: document.getElementById('track-time'),
      trackTargetMeta: document.getElementById('track-target-meta'),
      trackProgressFill: document.getElementById('track-progress-fill'),
      trackLiveHint: document.getElementById('track-live-hint'),
      btnCancelTrack: document.getElementById('btn-cancel-track'),

      // Track speed-choice modal
      trackChoiceOverlay: document.getElementById('track-choice-overlay'),
      tcTitle: document.getElementById('tc-title'),
      tcPointsBadge: document.getElementById('tc-points-badge'),
      tcDesc: document.getElementById('tc-desc'),
      tcDistance: document.getElementById('tc-distance'),
      tcTime: document.getElementById('tc-time'),
      tcTolerance: document.getElementById('tc-tolerance'),
      tcModesGrid: document.getElementById('tc-modes-grid'),
      btnTcCancel: document.getElementById('btn-tc-cancel'),

      // Toast
      toastContainer: document.getElementById('toast-container'),

      // Sign card
      signCard: document.getElementById('sign-card'),
      signBadge: document.getElementById('sign-badge'),
      signTitle: document.getElementById('sign-title'),
      signFormula: document.getElementById('sign-formula'),
      signSummary: document.getElementById('sign-summary'),
      signBullets: document.getElementById('sign-bullets'),
      signExample: document.getElementById('sign-example'),
      btnCloseSign: document.getElementById('btn-close-sign'),
      btnSignOk: document.getElementById('btn-sign-ok'),
      btnSignNotebook: document.getElementById('btn-sign-notebook'),

      // Track result card
      trackResultCard: document.getElementById('track-result-card'),
      trackResBadge: document.getElementById('track-res-badge'),
      trackResTitle: document.getElementById('track-res-title'),
      trackResOutcomeBanner: document.getElementById('track-res-outcome-banner'),
      trackResOutcomeTitle: document.getElementById('track-res-outcome-title'),
      trackResPointsDelta: document.getElementById('track-res-points-delta'),
      resDs: document.getElementById('res-ds'),
      resDt: document.getElementById('res-dt'),
      resVmMs: document.getElementById('res-vm-ms'),
      resVmKmh: document.getElementById('res-vm-kmh'),
      resCalcDetail: document.getElementById('res-calc-detail'),
      resBenchmark: document.getElementById('res-benchmark'),
      btnCloseTrackRes: document.getElementById('btn-close-track-res'),
      btnTrackResRetry: document.getElementById('btn-track-res-retry'),
      btnTrackResOk: document.getElementById('btn-track-res-ok'),

      // Challenge modal
      chOverlay: document.getElementById('challenge-overlay'),
      chLevelBadge: document.getElementById('ch-level-badge'),
      chTitle: document.getElementById('ch-title'),
      chPointsBadge: document.getElementById('ch-points-badge'),
      chStory: document.getElementById('ch-story'),
      chDataChips: document.getElementById('ch-data-chips'),
      chQuestion: document.getElementById('ch-question'),
      chOptions: document.getElementById('ch-options'),
      chHintBox: document.getElementById('ch-hint-box'),
      chHintText: document.getElementById('ch-hint-text'),
      chSolutionBox: document.getElementById('ch-solution-box'),
      chSolutionHeading: document.getElementById('ch-solution-heading'),
      chSolutionFormula: document.getElementById('ch-solution-formula'),
      chSolutionSteps: document.getElementById('ch-solution-steps'),
      chSolutionConclusion: document.getElementById('ch-solution-conclusion'),
      btnChRetry: document.getElementById('btn-ch-retry'),
      btnChShowSolution: document.getElementById('btn-ch-show-solution'),
      chLockNote: document.getElementById('ch-advance-lock-note'),
      btnChContinue: document.getElementById('btn-ch-continue'),

      // Notebook
      nbOverlay: document.getElementById('notebook-overlay'),
      btnCloseNotebook: document.getElementById('btn-close-notebook'),
      nbTabs: Array.from(document.querySelectorAll('.nb-tab')),
      nbPanels: {
        conceitos: document.getElementById('nb-panel-conceitos'),
        conversao: document.getElementById('nb-panel-conversao'),
        diario: document.getElementById('nb-panel-diario')
      },
      nbEverydayList: document.getElementById('nb-everyday-list'),
      convMs: document.getElementById('conv-ms'),
      convKmh: document.getElementById('conv-kmh'),
      convExp: document.getElementById('conv-explanation'),
      nbTracksLog: document.getElementById('nb-tracks-log'),
      nbChallengesLog: document.getElementById('nb-challenges-log'),
      nbSignsLog: document.getElementById('nb-signs-log'),

      // Welcome & Victory
      welcomeOverlay: document.getElementById('welcome-overlay'),
      studentForm: document.getElementById('student-id-form'),
      studentNameInput: document.getElementById('student-name'),
      studentClassInput: document.getElementById('student-class'),
      studentFormError: document.getElementById('student-form-error'),
      btnStartGame: document.getElementById('btn-start-game'),

      // Instructions modal
      instructionsOverlay: document.getElementById('instructions-overlay'),
      instStatusBanner: document.getElementById('inst-status-banner'),
      btnCloseInstructions: document.getElementById('btn-close-instructions'),
      btnInstOk: document.getElementById('btn-inst-ok'),

      // Submit modal (Google Forms)
      submitOverlay: document.getElementById('submit-overlay'),
      btnCloseSubmit: document.getElementById('btn-close-submit'),
      subEditName: document.getElementById('sub-edit-name'),
      subEditClass: document.getElementById('sub-edit-class'),
      subScore: document.getElementById('sub-score'),
      subChallenges: document.getElementById('sub-challenges'),
      subExplore: document.getElementById('sub-explore'),
      subDuration: document.getElementById('sub-duration'),
      subDurationWindow: document.getElementById('sub-duration-window'),
      subVerifyCode: document.getElementById('sub-verify-code'),
      subSuccessBox: document.getElementById('sub-success-box'),
      subErrorBox: document.getElementById('sub-error-box'),
      subErrorText: document.getElementById('sub-error-text'),
      subUnconfiguredNote: document.getElementById('sub-unconfigured-note'),
      btnCopySummary: document.getElementById('btn-copy-summary'),
      btnLaunchForms: document.getElementById('btn-launch-forms'),

      victoryOverlay: document.getElementById('victory-overlay'),
      vicScore: document.getElementById('vic-score'),
      vicDuration: document.getElementById('vic-duration'),
      vicDurationWindow: document.getElementById('vic-duration-window'),
      vicCorrect: document.getElementById('vic-correct'),
      vicSigns: document.getElementById('vic-signs'),
      btnVictorySubmit: document.getElementById('btn-victory-submit'),
      btnVictoryNotebook: document.getElementById('btn-victory-notebook'),
      btnVictoryExplore: document.getElementById('btn-victory-explore'),

      // Minimap
      minimapCanvas: document.getElementById('minimap-canvas')
    };

    this.minimapCtx = this.el.minimapCanvas.getContext('2d');
  }

  _populateStaticNotebook() {
    this.el.nbEverydayList.innerHTML = EVERYDAY_EXAMPLES.map(
      (ex) => `
      <div class="everyday-card">
        <span class="ev-icon">${ex.icon}</span>
        <div>
          <div class="ev-name">${ex.label}</div>
          <div class="ev-val">${ex.ms} (${ex.kmh})</div>
        </div>
      </div>`
    ).join('');
  }

  _bindEvents() {
    // Pré-carrega nome/turma salvos localmente (caso o aluno recarregue a página)
    try {
      const savedName = localStorage.getItem('vm_student_name');
      const savedClass = localStorage.getItem('vm_student_class');
      if (savedName) this.el.studentNameInput.value = savedName;
      if (savedClass) this.el.studentClassInput.value = savedClass;
    } catch {
      // ignora restrições de storage
    }

    // Iniciar jogo com identificação do aluno
    this.el.studentForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const studentName = this.el.studentNameInput.value.trim();
      const studentClass = this.el.studentClassInput.value.trim();
      if (!studentName || !studentClass) {
        this.el.studentFormError.classList.remove('hidden');
        if (!studentName) this.el.studentNameInput.focus();
        else this.el.studentClassInput.focus();
        return;
      }
      this.el.studentFormError.classList.add('hidden');
      try {
        localStorage.setItem('vm_student_name', studentName);
        localStorage.setItem('vm_student_class', studentClass);
      } catch {
        // ignora restrições de storage
      }
      this.el.welcomeOverlay.classList.add('hidden');
      this.openModal = null;
      this.cb.onPauseChange(false);
      if (this.cb.onStartGame) this.cb.onStartGame({ studentName, studentClass });
    });

    // Botão Instruções no HUD
    const closeInstructions = () => {
      this.el.instructionsOverlay.classList.add('hidden');
      if (this.openModal === 'instructions') {
        this.openModal = null;
        this.cb.onPauseChange(false);
      }
    };
    this.el.btnInstructions.addEventListener('click', () => {
      if (this.openModal === 'instructions') {
        closeInstructions();
      } else if (this.openModal === 'challenge' || this.openModal === 'welcome') {
        this.showToast('Conclua a tela atual primeiro para abrir as instruções!');
      } else {
        this.openInstructions();
      }
    });
    this.el.btnCloseInstructions.addEventListener('click', closeInstructions);
    this.el.btnInstOk.addEventListener('click', closeInstructions);

    // Botão Enviar Resultado no HUD (só funciona quando todos os desafios estiverem concluídos)
    this.el.btnOpenSubmit.addEventListener('click', () => {
      if (this.openModal === 'challenge' || this.openModal === 'welcome') {
        this.showToast('Conclua a tela atual antes de enviar o resultado!');
        return;
      }
      this.openSubmitModal();
    });

    const closeSubmit = () => {
      this.el.submitOverlay.classList.add('hidden');
      if (this.openModal === 'submit') {
        this.openModal = null;
        this.cb.onPauseChange(false);
      }
    };
    this.el.btnCloseSubmit.addEventListener('click', closeSubmit);

    // Atualiza código verificador ao vivo se o aluno corrigir nome ou turma
    const refreshSubmissionOnEdit = () => {
      if (this.cb.onStudentInfoUpdate) {
        this.cb.onStudentInfoUpdate({
          studentName: this.el.subEditName.value.trim() || 'Aluno(a)',
          studentClass: this.el.subEditClass.value.trim() || 'Sem turma'
        });
      }
      this._refreshSubmitModalValues();
    };
    this.el.subEditName.addEventListener('input', refreshSubmissionOnEdit);
    this.el.subEditClass.addEventListener('input', refreshSubmissionOnEdit);

    this.el.btnCopySummary.addEventListener('click', async () => {
      if (!this.latestPayload) return;
      try {
        await navigator.clipboard.writeText(this.latestPayload.plainSummary);
        this.showToast('📋 Resumo e código verificador copiados!', true);
      } catch {
        this.showToast('Selecione e copie o código verificador exibido na tela.');
      }
    });

    this.el.btnLaunchForms.addEventListener('click', async () => {
      if (!this.latestPayload || this.isSubmitting || this.hasSubmitted) return;
      const snapshot = this.cb.getSubmissionData ? this.cb.getSubmissionData() : null;
      if (!snapshot || snapshot.completedCount < snapshot.totalChallenges) {
        this.showToast('🔒 Conclua todos os desafios antes de registrar!');
        return;
      }
      if (!this.latestPayload.isConfigured) {
        this.showToast('⚠️ Configure o destino da planilha em src/config/forms.js primeiro.');
        return;
      }

      const cleanName = this.el.subEditName.value.trim();
      const cleanClass = this.el.subEditClass.value.trim();
      if (!cleanName || !cleanClass) {
        this.showToast('Informe seu nome completo e turma antes de enviar!');
        return;
      }

      this.isSubmitting = true;
      this.el.subErrorBox.classList.add('hidden');
      this.el.btnLaunchForms.disabled = true;
      this.el.btnLaunchForms.textContent = '⏳ Registrando dados...';

      try {
        await submitResultDirectly(this.latestPayload);
        this.hasSubmitted = true;
        this.el.subEditName.disabled = true;
        this.el.subEditClass.disabled = true;
        this.el.subSuccessBox.classList.remove('hidden');
        this.el.btnLaunchForms.textContent = '✅ Dados Registrados';
        this.el.btnOpenSubmit.innerHTML = '<span>✅</span><span class="btn-label">Registrado</span>';
        this.showToast('✅ Dados registrados com sucesso na planilha!', true);
      } catch (err) {
        this.el.subErrorText.textContent =
          'Verifique sua conexão com a internet e tente novamente. Se o problema continuar, use o botão "Copiar Comprovante".';
        this.el.subErrorBox.classList.remove('hidden');
        this.el.btnLaunchForms.disabled = false;
        this.el.btnLaunchForms.textContent = '📤 Tentar Enviar Novamente';
      } finally {
        this.isSubmitting = false;
      }
    });

    // Som
    this.el.btnMute.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.el.btnMute.textContent = muted ? '🔇' : '🔊';
    });

    // Botões virtuais toggle
    this.el.btnToggleTouch.setAttribute('aria-pressed', 'false');
    this.el.btnToggleTouch.addEventListener('click', () => {
      const nextVisible = this.el.virtualControls.classList.contains('hidden');
      this._syncTouchControlsState(nextVisible);
    });

    // Caderno de Física
    this.el.btnNotebook.addEventListener('click', () => {
      if (this.openModal === 'notebook') {
        this.closeNotebook();
      } else if (this.openModal !== 'challenge') {
        this.openNotebook('conceitos');
      } else {
        this.showToast('Conclua ou visualize a explicação do desafio atual primeiro!');
      }
    });
    this.el.btnCloseNotebook.addEventListener('click', () => this.closeNotebook());

    // Abas do Caderno
    this.el.nbTabs.forEach((tab) => {
      tab.addEventListener('click', () => this._switchNotebookTab(tab.dataset.tab));
    });

    // Conversor interativo m/s <-> km/h
    this.el.convMs.addEventListener('input', () => {
      const val = parseFloat(this.el.convMs.value);
      if (Number.isFinite(val)) {
        const kmh = val * 3.6;
        this.el.convKmh.value = Number(kmh.toFixed(2));
        this.el.convExp.textContent = `${fmtPt(val, 2)} m/s × 3,6 = ${fmtPt(kmh, 2)} km/h`;
      }
    });

    this.el.convKmh.addEventListener('input', () => {
      const val = parseFloat(this.el.convKmh.value);
      if (Number.isFinite(val)) {
        const ms = val / 3.6;
        this.el.convMs.value = Number(ms.toFixed(2));
        this.el.convExp.textContent = `${fmtPt(val, 2)} km/h ÷ 3,6 = ${fmtPt(ms, 2)} m/s`;
      }
    });

    // Fechar placa informativa
    const closeSign = () => {
      this.el.signCard.classList.add('hidden');
      if (this.openModal === 'sign') {
        this.openModal = null;
        this.cb.onPauseChange(false);
      }
    };
    this.el.btnCloseSign.addEventListener('click', closeSign);
    this.el.btnSignOk.addEventListener('click', closeSign);
    this.el.btnSignNotebook.addEventListener('click', () => {
      closeSign();
      this.openNotebook('conceitos');
    });

    // Modal de escolha de velocidade na linha de partida
    const closeTrackChoice = () => {
      this.el.trackChoiceOverlay.classList.add('hidden');
      if (this.openModal === 'trackChoice') {
        this.openModal = null;
        this.cb.onPauseChange(false);
      }
    };
    this.el.btnTcCancel.addEventListener('click', closeTrackChoice);

    // Fechar resultado do percurso cronometrado
    const closeTrackRes = () => {
      this.el.trackResultCard.classList.add('hidden');
      if (this.openModal === 'trackResult') {
        this.openModal = null;
        this.cb.onPauseChange(false);
      }
    };
    this.el.btnCloseTrackRes.addEventListener('click', closeTrackRes);
    this.el.btnTrackResOk.addEventListener('click', closeTrackRes);
    this.el.btnTrackResRetry.addEventListener('click', () => {
      const trackToRetry = this.lastTrackResultTrack;
      closeTrackRes();
      if (trackToRetry && this.cb.onTrackRetry) {
        this.cb.onTrackRetry(trackToRetry);
      }
    });

    // Cancelar cronômetro em andamento
    this.el.btnCancelTrack.addEventListener('click', () => {
      if (this.cb.onCancelTrack) this.cb.onCancelTrack();
    });

    // Botões do modal de desafio
    this.el.btnChRetry.addEventListener('click', () => {
      if (this.currentChallenge) {
        this._renderChallengeBody(this.currentChallenge);
      }
    });

    this.el.btnChShowSolution.addEventListener('click', () => {
      this._revealSolution(false);
    });

    this.el.btnChContinue.addEventListener('click', () => {
      if (!this.challengeState.solutionViewed) return;
      this.el.chOverlay.classList.add('hidden');
      this.openModal = null;
      this.currentChallenge = null;
      this.cb.onPauseChange(false);
      if (this.cb.onChallengeClosed) this.cb.onChallengeClosed();
    });

    // Victory buttons
    this.el.btnVictorySubmit.addEventListener('click', () => {
      this.el.victoryOverlay.classList.add('hidden');
      this.openSubmitModal();
    });
    this.el.btnVictoryExplore.addEventListener('click', () => {
      this.el.victoryOverlay.classList.add('hidden');
      this.openModal = null;
      this.cb.onPauseChange(false);
    });
    this.el.btnVictoryNotebook.addEventListener('click', () => {
      this.el.victoryOverlay.classList.add('hidden');
      this.openNotebook('diario');
    });

    // Atalhos de teclado (C para Caderno, Esc para fechar modais permitidos)
    window.addEventListener('keydown', (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.code === 'KeyC' && this.openModal !== 'challenge' && this.openModal !== 'welcome') {
        if (this.openModal === 'notebook') this.closeNotebook();
        else this.openNotebook('conceitos');
      } else if (e.code === 'Escape') {
        if (this.openModal === 'sign') closeSign();
        else if (this.openModal === 'trackChoice') closeTrackChoice();
        else if (this.openModal === 'trackResult') closeTrackRes();
        else if (this.openModal === 'notebook') this.closeNotebook();
        else if (this.openModal === 'instructions') closeInstructions();
        else if (this.openModal === 'submit') closeSubmit();
        else if (this.openModal === 'victory') {
          this.el.victoryOverlay.classList.add('hidden');
          this.openModal = null;
          this.cb.onPauseChange(false);
        }
        // Nota pedagógica: no desafio, NÃO fecha via Esc sem visualizar a explicação!
      }
    });
  }

  enableTouchControlsByDefault() {
    this._syncTouchControlsState(true);
  }

  showToast(message, isSuccess = false) {
    const div = document.createElement('div');
    div.className = 'toast' + (isSuccess ? ' success' : '');
    div.textContent = message;
    this.el.toastContainer.appendChild(div);
    setTimeout(() => {
      div.style.opacity = '0';
      div.style.transform = 'translateX(16px)';
      div.style.transition = 'all 0.25s ease';
      setTimeout(() => div.remove(), 260);
    }, 3400);
  }

  updateActivityTimer(elapsedSeconds, isFinished = false) {
    if (!this.el.statTimer) return;
    const formatted = formatTimerClock(elapsedSeconds);
    this.el.statTimer.textContent = isFinished ? `${formatted} ✓` : formatted;
    if (this.el.statTimerPill) {
      this.el.statTimerPill.classList.toggle('timer-finished', isFinished);
    }
  }

  updateStats({ score, correctCount, completedChallenges, readSigns, trackRuns }) {
    const totalCh = CHALLENGES_DATA.length;
    const doneCount = completedChallenges.size;
    const pct = Math.round((doneCount / totalCh) * 100);

    this.el.progressLabel.textContent = `Desafios: ${doneCount} / ${totalCh}`;
    this.el.progressFill.style.width = `${pct}%`;
    this.el.progressPercent.textContent = doneCount === totalCh ? '🏆 100%' : `${pct}%`;
    this.el.statScore.textContent = String(score);
    this.el.statCorrect.textContent = String(correctCount);
    this.el.statSigns.textContent = `${readSigns.size}/${SIGNS_DATA.length}`;

    // Garante que o botão "Enviar" só fique visível após concluir TODOS os desafios
    const allCompleted = doneCount >= totalCh;
    this.el.btnOpenSubmit.classList.toggle('hidden', !allCompleted);

    // Atualiza banner de status dentro do modal de Instruções
    if (allCompleted) {
      this.el.instStatusBanner.classList.add('complete');
      this.el.instStatusBanner.innerHTML =
        `✅ <strong>Todos os ${totalCh} desafios concluídos!</strong> O botão <strong>📤 Enviar</strong> já está liberado no topo da tela.`;
    } else {
      const remaining = totalCh - doneCount;
      this.el.instStatusBanner.classList.remove('complete');
      this.el.instStatusBanner.innerHTML =
        `🎯 Progresso atual: <strong>${doneCount} / ${totalCh} desafios</strong> — faltam <strong>${remaining}</strong> para liberar o envio do formulário!`;
    }

    // Atualiza logs do Caderno de Física
    this._renderNotebookLogs(completedChallenges, readSigns, trackRuns);
  }

  _renderNotebookLogs(completedChallenges, readSigns, trackRuns) {
    if (trackRuns.length === 0) {
      this.el.nbTracksLog.innerHTML =
        '<p class="empty-note">Chegue na linha de PARTIDA de uma trilha na floresta e escolha a velocidade ideal para registrar aqui!</p>';
    } else {
      this.el.nbTracksLog.innerHTML = trackRuns
        .slice()
        .reverse()
        .map((r) => {
          const badge =
            r.outcome === 'correct'
              ? `✅ Correta (+${r.earnedPoints} pts)`
              : r.outcome === 'insufficient'
                ? r.rewardLost > 0
                  ? `⏰ Atrasado (−${r.rewardLost} na recompensa → +${r.remainingReward} pts)`
                  : `⏰ Atrasado (mínimo +${r.remainingReward} pts)`
                : r.rewardLost > 0
                  ? `⚡ Antes do tempo (−${r.rewardLost} na recompensa → +${r.remainingReward} pts)`
                  : `⚡ Antes do tempo (mínimo +${r.remainingReward} pts)`;
          return `
          <div class="log-item ${r.outcome === 'correct' ? 'done' : 'track'}">
            <div class="log-item-head">
              <span>${r.modeIcon} ${r.trackName} — ${r.modeName} (${r.speedMs} m/s)</span>
              <span>${badge}</span>
            </div>
            <div class="log-item-sub">
              ΔS = ${r.distanceMeters} m  •  Tempo realizado: <strong>${fmtPt(r.actualTime, 1)} s</strong>  •  Meta: ${fmtPt(r.targetTime, 1)} s ± ${fmtPt(r.tolerance, 1)} s
            </div>
          </div>`;
        })
        .join('');
    }

    const doneList = CHALLENGES_DATA.filter((c) => completedChallenges.has(c.id));
    if (doneList.length === 0) {
      this.el.nbChallengesLog.innerHTML =
        '<p class="empty-note">Explore os totens luminosos na floresta para resolver os desafios de Física!</p>';
    } else {
      this.el.nbChallengesLog.innerHTML = doneList
        .map(
          (c) => `
          <div class="log-item done">
            <div class="log-item-head">
              <span>✓ ${c.title}</span>
              <span>+${c.points} pts</span>
            </div>
            <div class="log-item-sub">
              <strong>${c.solution.formula}</strong> — ${c.solution.conclusion}
            </div>
          </div>`
        )
        .join('');
    }

    const signsList = SIGNS_DATA.filter((s) => readSigns.has(s.id));
    if (signsList.length === 0) {
      this.el.nbSignsLog.innerHTML =
        '<p class="empty-note">Aproxime-se das placas educativas espalhadas pelas trilhas.</p>';
    } else {
      this.el.nbSignsLog.innerHTML = signsList
        .map(
          (s) => `
          <div class="log-item">
            <div class="log-item-head">
              <span>📘 ${s.title}</span>
              <span>${s.shortLabel}</span>
            </div>
            <div class="log-item-sub">${s.summary}</div>
          </div>`
        )
        .join('');
    }
  }

  // ==================== PLACA INFORMATIVA ====================
  openSign(sign) {
    if (this.openModal === 'challenge' || this.openModal === 'welcome') return;
    this.el.trackResultCard.classList.add('hidden');
    this.el.signBadge.textContent = sign.badge;
    this.el.signTitle.textContent = sign.title;
    this.el.signFormula.textContent = sign.formula;
    this.el.signSummary.textContent = sign.summary;
    this.el.signBullets.innerHTML = sign.bullets.map((b) => `<li>${b}</li>`).join('');
    this.el.signExample.textContent = sign.example;

    this.el.signCard.classList.remove('hidden');
    this.openModal = 'sign';
    this.cb.onPauseChange(true);
  }

  // ==================== ESCOLHA DE VELOCIDADE NA PARTIDA ====================
  openTrackChoice(track, availableReward = track.rewardPoints) {
    if (this.openModal === 'challenge' || this.openModal === 'welcome') return;
    this.el.signCard.classList.add('hidden');
    this.el.trackResultCard.classList.add('hidden');
    this.el.nbOverlay.classList.add('hidden');
    this.el.instructionsOverlay.classList.add('hidden');

    const minT = track.targetTimeSeconds - track.toleranceSeconds;
    const maxT = track.targetTimeSeconds + track.toleranceSeconds;

    this.el.tcTitle.textContent = track.name;
    this.el.tcPointsBadge.textContent = `Valendo +${availableReward} pts (−${track.penaltyPoints}/erro)`;
    this.el.tcDesc.textContent = track.description;
    this.el.tcDistance.textContent = `${track.distanceMeters} m`;
    this.el.tcTime.textContent = `${fmtPt(track.targetTimeSeconds, 1)} s`;
    this.el.tcTolerance.textContent = `Tolerância: ± ${fmtPt(track.toleranceSeconds, 1)} s (${fmtPt(minT, 1)} s a ${fmtPt(maxT, 1)} s)`;

    this.el.tcModesGrid.innerHTML = '';
    MOVEMENT_MODES.forEach((mode) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mode-card-btn';
      btn.innerHTML = `
        <span class="mode-icon">${mode.icon}</span>
        <span class="mode-name">${mode.name}</span>
        <span class="mode-speed">${mode.speedMs} m/s</span>
        <span class="mode-tag">${mode.tag}</span>
      `;
      btn.addEventListener('click', () => {
        this.el.trackChoiceOverlay.classList.add('hidden');
        this.openModal = null;
        this.cb.onPauseChange(false);
        if (this.cb.onTrackModeSelected) {
          this.cb.onTrackModeSelected(track, mode);
        }
      });
      this.el.tcModesGrid.appendChild(btn);
    });

    this.el.trackChoiceOverlay.classList.remove('hidden');
    this.openModal = 'trackChoice';
    this.cb.onPauseChange(true);
  }

  // ==================== PERCURSO EM ANDAMENTO ====================
  showTrackBanner(track, mode) {
    this.el.trackName.textContent = track.name;
    this.el.trackModePill.textContent = `${mode.icon} ${mode.name} (${mode.speedMs} m/s)`;
    this.el.trackDistance.textContent = `0,0 / ${track.distanceMeters} m`;
    this.el.trackTime.textContent = '0,00 s';
    this.el.trackTargetMeta.textContent = `${fmtPt(track.targetTimeSeconds, 1)} s ± ${fmtPt(track.toleranceSeconds, 1)} s`;
    this.el.trackProgressFill.style.width = '0%';
    this.el.trackLiveHint.textContent = `A raposa está se deslocando em ${mode.name.toLowerCase()} a velocidade constante de ${mode.speedMs} m/s...`;
    this.el.trackBanner.classList.remove('hidden');
  }

  updateTrackBanner(simDistMeters, totalMeters, simElapsedSec, progressRatio, timeScale = 1) {
    this.el.trackDistance.textContent = `${fmtPt(simDistMeters, 1)} / ${totalMeters} m`;
    this.el.trackTime.textContent = `${fmtPt(simElapsedSec, 2)} s`;
    const pct = Math.max(0, Math.min(100, Math.round(progressRatio * 100)));
    this.el.trackProgressFill.style.width = `${pct}%`;
    if (timeScale > 1.15) {
      this.el.trackLiveHint.textContent = `Cronômetro físico em andamento (visual acelerado ${fmtPt(timeScale, 1)}× para fluidez).`;
    }
  }

  hideTrackBanner() {
    this.el.trackBanner.classList.add('hidden');
  }

  showTrackResult(runRecord, trackObj) {
    this.lastTrackResultTrack = trackObj || null;
    this.el.signCard.classList.add('hidden');
    this.el.trackResTitle.textContent = runRecord.trackName;

    const minT = runRecord.targetTime - runRecord.tolerance;
    const maxT = runRecord.targetTime + runRecord.tolerance;

    this.el.resDs.textContent = `${runRecord.distanceMeters} m`;
    this.el.resVmMs.textContent = `${runRecord.modeName} (${runRecord.speedMs} m/s)`;
    this.el.resDt.textContent = `${fmtPt(runRecord.actualTime, 1)} s`;
    this.el.resVmKmh.textContent = `${fmtPt(runRecord.targetTime, 1)} s ± ${fmtPt(runRecord.tolerance, 1)} s`;

    const isCorrect = runRecord.outcome === 'correct';
    this.el.trackResOutcomeBanner.className = `track-outcome-banner ${isCorrect ? 'outcome-ok' : 'outcome-bad'}`;

    if (runRecord.outcome === 'correct') {
      this.el.trackResBadge.className = 'pill-badge badge-emerald';
      this.el.trackResBadge.textContent = '✅ Percurso Concluído!';
      this.el.trackResOutcomeTitle.textContent = 'Velocidade correta! Chegou no tempo exato!';
      this.el.trackResPointsDelta.textContent = `+${runRecord.earnedPoints} pts`;
      this.el.resCalcDetail.textContent = `t = ${runRecord.distanceMeters} m ÷ ${runRecord.speedMs} m/s = ${fmtPt(runRecord.actualTime, 1)} s  (faixa ideal: ${fmtPt(minT, 1)} s a ${fmtPt(maxT, 1)} s)`;
      this.el.resBenchmark.textContent = `Excelente cálculo! Como Vm = ${runRecord.distanceMeters} / ${fmtPt(runRecord.targetTime, 1)} = ${fmtPt(runRecord.distanceMeters / runRecord.targetTime, 1)} m/s, a opção ${runRecord.modeName} (${runRecord.speedMs} m/s) completou o percurso dentro da tolerância e você ganhou +${runRecord.earnedPoints} pontos!`;
      this.el.btnTrackResRetry.classList.add('hidden');
    } else if (runRecord.outcome === 'insufficient') {
      const penaltyNote =
        runRecord.rewardLost > 0
          ? `Recompensa deste percurso reduzida em −${runRecord.rewardLost} pts (agora vale +${runRecord.remainingReward} pts).`
          : `Recompensa mínima atingida (agora vale +${runRecord.remainingReward} pts).`;
      this.el.trackResBadge.className = 'pill-badge badge-coral';
      this.el.trackResBadge.textContent = '⏰ Chegou Atrasado';
      this.el.trackResOutcomeTitle.textContent = 'Velocidade insuficiente — chegou após o prazo!';
      this.el.trackResPointsDelta.textContent = `Agora vale +${runRecord.remainingReward} pts`;
      this.el.resCalcDetail.textContent = `t = ${runRecord.distanceMeters} m ÷ ${runRecord.speedMs} m/s = ${fmtPt(runRecord.actualTime, 1)} s  (acima do máximo de ${fmtPt(maxT, 1)} s)`;
      this.el.resBenchmark.textContent = `Com ${runRecord.modeName} (${runRecord.speedMs} m/s), a raposa demorou ${fmtPt(runRecord.actualTime, 1)} s e ultrapassou o limite de ${fmtPt(maxT, 1)} s. ${penaltyNote} Dica: calcule Vm = ${runRecord.distanceMeters} ÷ ${fmtPt(runRecord.targetTime, 1)} e tente uma velocidade maior!`;
      this.el.btnTrackResRetry.classList.remove('hidden');
    } else {
      const penaltyNote =
        runRecord.rewardLost > 0
          ? `Recompensa deste percurso reduzida em −${runRecord.rewardLost} pts (agora vale +${runRecord.remainingReward} pts).`
          : `Recompensa mínima atingida (agora vale +${runRecord.remainingReward} pts).`;
      this.el.trackResBadge.className = 'pill-badge badge-coral';
      this.el.trackResBadge.textContent = '⚡ Chegou Antes do Tempo';
      this.el.trackResOutcomeTitle.textContent = 'Velocidade excessiva — chegou cedo demais!';
      this.el.trackResPointsDelta.textContent = `Agora vale +${runRecord.remainingReward} pts`;
      this.el.resCalcDetail.textContent = `t = ${runRecord.distanceMeters} m ÷ ${runRecord.speedMs} m/s = ${fmtPt(runRecord.actualTime, 1)} s  (abaixo do mínimo de ${fmtPt(minT, 1)} s)`;
      this.el.resBenchmark.textContent = `Com ${runRecord.modeName} (${runRecord.speedMs} m/s), a raposa concluiu em apenas ${fmtPt(runRecord.actualTime, 1)} s, antes da janela mínima de ${fmtPt(minT, 1)} s. ${penaltyNote} Dica: calcule Vm = ${runRecord.distanceMeters} ÷ ${fmtPt(runRecord.targetTime, 1)} e escolha um ritmo mais lento!`;
      this.el.btnTrackResRetry.classList.remove('hidden');
    }

    this.el.trackResultCard.classList.remove('hidden');
    this.openModal = 'trackResult';
    this.cb.onPauseChange(true);
  }

  // ==================== DESAFIO EDUCATIVO (3 NÍVEIS) ====================
  openChallenge(challenge, alreadyCompleted = false) {
    this.el.signCard.classList.add('hidden');
    this.el.trackResultCard.classList.add('hidden');
    this.currentChallenge = challenge;

    this.el.chLevelBadge.textContent = challenge.levelName;
    this.el.chLevelBadge.className = `level-chip level-${challenge.level}`;
    this.el.chTitle.textContent = challenge.title;
    this.el.chPointsBadge.textContent = alreadyCompleted ? '✓ Concluído' : `+${challenge.points} pts`;
    this.el.chStory.textContent = challenge.story;

    this.el.chDataChips.innerHTML = challenge.givenData
      .map((d) => `<div class="data-chip">${d.label}: <strong>${d.value}</strong></div>`)
      .join('');
    this.el.chQuestion.textContent = challenge.question;

    this._renderChallengeBody(challenge);

    this.el.chOverlay.classList.remove('hidden');
    this.openModal = 'challenge';
    this.cb.onPauseChange(true);
  }

  _renderChallengeBody(challenge) {
    this.challengeState = {
      answeredCorrectly: false,
      solutionViewed: false,
      hadWrongAttempt: false
    };

    this.el.chHintBox.classList.add('hidden');
    this.el.chSolutionBox.classList.add('hidden');
    this.el.btnChRetry.classList.add('hidden');
    this.el.btnChShowSolution.classList.add('hidden');
    this.el.btnChContinue.disabled = true;
    this.el.chLockNote.classList.remove('hidden');
    this.el.chLockNote.textContent = 'Responda e visualize a explicação para avançar';

    this.el.chOptions.innerHTML = '';
    challenge.options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.className = 'option-btn';
      btn.innerHTML = `<span class="option-letter">${opt.id}</span><span>${opt.text}</span>`;
      btn.addEventListener('click', () => this._handleOptionSelect(challenge, opt, btn));
      this.el.chOptions.appendChild(btn);
    });
  }

  _handleOptionSelect(challenge, opt, btnEl) {
    if (this.challengeState.answeredCorrectly) return;

    if (opt.id === challenge.correctId) {
      this.challengeState.answeredCorrectly = true;
      btnEl.classList.add('correct');
      // Bloqueia cliques extras nos botões de opção
      Array.from(this.el.chOptions.children).forEach((b) => (b.disabled = true));
      this.el.chHintBox.classList.add('hidden');
      this.el.btnChShowSolution.classList.add('hidden');
      this.el.btnChRetry.classList.add('hidden');

      this.cb.onChallengeCorrect(challenge);
      this._revealSolution(true);
    } else {
      this.challengeState.hadWrongAttempt = true;
      btnEl.classList.remove('wrong');
      void btnEl.offsetWidth; // reinicia animação shake
      btnEl.classList.add('wrong');
      btnEl.disabled = true;

      this.el.chHintText.textContent = challenge.hint;
      this.el.chHintBox.classList.remove('hidden');
      this.el.btnChRetry.classList.remove('hidden');
      this.el.btnChShowSolution.classList.remove('hidden');

      this.cb.onChallengeWrong(challenge);
    }
  }

  _revealSolution(wasCorrect) {
    const ch = this.currentChallenge;
    if (!ch) return;
    this.challengeState.solutionViewed = true;

    this.el.chSolutionHeading.textContent = wasCorrect
      ? '🎉 Muito bem! Resolução Comentada'
      : '📘 Resolução Comentada (você também pode tentar novamente!)';
    this.el.chSolutionFormula.textContent = ch.solution.formula;
    this.el.chSolutionSteps.innerHTML = ch.solution.steps.map((s) => `<li>${s}</li>`).join('');
    this.el.chSolutionConclusion.textContent = ch.solution.conclusion;
    this.el.chSolutionBox.classList.remove('hidden');

    // Libera o botão Continuar somente agora que a explicação foi exibida!
    this.el.btnChContinue.disabled = false;
    this.el.chLockNote.classList.add('hidden');
    this.el.btnChShowSolution.classList.add('hidden');
    this.el.btnChRetry.classList.toggle('hidden', wasCorrect);
  }

  // ==================== CADERNO DE FÍSICA ====================
  openNotebook(tabName = 'conceitos') {
    this.el.instructionsOverlay.classList.add('hidden');
    this._switchNotebookTab(tabName);
    this.el.nbOverlay.classList.remove('hidden');
    this.openModal = 'notebook';
    this.cb.onPauseChange(true);
  }

  closeNotebook() {
    this.el.nbOverlay.classList.add('hidden');
    if (this.openModal === 'notebook') {
      this.openModal = null;
      this.cb.onPauseChange(false);
    }
  }

  _switchNotebookTab(tabName) {
    this.el.nbTabs.forEach((t) => t.classList.toggle('active', t.dataset.tab === tabName));
    Object.entries(this.el.nbPanels).forEach(([k, panel]) => {
      panel.classList.toggle('active', k === tabName);
    });
  }

  // ==================== MODAL DE INSTRUÇÕES ====================
  openInstructions() {
    this.el.signCard.classList.add('hidden');
    this.el.trackResultCard.classList.add('hidden');
    this.el.nbOverlay.classList.add('hidden');
    this.el.submitOverlay.classList.add('hidden');
    this.el.instructionsOverlay.classList.remove('hidden');
    this.openModal = 'instructions';
    this.cb.onPauseChange(true);
  }

  // ==================== ENVIO DE RESULTADO (GOOGLE FORMS PRÉ-PREENCHIDO) ====================
  openSubmitModal() {
    if (!this.cb.getSubmissionData) return;
    const snapshot = this.cb.getSubmissionData();

    // Bloqueio rígido: impede envio se ainda não tiver finalizado todos os desafios
    if (snapshot.completedCount < snapshot.totalChallenges) {
      const remaining = snapshot.totalChallenges - snapshot.completedCount;
      this.showToast(`🔒 Finalize todos os ${snapshot.totalChallenges} desafios antes de enviar! (Faltam ${remaining})`);
      return;
    }

    this.el.signCard.classList.add('hidden');
    this.el.trackResultCard.classList.add('hidden');
    this.el.nbOverlay.classList.add('hidden');
    this.el.instructionsOverlay.classList.add('hidden');

    this.el.subEditName.value = snapshot.studentName;
    this.el.subEditClass.value = snapshot.studentClass;
    this._refreshSubmitModalValues();

    this.el.submitOverlay.classList.remove('hidden');
    this.openModal = 'submit';
    this.cb.onPauseChange(true);
  }

  _refreshSubmitModalValues() {
    if (!this.cb.getSubmissionData) return;
    const data = this.cb.getSubmissionData();
    const payload = buildSubmissionPayload(data);
    this.latestPayload = payload;

    this.el.subScore.textContent = `${payload.score} pts`;
    this.el.subChallenges.textContent = payload.challengesText;
    this.el.subExplore.textContent = `${data.readSignsCount}/${data.totalSigns} placas • ${data.trackRunsCount}/${TRACKS_DATA.length} percursos`;
    this.el.subDuration.textContent = payload.durationText;
    if (this.el.subDurationWindow) {
      this.el.subDurationWindow.textContent = payload.durationWindowText;
    }
    this.el.subVerifyCode.textContent = payload.verificationCode;

    this.el.subUnconfiguredNote.classList.toggle('hidden', payload.isConfigured);
    this.el.btnLaunchForms.disabled = !payload.isConfigured || this.hasSubmitted || this.isSubmitting;
    if (this.hasSubmitted) {
      this.el.subSuccessBox.classList.remove('hidden');
      this.el.btnLaunchForms.textContent = '✅ Dados Registrados';
    }
  }

  // ==================== TELA DE VITÓRIA ====================
  showVictory({ score, correctCount, readSignsCount, trackRunsCount, durationSeconds, startedClock, finishedClock }) {
    this.el.vicScore.textContent = `${score} pts`;
    this.el.vicDuration.textContent = formatDuration(durationSeconds || 0);
    if (this.el.vicDurationWindow) {
      this.el.vicDurationWindow.textContent =
        startedClock && finishedClock ? `${startedClock} → ${finishedClock}` : '';
    }
    this.el.vicCorrect.textContent = `${correctCount} / ${CHALLENGES_DATA.length}`;
    this.el.vicSigns.textContent = `${readSignsCount}/${SIGNS_DATA.length} placas • ${trackRunsCount}/${TRACKS_DATA.length} percursos`;
    this.el.victoryOverlay.classList.remove('hidden');
    this.openModal = 'victory';
    this.cb.onPauseChange(true);
  }

  // ==================== MINI-MAPA DA FLORESTA ====================
  updateMinimap(foxPos, foxYaw, state) {
    const ctx = this.minimapCtx;
    const w = this.el.minimapCanvas.width;
    const h = this.el.minimapCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const scale = (w * 0.44) / WORLD_RADIUS;

    const toMap = (x, z) => [cx + x * scale, cy + z * scale];

    ctx.clearRect(0, 0, w, h);

    // Fundo floresta circular
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.48, 0, Math.PI * 2);
    ctx.fillStyle = '#1e3a2f';
    ctx.fill();
    ctx.clip();

    // Rio e lago
    ctx.beginPath();
    for (let z = -WORLD_RADIUS; z <= WORLD_RADIUS; z += 3) {
      const rx = getRiverCenterX(z);
      const rw = getRiverHalfWidth(z);
      const [mx, my] = toMap(rx - rw, z);
      if (z === -WORLD_RADIUS) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    }
    for (let z = WORLD_RADIUS; z >= -WORLD_RADIUS; z -= 3) {
      const rx = getRiverCenterX(z);
      const rw = getRiverHalfWidth(z);
      const [mx, my] = toMap(rx + rw, z);
      ctx.lineTo(mx, my);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(56, 189, 248, 0.55)';
    ctx.fill();

    // Trilhas
    ctx.strokeStyle = 'rgba(226, 184, 120, 0.55)';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const poly of TRAIL_SEGMENTS) {
      ctx.beginPath();
      poly.forEach((pt, idx) => {
        const [mx, my] = toMap(pt.x, pt.z);
        if (idx === 0) ctx.moveTo(mx, my);
        else ctx.lineTo(mx, my);
      });
      ctx.stroke();
    }

    // Pontes
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 4;
    for (const b of BRIDGES) {
      const rx = getRiverCenterX(b.z);
      const [x1, y1] = toMap(rx - b.halfLengthX, b.z);
      const [x2, y2] = toMap(rx + b.halfLengthX, b.z);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    // Placas educativas
    for (const s of SIGNS_DATA) {
      const [mx, my] = toMap(s.position.x, s.position.z);
      ctx.beginPath();
      ctx.arc(mx, my, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = state.readSigns.has(s.id) ? '#10b981' : '#38bdf8';
      ctx.fill();
    }

    // Percursos práticos (Partida e Chegada)
    for (const t of TRACKS_DATA) {
      const [sx, sy] = toMap(t.start.x, t.start.z);
      const [ex, ey] = toMap(t.end.x, t.end.z);
      const isDone = state.completedTracks && state.completedTracks.has(t.id);
      const isActive = state.activeTrack && state.activeTrack.track.id === t.id;
      ctx.fillStyle = isDone ? '#fbbf24' : '#22c55e';
      ctx.fillRect(sx - 2.5, sy - 2.5, 5, 5);
      ctx.fillStyle = isActive ? '#fef08a' : isDone ? '#fbbf24' : '#f59e0b';
      ctx.beginPath();
      ctx.arc(ex, ey, isActive ? 5.2 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Desafios (Níveis 1, 2, 3)
    for (const c of CHALLENGES_DATA) {
      const [mx, my] = toMap(c.position.x, c.position.z);
      const done = state.completedChallenges.has(c.id);
      ctx.beginPath();
      ctx.arc(mx, my, done ? 3.8 : 4.6, 0, Math.PI * 2);
      ctx.fillStyle = done ? '#fbbf24' : c.color;
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    // Seta da Raposa
    const [fx, fy] = toMap(foxPos.x, foxPos.z);
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(-foxYaw + Math.PI);
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(4.8, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-4.8, 5);
    ctx.closePath();
    ctx.fillStyle = '#fb923c';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();

    ctx.restore();

    // Borda do mini-mapa
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.48, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}
