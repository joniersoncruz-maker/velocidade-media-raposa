/**
 * Conteúdo pedagógico completo:
 * - Placas informativas
 * - Desafios progressivos (Níveis 1, 2 e 3)
 * - Percursos cronometrados de movimento
 * - Referências para o Caderno de Física
 */

export const SIGNS_DATA = [
  {
    id: 'sign-conceito',
    title: 'O que é Velocidade Média?',
    badge: 'Conceito Fundamental',
    shortLabel: 'Vm = ΔS / Δt',
    position: { x: -6, z: -7 },
    rotationY: 0,
    formula: 'Vm = ΔS / Δt',
    summary:
      'A velocidade média indica o quão rápido um corpo se desloca ao longo de um trajeto, relacionando a distância percorrida com o intervalo de tempo gasto.',
    bullets: [
      '<strong>Vm</strong> = velocidade média do movimento;',
      '<strong>ΔS</strong> = deslocamento escalar (ou distância percorrida ao longo do trajeto);',
      '<strong>Δt</strong> = intervalo de tempo gasto no percurso.'
    ],
    example:
      'Se a raposa percorre 20 metros em 10 segundos, sua velocidade média é Vm = 20 / 10 = 2 m/s (ou seja, em média 2 metros a cada segundo!).'
  },
  {
    id: 'sign-distancia-tempo',
    title: 'Distância (ΔS) e Tempo (Δt)',
    badge: 'Medindo o Movimento',
    shortLabel: 'ΔS e Δt',
    position: { x: -16, z: -14 },
    rotationY: 0.45,
    formula: 'ΔS = S_final − S_inicial   |   Δt = t_final − t_inicial',
    summary:
      'Na Física, o símbolo grego Δ (delta) representa uma variação: a diferença entre o valor final e o valor inicial de uma grandeza.',
    bullets: [
      'Os marcos de <strong>Partida</strong> e <strong>Chegada</strong> na floresta definem a distância percorrida (ΔS);',
      'O <strong>cronômetro</strong> registra o intervalo de tempo (Δt) entre sair da partida e cruzar a chegada;',
      'Para a mesma distância, quanto <strong>menor</strong> o tempo gasto, <strong>maior</strong> é a velocidade média!'
    ],
    example:
      'Experimente percorrer a Trilha do Riacho caminhando e depois correndo (segurando Shift) para observar como o tempo diminui e a velocidade média aumenta!'
  },
  {
    id: 'sign-unidades',
    title: 'Unidades de Medida: m/s e km/h',
    badge: 'Sistema Internacional',
    shortLabel: 'm/s e km/h',
    position: { x: 14, z: -12 },
    rotationY: -0.5,
    formula: 'SI: m/s (metro por segundo)   |   Cotidiano: km/h',
    summary:
      'Podemos expressar a velocidade média em diferentes unidades conforme a situação analisada.',
    bullets: [
      '<strong>m/s (metros por segundo)</strong>: unidade oficial do Sistema Internacional (SI), muito usada em ciência e esportes;',
      '<strong>km/h (quilômetros por hora)</strong>: muito comum no cotidiano, como nos velocímetros de carros, ônibus e placas de trânsito;',
      'Antes de aplicar a fórmula Vm = ΔS / Δt, confira sempre se as unidades de distância e tempo combinam!'
    ],
    example:
      'Distância em metros (m) e tempo em segundos (s) resultam em m/s. Distância em quilômetros (km) e tempo em horas (h) resultam em km/h.'
  },
  {
    id: 'sign-conversao',
    title: 'Conversão entre m/s e km/h',
    badge: 'Fator 3,6',
    shortLabel: '1 m/s = 3,6 km/h',
    position: { x: 24, z: 10 },
    rotationY: -2.2,
    formula: '1 m/s = 3,6 km/h',
    summary:
      'Como 1 km tem 1.000 metros e 1 hora tem 3.600 segundos, surge a relação prática 3.600 / 1.000 = 3,6.',
    bullets: [
      'Para converter de <strong>m/s para km/h</strong>: <strong>multiplique por 3,6</strong> (× 3,6);',
      'Para converter de <strong>km/h para m/s</strong>: <strong>divida por 3,6</strong> (÷ 3,6);',
      'Dica: o número em km/h é sempre 3,6 vezes maior que o valor correspondente em m/s.'
    ],
    example:
      '10 m/s × 3,6 = 36 km/h  |  72 km/h ÷ 3,6 = 20 m/s.'
  },
  {
    id: 'sign-cotidiano',
    title: 'Velocidade Média no Cotidiano',
    badge: 'Física no Dia a Dia',
    shortLabel: 'Cotidiano',
    position: { x: -22, z: 12 },
    rotationY: 2.3,
    formula: 'Movimentos reais variam, mas Vm resume o trajeto!',
    summary:
      'Mesmo quando uma pessoa acelera, desacelera ou faz pausas em uma viagem, a velocidade média calcula qual velocidade constante faria o mesmo percurso no mesmo tempo.',
    bullets: [
      'Caminhada tranquila de uma pessoa: ~1,4 m/s (5 km/h);',
      'Bicicleta em ciclovia: ~5 m/s (18 km/h);',
      'Carro em via urbana: ~16,7 m/s (60 km/h);',
      'Raposa correndo na floresta: até ~13 m/s (47 km/h)!'
    ],
    example:
      'Em uma viagem de 120 km feita em 2 horas, a velocidade média é 60 km/h — mesmo que o carro tenha parado no semáforo!'
  }
];

