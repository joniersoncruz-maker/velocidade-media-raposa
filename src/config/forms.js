/**
 * Envio direto para Google Sheets (sem abrir página do Google Forms para o aluno)
 * + Gerador de Código Verificador antifraude.
 *
 * SUPORTA DOIS MODOS AUTOMÁTICOS:
 * 1) Direto no Google Sheets via Apps Script (RECOMENDADO — confirmação real da gravação):
 *    Basta colar a URL do seu Web App do Google Apps Script em `sheetsWebAppUrl` abaixo.
 *    (O script pronto está em configurar-professor.html e no README.md.)
 *
 * 2) Envio silencioso via Google Forms -> Planilha vinculada (JÁ CONFIGURADO):
 *    Enquanto `sheetsWebAppUrl` estiver vazio, o jogo envia silenciosamente em segundo plano
 *    para o endpoint /formResponse do seu Google Forms, que grava uma nova linha na planilha
 *    vinculada sem abrir nenhuma aba para o aluno!
 */

export const GOOGLE_FORMS_CONFIG = {
  // MODO 1 (Desativado — usando Modo 2 abaixo): URL opcional do Apps Script
  sheetsWebAppUrl: '',

  // MODO 2 (Ativo): Envio silencioso para /formResponse -> grava direto na planilha do Google Forms
  formBaseUrl: 'https://docs.google.com/forms/d/e/1FAIpQLSdJP0OYafu_ZrigAIOUu4LDkOd5KqR6AP0A6-lFqNOBzP2ZFA/viewform',

  // Códigos entry.XXXXXXX mapeados para cada pergunta do formulário
  entries: {
    name: 'entry.763380893',
    turma: 'entry.593479009',
    score: 'entry.631547209',
    challenges: 'entry.1589950997',
    details: 'entry.2037734691',
    verificationCode: 'entry.275262815'
  }
};

// Chave usada para gerar o código verificador
const VERIFY_SALT = 'FISICA-VM-RAPOSA-2026';

export function isDirectSheetsConfigured() {
  return (
    Boolean(GOOGLE_FORMS_CONFIG.sheetsWebAppUrl) &&
    GOOGLE_FORMS_CONFIG.sheetsWebAppUrl.startsWith('https://script.google.com/')
  );
}

export function isGoogleFormsConfigured() {
  return (
    Boolean(GOOGLE_FORMS_CONFIG.formBaseUrl) &&
    !GOOGLE_FORMS_CONFIG.formBaseUrl.includes('SEU_FORM_ID_AQUI')
  );
}

export function isSubmissionConfigured() {
  return isDirectSheetsConfigured() || isGoogleFormsConfigured();
}

function normalizeText(str) {
  return String(str || '')
    .trim()
    .toUpperCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

/**
 * Gera um código verificador determinístico (formato VM-XXXX-XXXX) vinculado a:
 * Nome + Turma + Pontuação + Desafios Concluídos.
 */
export function generateVerificationCode({ name, turma, score, challengesText }) {
  const payload = [
    VERIFY_SALT,
    normalizeText(name),
    normalizeText(turma),
    String(Math.round(Number(score) || 0)),
    normalizeText(challengesText)
  ].join('|');

  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b1;
  for (let i = 0; i < payload.length; i++) {
    const c = payload.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= c + i * 31;
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }

  const part1 = ((h1 >>> 16) ^ (h1 & 0xffff)).toString(16).toUpperCase().padStart(4, '0');
  const part2 = ((h2 >>> 16) ^ (h2 & 0xffff)).toString(16).toUpperCase().padStart(4, '0');
  return `VM-${part1}-${part2}`;
}

export function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (hrs > 0) {
    return `${hrs}h ${String(mins).padStart(2, '0')}min ${String(rem).padStart(2, '0')}s`;
  }
  return `${mins}min ${String(rem).padStart(2, '0')}s`;
}

