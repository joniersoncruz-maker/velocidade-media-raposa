/**
 * Configuração do Google Forms pré-preenchido + gerador de Código Verificador.
 *
 * COMO CONFIGURAR EM 2 MINUTOS:
 * 1. Crie um Google Forms com 6 perguntas de "Resposta curta":
 *    - Nome do Aluno
 *    - Turma
 *    - Pontuação
 *    - Desafios Concluídos
 *    - Detalhes da Exploração
 *    - Código Verificador
 * 2. Abra o arquivo configurar-professor.html no navegador, cole o "Link preenchido automaticamente"
 *    do seu Google Forms e copie o bloco abaixo já preenchido com seus IDs reais!
 */

export const GOOGLE_FORMS_CONFIG = {
  // URL do Google Forms do professor (terminando em /viewform)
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

// Chave secreta usada para gerar o código verificador (você pode personalizar antes de publicar!)
const VERIFY_SALT = 'FISICA-VM-RAPOSA-2026';

export function isGoogleFormsConfigured() {
  return (
    Boolean(GOOGLE_FORMS_CONFIG.formBaseUrl) &&
    !GOOGLE_FORMS_CONFIG.formBaseUrl.includes('SEU_FORM_ID_AQUI')
  );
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
 * Se o aluno alterar manualmente a pontuação ou o número de desafios no formulário,
 * o código deixará de bater na ferramenta de validação do professor!
 */
export function generateVerificationCode({ name, turma, score, challengesText }) {
  const payload = [
    VERIFY_SALT,
    normalizeText(name),
    normalizeText(turma),
    String(Math.round(Number(score) || 0)),
    normalizeText(challengesText)
  ].join('|');

  // Duplo hash FNV-1a 32-bit com sementes distintas -> 8 dígitos hexadecimais
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b1;
  for (let i = 0; i < payload.length; i++) {
    const c = payload.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 ^= c + (i * 31);
    h2 = Math.imul(h2, 0x85ebca6b) >>> 0;
  }

  const part1 = ((h1 >>> 16) ^ (h1 & 0xffff)).toString(16).toUpperCase().padStart(4, '0');
  const part2 = ((h2 >>> 16) ^ (h2 & 0xffff)).toString(16).toUpperCase().padStart(4, '0');
  return `VM-${part1}-${part2}`;
}

export function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}min ${String(rem).padStart(2, '0')}s`;
}

/**
 * Monta o pacote completo de resultado + link do Google Forms pré-preenchido.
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
  wrongAttempts,
  elapsedSeconds
}) {
  const challengesText = `${completedCount}/${totalChallenges}`;
  const durationText = formatDuration(elapsedSeconds);
  const detailsText = `Placas: ${readSignsCount}/${totalSigns} | Trilhas medidas: ${trackRunsCount} | Tentativas extras: ${wrongAttempts} | Tempo: ${durationText}`;

  const verificationCode = generateVerificationCode({
    name: studentName,
    turma: studentClass,
    score,
    challengesText
  });

  const params = new URLSearchParams();
  params.set('usp', 'pp_url');
  const e = GOOGLE_FORMS_CONFIG.entries;
  if (e.name) params.set(e.name, studentName);
  if (e.turma) params.set(e.turma, studentClass);
  if (e.score) params.set(e.score, String(score));
  if (e.challenges) params.set(e.challenges, challengesText);
  if (e.details) params.set(e.details, detailsText);
  if (e.verificationCode) params.set(e.verificationCode, verificationCode);

  const prefilledUrl = `${GOOGLE_FORMS_CONFIG.formBaseUrl}?${params.toString()}`;

  const plainSummary = [
    `🦊 Velocidade Média – A Física em Movimento`,
    `Aluno: ${studentName}`,
    `Turma: ${studentClass}`,
    `Pontuação: ${score} pontos`,
    `Desafios concluídos: ${challengesText}`,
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
    verificationCode,
    prefilledUrl,
    plainSummary,
    isConfigured: isGoogleFormsConfigured()
  };
}