export const MOVEMENT_MODES = [
  {
    id: 'caminhada',
    name: 'Caminhada',
    icon: '🚶',
    speedMs: 2,
    tag: 'Deslocamento lento',
    description: 'Velocidade constante de 2 m/s (7,2 km/h). Ideal para trajetos curtos com bastante tempo disponível.',
    visualStyle: 'walk'
  },
  {
    id: 'corrida',
    name: 'Corrida',
    icon: '🏃',
    speedMs: 5,
    tag: 'Deslocamento intermediário',
    description: 'Velocidade constante de 5 m/s (18 km/h). Ritmo equilibrado para distâncias médias.',
    visualStyle: 'run'
  },
  {
    id: 'marcha',
    name: 'Marcha atlética',
    icon: '⚡',
    speedMs: 8,
    tag: 'Deslocamento rápido',
    description: 'Velocidade constante de 8 m/s (28,8 km/h). Alta velocidade para vencer grandes distâncias no prazo.',
    visualStyle: 'sprint'
  }
];

export const TRACKS_DATA = [
  {
    id: 'track-riacho',
    name: 'Trilha Reta do Riacho',
    level: 1,
    description: 'Caminho reto e plano à beira do riacho cristalino. Calcule qual velocidade faz a raposa chegar exatamente no tempo disponível!',
    distanceMeters: 20,
    targetTimeSeconds: 10,
    toleranceSeconds: 1.5,
    rewardPoints: 100,
    penaltyPoints: 30,
    start: { x: -30, z: -20 },
    end: { x: -10, z: -20 },
    waypoints: [
      { x: -30, z: -20 },
      { x: -20, z: -20 },
      { x: -10, z: -20 }
    ],
    color: '#22c55e'
  },
  {
    id: 'track-ponte',
    name: 'Trilha Curva da Ponte Encantada',
    level: 2,
    description: 'Trajeto curvo atravessando a ponte de madeira sobre o rio mágico. Use Vm = ΔS / Δt para acertar o ritmo exato!',
    distanceMeters: 60,
    targetTimeSeconds: 12,
    toleranceSeconds: 1.5,
    rewardPoints: 100,
    penaltyPoints: 30,
    start: { x: -14, z: 6 },
    end: { x: 18, z: -2 },
    waypoints: [
      { x: -14, z: 6 },
      { x: 0, z: 6 },
      { x: 5.8, z: 6 },
      { x: 11.5, z: 6 },
      { x: 18, z: -2 }
    ],
    color: '#06b6d4'
  },
  {
    id: 'track-colina',
    name: 'Subida da Colina do Vento',
    level: 3,
    description: 'Subida suave até o mirante ensolarado da colina! Escolha a velocidade que completa os 80 metros dentro do tempo limite.',
    distanceMeters: 80,
    targetTimeSeconds: 10,
    toleranceSeconds: 1.5,
    rewardPoints: 100,
    penaltyPoints: 30,
    start: { x: 19, z: 16 },
    end: { x: 34, z: -18 },
    waypoints: [
      { x: 19, z: 16 },
      { x: 28, z: 7 },
      { x: 33, z: -5 },
      { x: 34, z: -18 }
    ],
    color: '#a855f7'
  }
];