export function formatTimerClock(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function formatTimeOfDay(date) {
  if (!(date instanceof Date)) return '';
  return date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

/**
 * Monta o pacote completo de dados do aluno para envio direto.
 */
export function buildSubmissionPayload({
  studentName,
  studentClass,
  score,
  completedCount,
  totalChallenges,
  readSignsCount,
  totalSigns,
  trackRunsCount,
  totalTracks = 3,
  wrongAttempts,
  elapsedSeconds,
  startedClock,
  finishedClock
}) {
  const challengesText = `${completedCount}/${totalChallenges}`;
  const totalSecInt = Math.max(0, Math.round(elapsedSeconds || 0));
  const durationText = formatDuration(totalSecInt);
  const windowText =
    startedClock && finishedClock
      ? `${startedClock} → ${finishedClock}`
      : startedClock
        ? `Início: ${startedClock}`
        : '';
  const durationDetail = windowText
    ? `${durationText} (${totalSecInt}s | ${windowText})`
    : `${durationText} (${totalSecInt}s)`;
  const detailsText = `Duração: ${durationDetail} | Placas: ${readSignsCount}/${totalSigns} | Percursos: ${trackRunsCount}/${totalTracks} | Tentativas extras: ${wrongAttempts}`;

  const verificationCode = generateVerificationCode({
    name: studentName,
    turma: studentClass,
    score,
    challengesText
  });

  const plainSummary = [
    `🦊 Velocidade Média – A Física em Movimento`,
    `Aluno: ${studentName}`,
    `Turma: ${studentClass}`,
    `Pontuação: ${score} pontos`,
    `Desafios concluídos: ${challengesText}`,
    `Duração da atividade: ${durationDetail}`,
    `Detalhes: ${detailsText}`,
    `Código Verificador: ${verificationCode}`
  ].join('\n');

  return {
    studentName,
    studentClass,
    score,
    challengesText,
    detailsText,
    durationText,
    durationWindowText: windowText,
    totalSeconds: totalSecInt,
    verificationCode,
    plainSummary,
    isConfigured: isSubmissionConfigured()
  };
}

/**
 * Envia os dados silenciosamente em segundo plano direto para a planilha Google Sheets
 * (sem abrir o formulário nem redirecionar o aluno).
 */
export async function submitResultDirectly(payload) {
  // Modo 1: Google Apps Script direto na planilha Google Sheets
  if (isDirectSheetsConfigured()) {
    const res = await fetch(GOOGLE_FORMS_CONFIG.sheetsWebAppUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify({
        studentName: payload.studentName,
        studentClass: payload.studentClass,
        score: payload.score,
        challengesText: payload.challengesText,
        detailsText: payload.detailsText,
        verificationCode: payload.verificationCode
      })
    });

    if (!res.ok) {
      throw new Error(`Falha ao gravar na planilha (HTTP ${res.status}).`);
    }

    try {
      const json = await res.json();
      if (json && json.ok === false) {
        throw new Error(json.error || 'Erro retornado pelo Apps Script.');
      }
    } catch (err) {
      // Se não for JSON por redirecionamento opaco, ainda consideramos gravado se res.ok
      if (err instanceof Error && err.message.includes('Apps Script')) throw err;
    }

    return { mode: 'sheets-script', ok: true };
  }

  // Modo 2: Envio silencioso para /formResponse do Google Forms vinculado à planilha
  if (isGoogleFormsConfigured()) {
    const endpoint = GOOGLE_FORMS_CONFIG.formBaseUrl.replace(/\/viewform(\?.*)?$/, '/formResponse');
    const body = new URLSearchParams();
    const e = GOOGLE_FORMS_CONFIG.entries;
    if (e.name) body.append(e.name, payload.studentName);
    if (e.turma) body.append(e.turma, payload.studentClass);
    if (e.score) body.append(e.score, String(payload.score));
    if (e.challenges) body.append(e.challenges, payload.challengesText);
    if (e.details) body.append(e.details, payload.detailsText);
    if (e.verificationCode) body.append(e.verificationCode, payload.verificationCode);
    body.append('submit', 'Submit');

    await fetch(endpoint, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8'
      },
      body: body.toString()
    });

    return { mode: 'forms-background', ok: true };
  }

  throw new Error('Destino de envio não configurado em src/config/forms.js.');
}