export const CHALLENGES_DATA = [
  // ============ NÍVEL 1 – Compreendendo o movimento ============
  {
    id: 'ch-1-1',
    level: 1,
    levelName: 'Compreendendo o movimento',
    title: 'A Primeira Medição da Raposa',
    position: { x: -10, z: -26 },
    color: '#22c55e',
    points: 100,
    story:
      'Perto da Trilha Reta do Riacho, uma placa registra o passeio matinal da raposa.',
    question:
      'A raposa percorreu 20 metros em 10 segundos. Qual foi sua velocidade média?',
    givenData: [
      { label: 'Distância percorrida (ΔS)', value: '20 m' },
      { label: 'Intervalo de tempo (Δt)', value: '10 s' }
    ],
    options: [
      { id: 'a', text: '2 m/s' },
      { id: 'b', text: '10 m/s' },
      { id: 'c', text: '30 m/s' },
      { id: 'd', text: '200 m/s' }
    ],
    correctId: 'a',
    hint:
      'A velocidade média (Vm) é a razão entre a distância percorrida (ΔS) e o tempo gasto (Δt). Divida 20 metros por 10 segundos!',
    solution: {
      formula: 'Vm = ΔS / Δt',
      steps: [
        'Identificamos os dados: ΔS = 20 m e Δt = 10 s.',
        'Substituímos na fórmula: Vm = 20 / 10.',
        'Calculamos a divisão: Vm = 2 m/s.'
      ],
      conclusion:
        'A velocidade média da raposa foi de 2 m/s, o que significa que, em média, ela avançou 2 metros a cada segundo.'
    }
  },
  {
    id: 'ch-1-2',
    level: 1,
    levelName: 'Compreendendo o movimento',
    title: 'Identificando a Grandeza Física',
    position: { x: -24, z: -6 },
    color: '#22c55e',
    points: 100,
    story:
      'Uma placa encantada na clareira oeste exibe os registros: distância de 30 metros e tempo de 15 segundos.',
    question:
      'Ao dividir a distância percorrida (30 m) pelo intervalo de tempo gasto (15 s), qual grandeza física estamos determinando e qual é o resultado?',
    givenData: [
      { label: 'Distância percorrida (ΔS)', value: '30 m' },
      { label: 'Intervalo de tempo (Δt)', value: '15 s' }
    ],
    options: [
      { id: 'a', text: 'Deslocamento total, igual a 45 m' },
      { id: 'b', text: 'Velocidade média, igual a 2 m/s' },
      { id: 'c', text: 'Intervalo de tempo, igual a 15 s' },
      { id: 'd', text: 'Velocidade média, igual a 0,5 m/s' }
    ],
    correctId: 'b',
    hint:
      'Lembre-se da fórmula na placa principal: ΔS dividido por Δt define a Velocidade Média (Vm). Quanto dá 30 ÷ 15?',
    solution: {
      formula: 'Vm = ΔS / Δt',
      steps: [
        'A razão entre a distância percorrida (ΔS) e o intervalo de tempo (Δt) define a grandeza Velocidade Média (Vm).',
        'Substituímos os valores: Vm = 30 m / 15 s.',
        'Resultado: Vm = 2 m/s.'
      ],
      conclusion:
        'Portanto, a grandeza representada é a Velocidade Média, com valor igual a 2 m/s.'
    }
  },
  {
    id: 'ch-1-3',
    level: 1,
    levelName: 'Compreendendo o movimento',
    title: 'O Voo das Borboletas',
    position: { x: -18, z: 18 },
    color: '#22c55e',
    points: 100,
    story:
      'No jardim de flores brilhantes, duas borboletas voam entre dois canteiros separados por 12 metros.',
    question:
      'A borboleta azul percorreu os 12 metros em 4 segundos, enquanto a borboleta dourada percorreu os mesmos 12 metros em 6 segundos. Qual afirmação está correta?',
    givenData: [
      { label: 'Borboleta Azul', value: 'ΔS = 12 m em Δt = 4 s' },
      { label: 'Borboleta Dourada', value: 'ΔS = 12 m em Δt = 6 s' }
    ],
    options: [
      { id: 'a', text: 'A borboleta dourada teve maior velocidade média porque voou por mais tempo.' },
      { id: 'b', text: 'Ambas tiveram a mesma velocidade média porque percorreram 12 metros.' },
      { id: 'c', text: 'A borboleta azul teve maior velocidade média (3 m/s contra 2 m/s).' },
      { id: 'd', text: 'Não é possível saber sem converter para km/h.' }
    ],
    correctId: 'c',
    hint:
      'Para a mesma distância, quem gasta menos tempo é mais rápido! Calcule 12 ÷ 4 para a azul e 12 ÷ 6 para a dourada.',
    solution: {
      formula: 'Vm = ΔS / Δt',
      steps: [
        'Borboleta Azul: Vm = 12 m / 4 s = 3 m/s.',
        'Borboleta Dourada: Vm = 12 m / 6 s = 2 m/s.',
        'Comparando: 3 m/s > 2 m/s.'
      ],
      conclusion:
        'Quando a distância é igual, quem completa o trajeto em menos tempo possui maior velocidade média. A borboleta azul foi mais rápida (3 m/s).'
    }
  },

  // ============ NÍVEL 2 – Calculando a velocidade média ============
  {
    id: 'ch-2-1',
    level: 2,
    levelName: 'Calculando a velocidade média',
    title: 'Travessia da Ponte Encantada',
    position: { x: 16, z: -8 },
    color: '#06b6d4',
    points: 150,
    story:
      'Logo após cruzar a ponte de madeira sobre o rio mágico, a raposa encontra o marco de medição da trilha.',
    question:
      'A raposa percorreu uma trilha de 60 metros em 15 segundos. Determine sua velocidade média em m/s.',
    givenData: [
      { label: 'Distância percorrida (ΔS)', value: '60 m' },
      { label: 'Intervalo de tempo (Δt)', value: '15 s' }
    ],
    options: [
      { id: 'a', text: '3 m/s' },
      { id: 'b', text: '4 m/s' },
      { id: 'c', text: '5 m/s' },
      { id: 'd', text: '45 m/s' }
    ],
    correctId: 'b',
    hint:
      'Aplique Vm = ΔS / Δt substituindo ΔS = 60 m e Δt = 15 s. Quantas vezes 15 cabe em 60?',
    solution: {
      formula: 'Vm = ΔS / Δt',
      steps: [
        'Dados: ΔS = 60 m e Δt = 15 s.',
        'Substituindo na fórmula: Vm = 60 / 15.',
        'Efetuando a divisão: Vm = 4 m/s.'
      ],
      conclusion:
        'A velocidade média da raposa nessa trilha foi de 4 m/s (equivalente a 14,4 km/h).'
    }
  },
  {
    id: 'ch-2-2',
    level: 2,
    levelName: 'Calculando a velocidade média',
    title: 'Corrida nos Cogumelos Brilhantes',
    position: { x: -4, z: 15 },
    color: '#06b6d4',
    points: 150,
    story:
      'Em meio aos cogumelos luminosos da margem sul, há uma pista de treino de 90 metros.',
    question:
      'Correndo com energia, a raposa percorreu 90 metros em 18 segundos. Qual foi sua velocidade média em m/s?',
    givenData: [
      { label: 'Distância percorrida (ΔS)', value: '90 m' },
      { label: 'Intervalo de tempo (Δt)', value: '18 s' }
    ],
    options: [
      { id: 'a', text: '4 m/s' },
      { id: 'b', text: '5 m/s' },
      { id: 'c', text: '6 m/s' },
      { id: 'd', text: '7,2 m/s' }
    ],
    correctId: 'b',
    hint:
      'Divida a distância total (90 m) pelo tempo gasto (18 s). Dica: 18 × 5 = 90!',
    solution: {
      formula: 'Vm = ΔS / Δt',
      steps: [
        'Dados: ΔS = 90 m e Δt = 18 s.',
        'Substituindo na fórmula: Vm = 90 / 18.',
        'Resultado: Vm = 5 m/s.'
      ],
      conclusion:
        'A velocidade média da raposa nesse trecho foi de 5 m/s (o que corresponde a 18 km/h!).'
    }
  },
  {
    id: 'ch-2-3',
    level: 2,
    levelName: 'Calculando a velocidade média',
    title: 'Caminho até a Escola',
    position: { x: -6, z: 26 },
    color: '#06b6d4',
    points: 150,
    story:
      'Um totem na beira do lago traz um problema do cotidiano para conectar a floresta ao dia a dia.',
    question:
      'Um estudante caminha 450 metros de sua casa até a escola em 300 segundos (5 minutos). Qual é sua velocidade média em m/s?',
    givenData: [
      { label: 'Distância percorrida (ΔS)', value: '450 m' },
      { label: 'Intervalo de tempo (Δt)', value: '300 s' }
    ],
    options: [
      { id: 'a', text: '1,2 m/s' },
      { id: 'b', text: '1,5 m/s' },
      { id: 'c', text: '2,5 m/s' },
      { id: 'd', text: '90 m/s' }
    ],
    correctId: 'b',
    hint:
      'Use o tempo em segundos (300 s) para obter a resposta em m/s: simplifique 450 / 300 dividindo ambos por 150!',
    solution: {
      formula: 'Vm = ΔS / Δt',
      steps: [
        'Dados em unidades do SI: ΔS = 450 m e Δt = 300 s.',
        'Substituindo na fórmula: Vm = 450 / 300.',
        'Simplificando: 45 / 30 = 3 / 2 = 1,5 m/s.'
      ],
      conclusion:
        'A velocidade média de caminhada do estudante é de 1,5 m/s (5,4 km/h), um valor muito típico de uma caminhada cotidiana!'
    }
  },

  // ============ NÍVEL 3 – Desafios e conversões ============
  {
    id: 'ch-3-1',
    level: 3,
    levelName: 'Desafios e conversões',
    title: 'Desafio da Colina: Raposa vs. Coelho',
    position: { x: 32, z: -23 },
    color: '#a855f7',
    points: 200,
    story:
      'No topo da Colina do Vento, o Coelho desafia você a comparar o desempenho dele e o da raposa na pista de 100 metros!',
    question:
      'Um coelho percorreu 100 metros em 20 segundos, enquanto a raposa percorreu a mesma distância em 25 segundos. Qual personagem apresentou maior velocidade média?',
    givenData: [
      { label: 'Coelho', value: 'ΔS = 100 m  |  Δt = 20 s' },
      { label: 'Raposa', value: 'ΔS = 100 m  |  Δt = 25 s' }
    ],
    options: [
      { id: 'a', text: 'O coelho, com velocidade média de 5 m/s (contra 4 m/s da raposa).' },
      { id: 'b', text: 'A raposa, com velocidade média de 5 m/s (contra 4 m/s do coelho).' },
      { id: 'c', text: 'A raposa, pois levou mais tempo (25 s > 20 s).' },
      { id: 'd', text: 'Os dois tiveram a mesma velocidade média porque correram 100 m.' }
    ],
    correctId: 'a',
    hint:
      'Calcule separadamente: Vm(coelho) = 100 ÷ 20 e Vm(raposa) = 100 ÷ 25. Depois compare os resultados!',
    solution: {
      formula: 'Vm = ΔS / Δt',
      steps: [
        'Velocidade média do Coelho: Vm = 100 m / 20 s = 5 m/s (ou 18 km/h).',
        'Velocidade média da Raposa: Vm = 100 m / 25 s = 4 m/s (ou 14,4 km/h).',
        'Comparando: 5 m/s > 4 m/s.'
      ],
      conclusion:
        'O coelho apresentou maior velocidade média (5 m/s contra 4 m/s), pois completou os 100 metros em menos tempo.'
    }
  },
  {
    id: 'ch-3-2',
    level: 3,
    levelName: 'Desafios e conversões',
    title: 'Convertendo m/s para km/h',
    position: { x: 28, z: 14 },
    color: '#a855f7',
    points: 200,
    story:
      'Na placa dourada perto da curva leste, o vento sopra forte e a raposa dispara em alta velocidade!',
    question:
      'Em uma corrida curta pela clareira, a raposa atingiu velocidade média de 10 m/s. Sabendo que 1 m/s = 3,6 km/h, qual é essa velocidade em km/h?',
    givenData: [
      { label: 'Velocidade em m/s', value: '10 m/s' },
      { label: 'Relação de conversão', value: '1 m/s = 3,6 km/h' }
    ],
    options: [
      { id: 'a', text: '2,8 km/h' },
      { id: 'b', text: '13,6 km/h' },
      { id: 'c', text: '36 km/h' },
      { id: 'd', text: '360 km/h' }
    ],
    correctId: 'c',
    hint:
      'Para transformar de m/s para km/h, basta multiplicar o valor por 3,6. Quanto é 10 × 3,6?',
    solution: {
      formula: 'v(km/h) = v(m/s) × 3,6',
      steps: [
        'Sabemos que 1 m/s equivale a 3,6 km/h.',
        'Substituímos na relação: v = 10 × 3,6.',
        'Resultado: v = 36 km/h.'
      ],
      conclusion:
        'Uma velocidade de 10 m/s equivale exatamente a 36 km/h!'
    }
  },
  {
    id: 'ch-3-3',
    level: 3,
    levelName: 'Desafios e conversões',
    title: 'Da Ciclovia para o Sistema Internacional',
    position: { x: 10, z: -26 },
    color: '#a855f7',
    points: 200,
    story:
      'O último portal de Física da floresta testa a conversão inversa: de km/h para m/s!',
    question:
      'Um ciclista pedala em uma ciclovia mantendo velocidade média de 18 km/h. Qual é essa velocidade expressa em m/s?',
    givenData: [
      { label: 'Velocidade em km/h', value: '18 km/h' },
      { label: 'Relação de conversão', value: '1 m/s = 3,6 km/h' }
    ],
    options: [
      { id: 'a', text: '5 m/s' },
      { id: 'b', text: '6 m/s' },
      { id: 'c', text: '14,4 m/s' },
      { id: 'd', text: '64,8 m/s' }
    ],
    correctId: 'a',
    hint:
      'Para converter de km/h para m/s, dividimos por 3,6! Quanto dá 18 ÷ 3,6? (Dica: pense em 180 ÷ 36).',
    solution: {
      formula: 'v(m/s) = v(km/h) ÷ 3,6',
      steps: [
        'Para passar de km/h para m/s, dividimos o valor por 3,6.',
        'Substituímos: v = 18 ÷ 3,6.',
        'Multiplicando numerador e denominador por 10: 180 ÷ 36 = 5 m/s.'
      ],
      conclusion:
        'A velocidade média de 18 km/h do ciclista corresponde a 5 m/s no Sistema Internacional!'
    }
  }
];

export const EVERYDAY_EXAMPLES = [
  { icon: '🚶', label: 'Pessoa caminhando', ms: '1,4 m/s', kmh: '5 km/h' },
  { icon: '🚲', label: 'Ciclista na ciclovia', ms: '5 m/s', kmh: '18 km/h' },
  { icon: '🦊', label: 'Raposa correndo', ms: '10 m/s', kmh: '36 km/h' },
  { icon: '🚗', label: 'Carro na avenida', ms: '16,7 m/s', kmh: '60 km/h' },
  { icon: '🐆', label: 'Guepardo em disparo', ms: '30 m/s', kmh: '108 km/h' }
];
