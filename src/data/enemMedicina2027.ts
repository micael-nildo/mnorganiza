import type {
  Flashcard,
  StudyPrepConfig,
  StudySessionLog,
  StudySyllabusItem,
} from '../types/platform';

export type EnemArea =
  | 'Biologia'
  | 'Química'
  | 'Física'
  | 'Matemática'
  | 'Humanas'
  | 'Linguagens'
  | 'Redação';

export interface EnemQuestion {
  id: string;
  yearRef: string;
  area: EnemArea;
  topic: string;
  difficulty: 'Fácil (TRI Base)' | 'Média (TRI Alvo)' | 'Difícil (Medicina)';
  statement: string;
  options: [string, string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export interface EnemLessonFlashcardSeed {
  id: string;
  front: string;
  back: string;
  cardType: 'basic' | 'cloze' | 'latex';
}

export interface EnemLessonModule {
  id: string;
  area: EnemArea;
  title: string;
  incidenceLabel: string;
  triPriority: 'Essencial TRI' | 'Alta Incidência' | 'Diferencial Medicina';
  youtubeTitle: string;
  youtubeChannel: string;
  youtubeUrl: string;
  durationLabel: string;
  summaryPoints: string[];
  keyFormulaOrRule: string;
  enemTrapAlert: string;
  flashcards: EnemLessonFlashcardSeed[];
  question: EnemQuestion;
}

export interface EnemMedicinaPhase {
  id: string;
  phase: string;
  period: string;
  focus: string;
  weeklyTarget: string;
  deliverables: string[];
}

export const ENEM_MEDICINA_TRI_TARGETS = [
  { area: 'Redação', target: '960+', weightNote: 'Maior retorno direto na média final', color: '#EC4899' },
  { area: 'Matemática', target: '860+', weightNote: 'Teto TRI mais alto do exame (~960)', color: '#6366F1' },
  { area: 'Ciências da Natureza', target: '770+', weightNote: 'Peso 2 a 4 em Medicina no SISU', color: '#10B981' },
  { area: 'Ciências Humanas', target: '730+', weightNote: 'Consistência em questões fáceis/médias', color: '#F59E0B' },
  { area: 'Linguagens', target: '690+', weightNote: 'Interpretação e leitura rápida', color: '#06B6D4' },
];

export const ENEM_MEDICINA_PHASES: EnemMedicinaPhase[] = [
  {
    id: 'med-p1',
    phase: 'Fase 1 · Base Sólida & Diagnóstico TRI',
    period: 'Jan – Mar 2027',
    focus: 'Dominar 100% dos conteúdos de alta incidência (fáceis/médios) para blindar a TRI',
    weeklyTarget: '24h–30h/sem · 120 questões · 1 redação',
    deliverables: [
      'Matemática Básica completa (razão, proporção, porcentagem, escalas e estatística)',
      'Ecologia, Citologia, Química Geral e Eletrodinâmica básica',
      'Estrutura dissertativa Nota 1000 (4 parágrafos + 5 elementos da Competência 5)',
    ],
  },
  {
    id: 'med-p2',
    phase: 'Fase 2 · Aprofundamento Medicina (Natureza & Exatas)',
    period: 'Abr – Jul 2027',
    focus: 'Elevar acertos para 36+/45 em Natureza e 38+/45 em Matemática',
    weeklyTarget: '30h–36h/sem · 180 questões · 1–2 redações',
    deliverables: [
      'Genética Molecular, Biotecnologia, Fisiologia Humana e Imunologia',
      'Estequiometria avançada, Eletroquímica, Orgânica e Ondulatória/Termologia',
      '1 simulado completo estilo ENEM a cada 15 dias com mapeamento no Caderno de Erros',
    ],
  },
  {
    id: 'med-p3',
    phase: 'Fase 3 · Provas Antigas (2015–2026) & Gestão de Tempo',
    period: 'Ago – Out 2027',
    focus: 'Treinar resistência de 5h30 (Dia 1) e 5h00 (Dia 2) com estratégia de pulo inteligente',
    weeklyTarget: '35h+/sem · 250 questões · 2 redações',
    deliverables: [
      'Resolver provas oficiais PPL e regular do INEP cronometradas',
      'Revisão diária FSRS com meta de retenção >= 90% nos flashcards de erros',
      'Alcançar média estável acima de 800 pontos nos simulados completos',
    ],
  },
  {
    id: 'med-p4',
    phase: 'Fase 4 · Reta Final & Blindagem Emocional',
    period: 'Nov 2027',
    focus: 'Revisão ativa de alta incidência, repertórios coringa e descanso estratégico',
    weeklyTarget: 'Revisão FSRS + 1 simulado leve + sono regulado',
    deliverables: [
      'Revisar caderno de erros consolidados e fórmulas essenciais de Física/Química/Mat',
      'Revisar 6 eixos temáticos de redação (Saúde, Tecnologia, Ambiente, Educação, Cultura, Cidadania)',
      'Simular logística real dos dois domingos de prova',
    ],
  },
];

export const ENEM_2027_ESSAY_THEMES = [
  {
    axis: 'Saúde Pública & Tecnologia',
    title: 'Desafios éticos e estruturais da inteligência artificial no acesso à saúde no Brasil',
    repertoires: ['Constituição Federal de 1988 (Art. 196 — Saúde como direito de todos)', 'Byung-Chul Han (Sociedade do Desempenho)', 'OMS — Estratégia Global de Saúde Digital'],
  },
  {
    axis: 'Desinformação Científica',
    title: 'Os impactos da desinformação científica na queda da cobertura vacinal brasileira',
    repertoires: ['Revolta da Vacina (1904) — contraste histórico', 'Zygmunt Bauman (Modernidade Líquida)', 'PNI — Programa Nacional de Imunizações'],
  },
  {
    axis: 'Meio Ambiente & Saúde',
    title: 'Eventos climáticos extremos e seus reflexos na saúde coletiva e desigualdade urbana',
    repertoires: ['Ailton Krenak ("Ideias para adiar o fim do mundo")', 'Milton Santos (Cidadania Mutilada)', 'Acordo de Paris e COP-30 no Brasil'],
  },
  {
    axis: 'Saúde Mental & Juventude',
    title: 'A hiperconectividade digital e os desafios para a saúde mental de crianças e adolescentes',
    repertoires: ['Émile Durkheim (Anomia Social)', 'ECA — Estatuto da Criança e do Adolescente', 'Jonathan Haidt ("A Geração Ansiosa")'],
  },
];

export const ENEM_2027_LESSONS: EnemLessonModule[] = [
  {
    id: 'enem-bio-ecologia',
    area: 'Biologia',
    title: 'Ecologia, Eutrofização e Magnificação Trófica',
    incidenceLabel: '32% das questões de Biologia',
    triPriority: 'Essencial TRI',
    youtubeTitle: 'Ecologia Completa para o ENEM — Desequilíbrios Ambientais e Relações Ecológicas',
    youtubeChannel: 'Paulo Jubilut (Aprova Total)',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Paulo+Jubilut+Ecologia+ENEM+eutrofizacao+relacoes+ecologicas',
    durationLabel: '42 min',
    summaryPoints: [
      'Eutrofização: excesso de nutrientes (N e P de esgoto/fertilizantes) → proliferação de algas (floração) → bloqueio da luz → morte de algas → explosão de bactérias aeróbicas decompositoras → queda drástica do O₂ dissolvido (hipóxia) → morte de peixes.',
      'Magnificação Trófica (Biomagnificação): poluentes não biodegradáveis e lipossolúveis (mercúrio, DDT, microplásticos) acumulam-se em maior concentração nos níveis tróficos superiores (predadores de topo).',
      'Relações harmônicas: mutualismo (obrigatório, ex.: líquens e micorrizas), protocooperação (facultativo), comensalismo. Desarmônicas: parasitismo, predatismo, amensalismo e competição.',
    ],
    keyFormulaOrRule: 'Fluxo de energia é UNIDIRECIONAL (diminui ~90% a cada nível); ciclo da matéria é CÍCLICO; biomagnificação AUMENTA nos predadores de topo.',
    enemTrapAlert: 'Pegadinha clássica: na eutrofização, quem consome o oxigênio da água NÃO são as algas vivas, mas sim as BACTÉRIAS AERÓBICAS que decompõem a matéria orgânica morta.',
    flashcards: [
      {
        id: 'fc-enem-med-1',
        front: '[ENEM Medicina · Biologia] Na eutrofização de corpos d’água, qual organismo é o responsável direto pela queda drástica de O₂ dissolvido?',
        back: 'As bactérias aeróbicas decompositoras, que se multiplicam rapidamente ao decompor as algas e organismos mortos, consumindo o oxigênio da água.',
        cardType: 'basic',
      },
      {
        id: 'fc-enem-med-2',
        front: '[ENEM Medicina · Biologia] Complete: Na {{c1::magnificação trófica}}, poluentes {{c2::lipossolúveis e não biodegradáveis}} (como mercúrio e DDT) atingem maior concentração nos {{c3::consumidores de topo}}.',
        back: 'Na magnificação trófica, poluentes lipossolúveis e não biodegradáveis atingem maior concentração nos consumidores de topo.',
        cardType: 'cloze',
      },
    ],
    question: {
      id: 'q-enem-bio-1',
      yearRef: 'Estilo ENEM (Ciências da Natureza)',
      area: 'Biologia',
      topic: 'Ecologia · Eutrofização',
      difficulty: 'Fácil (TRI Base)',
      statement:
        'Em uma lagoa próxima a uma área agrícola, o escoamento excessivo de fertilizantes ricos em fosfatos e nitratos provocou o esverdeamento intenso da superfície da água e, semanas depois, a mortandade em massa de peixes. O fator que explica diretamente a morte dos peixes nesse processo é:',
      options: [
        'A liberação direta de gás carbônico pelos fertilizantes agrícolas no fundo da lagoa.',
        'A redução da taxa de oxigênio dissolvido devido à proliferação de bactérias decompositoras aeróbicas.',
        'O aumento da salinidade da água provocado pela fotossíntese excessiva das algas superficiais.',
        'A diminuição da temperatura da água causada pelo bloqueio da radiação infravermelha.',
        'A competição direta por alimento entre as cianobactérias e os peixes carnívoros.',
      ],
      correctIndex: 1,
      explanation:
        'O excesso de N e P gera floração de algas (eutrofização). Ao morrerem, essas algas alimentam bactérias decompositoras aeróbicas que consomem o O₂ dissolvido, causando anóxia e morte dos peixes (Alternativa B).',
    },
  },
  {
    id: 'enem-bio-genetica',
    area: 'Biologia',
    title: 'Genética Molecular, Síntese Proteica & Biotecnologia (CRISPR/Vacinas)',
    incidenceLabel: '18% das questões de Biologia',
    triPriority: 'Diferencial Medicina',
    youtubeTitle: 'Síntese Proteica, DNA Recombinante, PCR e Vacinas de mRNA — Aula Completa ENEM',
    youtubeChannel: 'Paulo Jubilut (Aprova Total)',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Paulo+Jubilut+Biotecnologia+Sintese+Proteica+Vacina+mRNA+ENEM',
    durationLabel: '38 min',
    summaryPoints: [
      'Dogma Central: DNA → (Transcrição no núcleo, RNA polimerase) → RNAm → (Splicing remove íntrons e une éxons) → Tradução no ribossomo com RNAt transportando aminoácidos.',
      'Código genético é DEGENERADO (mais de um códon para o mesmo aminoácido) e UNIVERSAL (mesmo códon codifica o mesmo aminoácido na quase totalidade dos seres vivos — base da transgenia!).',
      'Vacinas de mRNA: fornecem instruções temporárias para a célula produzir o antígeno viral e estimular imunização ativa (memória imunológica), SEM alterar o DNA nuclear.',
    ],
    keyFormulaOrRule: 'DNA (A-T, C-G) → Transcrição → RNAm (A-U, C-G) → Tradução (trincas/códons) → Proteína.',
    enemTrapAlert: 'Vacina = Imunização ATIVA (contém antígeno, gera células de memória, preventiva). Soro = Imunização PASSIVA (contém anticorpos prontos, ação imediata, sem memória).',
    flashcards: [
      {
        id: 'fc-enem-med-3',
        front: '[ENEM Medicina · Biologia] Qual a diferença essencial entre Vacina e Soro terapêutico quanto ao tipo de imunização e memória imunológica?',
        back: 'Vacina: imunização ATIVA artificial (introduz antígenos, estimula produção de anticorpos e gera células de memória — uso preventivo). Soro: imunização PASSIVA artificial (contém anticorpos prontos, efeito imediato, sem memória — uso emergencial).',
        cardType: 'basic',
      },
      {
        id: 'fc-enem-med-4',
        front: '[ENEM Medicina · Biologia] Por que uma bactéria consegue produzir insulina humana após receber o gene humano via DNA recombinante?',
        back: 'Porque o código genético é UNIVERSAL: os mesmos códons do RNAm especificam os mesmos aminoácidos em bactérias e em seres humanos.',
        cardType: 'basic',
      },
    ],
    question: {
      id: 'q-enem-bio-2',
      yearRef: 'Estilo ENEM (Ciências da Natureza)',
      area: 'Biologia',
      topic: 'Biotecnologia & Imunologia',
      difficulty: 'Média (TRI Alvo)',
      statement:
        'As vacinas de RNA mensageiro (mRNA) representaram um marco biotecnológico por dispensarem o cultivo do patógeno inteiro. Ao serem administradas, essas moléculas entram no citoplasma celular e desencadeiam proteção de longo prazo porque:',
      options: [
        'Integram-se permanentemente ao DNA mitocondrial do hospedeiro, impedindo novas infecções.',
        'Fornecem anticorpos monoclonais prontos para neutralizar imediatamente o vírus circulante.',
        'Orientam os ribossomos a sintetizar uma proteína antigênica que induz resposta imune e células de memória.',
        'Atuam como antibióticos específicos que degradam a parede celular viral antes da entrada na célula.',
        'Bloqueiam a transcrição reversa nas hemácias, impedindo a replicação do material genético viral.',
      ],
      correctIndex: 2,
      explanation:
        'O mRNA vacinal é traduzido pelos ribossomos no citoplasma em uma proteína do patógeno (antígeno), ativando linfócitos B e T e gerando memória imunológica (imunização ativa) sem entrar no núcleo (Alternativa C).',
    },
  },
  {
    id: 'enem-bio-fisiologia',
    area: 'Biologia',
    title: 'Fisiologia Humana: Sistema Endócrino, Nervoso e Osmorregulação',
    incidenceLabel: '16% das questões de Biologia',
    triPriority: 'Diferencial Medicina',
    youtubeTitle: 'Fisiologia Humana para Medicina — Hormônios (Insulina, Glucagon, ADH) e Sistema Nervoso',
    youtubeChannel: 'Paulo Jubilut (Aprova Total)',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Paulo+Jubilut+Sistema+Endocrino+Insulina+Glucagon+ADH+ENEM',
    durationLabel: '45 min',
    summaryPoints: [
      'Controle Glicêmico (Pâncreas): Insulina (células beta) reduz glicemia promovendo captação celular e glicogênese; Glucagon (células alfa) eleva glicemia estimulando glicogenólise hepática.',
      'ADH (Vasopressina, liberado pela neuro-hipófise): aumenta a permeabilidade dos túbulos renais à água → maior reabsorção → urina mais concentrada e menor volume. O álcool INIBE o ADH (gera diurese intensa e desidratação).',
      'Circulação dupla e completa nos mamíferos: lado direito do coração bombeia sangue venoso (para pulmões via artéria pulmonar); lado esquerdo bombeia sangue arterial (para o corpo via aorta).',
    ],
    keyFormulaOrRule: 'Álcool → Inibe ADH → Menos reabsorção de água no néfron → Urina diluída e abundante.',
    enemTrapAlert: 'Artéria NÃO é definida por levar sangue arterial, mas por SAIR do coração! A artéria pulmonar leva sangue VENOSO do ventrículo direito aos pulmões.',
    flashcards: [
      {
        id: 'fc-enem-med-5',
        front: '[ENEM Medicina · Fisiologia] Como o consumo de álcool provoca aumento do volume de urina diluída?',
        back: 'O álcool inibe a secreção do hormônio antidiurético (ADH/vasopressina) pela neuro-hipófise, reduzindo a reabsorção de água nos túbulos coletores dos néfrons.',
        cardType: 'basic',
      },
    ],
    question: {
      id: 'q-enem-bio-3',
      yearRef: 'Estilo ENEM (Ciências da Natureza)',
      area: 'Biologia',
      topic: 'Fisiologia Humana · Sistema Endócrino',
      difficulty: 'Média (TRI Alvo)',
      statement:
        'Após um período prolongado de jejum de 14 horas, um paciente saudável mantém sua glicemia dentro de níveis compatíveis com o funcionamento cerebral. O hormônio diretamente responsável por estimular a quebra do glicogênio hepático nessa condição é:',
      options: [
        'Insulina, secretada pelas células beta das ilhotas pancreáticas.',
        'Glucagon, secretado pelas células alfa do pâncreas.',
        'Calcitonina, produzida pela glândula tireoide.',
        'Aldosterona, secretada pelo córtex da suprarrenal.',
        'Melatonina, produzida pela glândula pineal.',
      ],
      correctIndex: 1,
      explanation:
        'Em jejum (tendência à hipoglicemia), o pâncreas libera glucagon, que atua no fígado promovendo a glicogenólise (quebra do glicogênio em glicose) para restaurar a glicemia (Alternativa B).',
    },
  },
  {
    id: 'enem-qui-estequiometria',
    area: 'Química',
    title: 'Estequiometria, Pureza, Rendimento & Termoquímica',
    incidenceLabel: '24% das questões de Química',
    triPriority: 'Essencial TRI',
    youtubeTitle: 'Estequiometria Completa do Zero ao ENEM (Pureza, Rendimento e Reagente Limitante)',
    youtubeChannel: 'Professor Gabriel Cabral',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Professor+Gabriel+Cabral+Estequiometria+ENEM+pureza+rendimento',
    durationLabel: '36 min',
    summaryPoints: [
      'Passo a passo à prova de erros: (1) Escreva e balanceie a equação; (2) Identifique quem participa da conta (dado vs. pedido); (3) Converta para mol usando massa molar (g/mol) ou volume molar (22,4 L na CNTP); (4) Aplique pureza nos reagentes e rendimento nos produtos.',
      'Termoquímica: ΔH = H(produtos) - H(reagentes). ΔH < 0 é EXOTÉRMICA (libera calor); ΔH > 0 é ENDOTÉRMICA (absorve calor). Lei de Hess permite somar etapas.',
      'Catalisador acelera a reação diminuindo a Energia de Ativação (Ea), mas NUNCA altera o ΔH nem o rendimento final!',
    ],
    keyFormulaOrRule: '$$n = \\frac{m}{M} \\quad | \\quad \\Delta H = H_{\\text{prod}} - H_{\\text{reag}}$$',
    enemTrapAlert: 'Pureza se aplica sempre no REAGENTE (antes de reagir); rendimento se aplica no PRODUTO obtido ao final.',
    flashcards: [
      {
        id: 'fc-enem-med-6',
        front: '[ENEM Medicina · Química] Um catalisador altera o ΔH (variação de entalpia) ou o rendimento de uma reação química?',
        back: 'NÃO. O catalisador apenas cria um caminho alternativo com menor Energia de Ativação (Ea), aumentando a velocidade da reação sem alterar o ΔH nem o rendimento final.',
        cardType: 'basic',
      },
    ],
    question: {
      id: 'q-enem-qui-1',
      yearRef: 'Estilo ENEM (Ciências da Natureza)',
      area: 'Química',
      topic: 'Estequiometria & Rendimento',
      difficulty: 'Média (TRI Alvo)',
      statement:
        'Na síntese industrial de etanol a partir da fermentação da glicose (C₆H₁₂O₆ → 2 C₂H₅OH + 2 CO₂), considere massas molares: glicose = 180 g/mol e etanol = 46 g/mol. Partindo de 360 g de glicose pura com rendimento de 80%, a massa de etanol obtida será de:',
      options: ['73,6 g', '92,0 g', '147,2 g', '184,0 g', '230,0 g'],
      correctIndex: 2,
      explanation:
        '360 g de glicose equivalem a 2 mols. Pela estequiometria (1:2), formam-se teoricamente 4 mols de etanol = 4 × 46 g = 184 g. Aplicando o rendimento de 80%: 184 × 0,80 = 147,2 g (Alternativa C).',
    },
  },
  {
    id: 'enem-qui-organica-eletro',
    area: 'Química',
    title: 'Química Orgânica (Funções & Polaridade) + Eletroquímica (Pilhas)',
    incidenceLabel: '28% das questões de Química',
    triPriority: 'Alta Incidência',
    youtubeTitle: 'Funções Orgânicas, Forças Intermoleculares e Pilhas no ENEM — Revisão Direta',
    youtubeChannel: 'Professor Gabriel Cabral',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Professor+Gabriel+Cabral+Funcoes+Organicas+Pilhas+Eletroquimica+ENEM',
    durationLabel: '40 min',
    summaryPoints: [
      'Funções campeãs no ENEM: Álcool (-OH em carbono saturado), Fenol (-OH no anel aromático), Ácido Carboxílico (-COOH), Éster (-COO-C), Amina (-NH₂) e Amida (-CONH₂).',
      'Interações intermoleculares e solubilidade: "Semelhante dissolve semelhante". Moléculas com -OH ou -NH formam ligações de hidrogênio (alto PE e alta solubilidade em água). Sabões/detergentes são ANFIFÍLICOS (cabeça polar + cauda apolar).',
      'Pilhas (macete CRAO): Cátodo Reduz (polo +, ganha elétrons, massa aumenta); Ânodo Oxida (polo −, perde elétrons, corrói). Metal de sacrifício tem MENOR potencial de redução (oxida no lugar do aço).',
    ],
    keyFormulaOrRule: '$$\\Delta E^\\circ = E^\\circ_{\\text{red (cátodo)}} - E^\\circ_{\\text{red (ânodo)}} > 0$$',
    enemTrapAlert: 'Na pilha o cátodo é o polo POSITIVO (+); na eletrólise o cátodo é o polo NEGATIVO (−). Em AMBAS, cátodo sempre sofre REDUÇÃO!',
    flashcards: [
      {
        id: 'fc-enem-med-7',
        front: '[ENEM Medicina · Química] Para proteger um casco de ferro contra corrosão usando um metal de sacrifício, o metal escolhido deve ter potencial de redução MAIOR ou MENOR que o do ferro?',
        back: 'MENOR potencial de redução (ou seja, maior tendência a oxidar). Assim, o metal de sacrifício (como Mg ou Zn) atua como ânodo e oxida no lugar do ferro.',
        cardType: 'basic',
      },
    ],
    question: {
      id: 'q-enem-qui-2',
      yearRef: 'Estilo ENEM (Ciências da Natureza)',
      area: 'Química',
      topic: 'Eletroquímica · Metal de Sacrifício',
      difficulty: 'Fácil (TRI Base)',
      statement:
        'Para evitar a corrosão de tubulações subterrâneas de ferro (E°red = -0,44 V), engenheiros conectam blocos metálicos de proteção catódica. Considerando os potenciais padrão de redução: Mg²⁺/Mg (-2,37 V), Cu²⁺/Cu (+0,34 V), Ag⁺/Ag (+0,80 V), Pb²⁺/Pb (-0,13 V) e Ni²⁺/Ni (-0,25 V), o único metal capaz de atuar como metal de sacrifício para o ferro é:',
      options: ['Cobre (Cu)', 'Prata (Ag)', 'Magnésio (Mg)', 'Chumbo (Pb)', 'Níquel (Ni)'],
      correctIndex: 2,
      explanation:
        'O metal de sacrifício precisa ter potencial de redução menor que o do ferro (-0,44 V) para oxidar preferencialmente. Entre as opções, apenas o Magnésio (-2,37 V) satisfaz essa condição (Alternativa C).',
    },
  },
  {
    id: 'enem-fis-eletrodinamica',
    area: 'Física',
    title: 'Eletrodinâmica: Circuitos, Leis de Ohm e Consumo de Energia',
    incidenceLabel: '26% das questões de Física',
    triPriority: 'Essencial TRI',
    youtubeTitle: 'Eletrodinâmica Completa para o ENEM — Circuitos, Potência e Conta de Luz',
    youtubeChannel: 'Professor Boaro',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Professor+Boaro+Eletrodinamica+Circuitos+Potencia+ENEM',
    durationLabel: '48 min',
    summaryPoints: [
      '1ª Lei de Ohm: U = R · i. Em série: corrente i é igual em todos os resistores e Req = R₁ + R₂ + ... Em paralelo: tensão U é igual em todos os ramos (como nas tomadas residenciais!) e 1/Req = 1/R₁ + 1/R₂.',
      'Potência Elétrica: P = U · i = R · i² = U² / R. Chuveiro na posição "Inverno" (mais quente) exige MAIOR potência → MENOR resistência elétrica (menor comprimento do fio resistivo!).',
      'Energia Elétrica (conta de luz): E(kWh) = P(kW) × Δt(h).',
    ],
    keyFormulaOrRule: '$$U = R \\cdot i \\quad | \\quad P = U \\cdot i = \\frac{U^2}{R} \\quad | \\quad E = P \\cdot \\Delta t$$',
    enemTrapAlert: 'Para aumentar a potência de um chuveiro ligado na mesma tensão (220 V), devemos DIMINUIR a resistência elétrica (P = U²/R).',
    flashcards: [
      {
        id: 'fc-enem-med-8',
        front: '[ENEM Medicina · Física] Por que um chuveiro elétrico aquece MAIS a água na chave "Inverno" quando a tensão da rede é fixa (220 V)?',
        back: 'Porque na posição Inverno o resistor tem menor comprimento efetivo, diminuindo a resistência R. Como P = U² / R e U é constante, menor R resulta em MAIOR potência dissipada.',
        cardType: 'latex',
      },
    ],
    question: {
      id: 'q-enem-fis-1',
      yearRef: 'Estilo ENEM (Ciências da Natureza)',
      area: 'Física',
      topic: 'Eletrodinâmica · Potência e Consumo',
      difficulty: 'Fácil (TRI Base)',
      statement:
        'Uma família substituiu 5 lâmpadas incandescentes de 60 W por 5 lâmpadas de LED de 10 W que permanecem acesas em média 4 horas por dia durante 30 dias. A economia mensal de energia elétrica obtida com essa substituição foi de:',
      options: ['15 kWh', '30 kWh', '45 kWh', '60 kWh', '90 kWh'],
      correctIndex: 1,
      explanation:
        'A redução de potência por lâmpada é 60 - 10 = 50 W. Para 5 lâmpadas: ΔP = 250 W = 0,25 kW. Tempo no mês: 4 h/dia × 30 dias = 120 h. Economia: E = 0,25 kW × 120 h = 30 kWh (Alternativa B).',
    },
  },
  {
    id: 'enem-fis-mecanica-ondas',
    area: 'Física',
    title: 'Mecânica (Energia), Calorimetria & Ondulatória',
    incidenceLabel: '35% das questões de Física',
    triPriority: 'Alta Incidência',
    youtubeTitle: 'Revisão ENEM Física — Ondulatória, Calorimetria e Conservação de Energia',
    youtubeChannel: 'Professor Boaro',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Professor+Boaro+Ondulatoria+Calorimetria+Energia+ENEM',
    durationLabel: '50 min',
    summaryPoints: [
      'Ondulatória: v = λ · f. A frequência f depende APENAS da fonte! Na refração (mudança de meio), a frequência NÃO muda — mudam a velocidade v e o comprimento de onda λ.',
      'Fenômenos ondulatórios no ENEM: Difração (contornar obstáculos/fendas — explica o som dobrando esquinas), Ressonância (ponte/micro-ondas), Polarização (exclusiva de ondas transversais como a luz; o som NÃO polariza!).',
      'Calorimetria: Calor sensível (muda temperatura): Q = m · c · ΔT. Calor latente (muda estado físico, T constante): Q = m · L.',
    ],
    keyFormulaOrRule: '$$v = \\lambda \\cdot f \\quad | \\quad Q_{\\text{sens}} = m c \\Delta T \\quad | \\quad Q_{\\text{lat}} = m L$$',
    enemTrapAlert: 'O som é onda MECÂNICA e LONGITUDINAL (não se propaga no vácuo e não sofre polarização). A luz é ELETROMAGNÉTICA e TRANSVERSAL.',
    flashcards: [
      {
        id: 'fc-enem-med-9',
        front: '[ENEM Medicina · Física] Quando uma onda luminosa passa do ar para a água (refração), quais grandezas mudam e qual permanece constante?',
        back: 'A FREQUÊNCIA (f) permanece constante (depende apenas da fonte). A velocidade de propagação (v) e o comprimento de onda (λ) diminuem na água.',
        cardType: 'basic',
      },
    ],
    question: {
      id: 'q-enem-fis-2',
      yearRef: 'Estilo ENEM (Ciências da Natureza)',
      area: 'Física',
      topic: 'Ondulatória · Fenômenos',
      difficulty: 'Fácil (TRI Base)',
      statement:
        'Em exames médicos de ultrassonografia, ondas sonoras de alta frequência atravessam tecidos de diferentes densidades. Ao passar de um tecido para outro onde a velocidade de propagação é maior, a onda de ultrassom tem:',
      options: [
        'Frequência aumentada e comprimento de onda constante.',
        'Frequência constante e comprimento de onda aumentado.',
        'Frequência diminuída e comprimento de onda diminuído.',
        'Polarização aumentada por ser uma onda eletromagnética.',
        'Velocidade independente das características elásticas do meio.',
      ],
      correctIndex: 1,
      explanation:
        'Na refração, a frequência depende exclusivamente da fonte (transdutor) e permanece constante. Como v = λ·f, se a velocidade aumenta, o comprimento de onda λ também aumenta proporcionalmente (Alternativa B).',
    },
  },
  {
    id: 'enem-mat-basica-estatistica',
    area: 'Matemática',
    title: 'Matemática Básica, Escalas, Porcentagem & Estatística (Base 850+ TRI)',
    incidenceLabel: '42% da prova de Matemática',
    triPriority: 'Essencial TRI',
    youtubeTitle: 'Matemática Básica + Estatística e Escalas para Gabaritar a TRI do ENEM',
    youtubeChannel: 'Professor Ferretto',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Professor+Ferretto+Matematica+Basica+Estatistica+Escala+ENEM',
    durationLabel: '52 min',
    summaryPoints: [
      'Escala linear: E = d(desenho) / D(real). Para ÁREA, eleve a escala ao quadrado (E²); para VOLUME, eleve ao cubo (E³)!',
      'Porcentagem: aumentos/descontos sucessivos multiplicam fatores (ex.: +20% e depois -10% = 1,20 × 0,90 = 1,08 → +8%).',
      'Estatística: Mediana EXIGE ordenar os dados primeiro (se n for par, média dos dois centrais). Desvio padrão mede a regularidade (menor desvio = mais regular/constante).',
    ],
    keyFormulaOrRule: '$$E_{\\text{linear}} = \\frac{d}{D} \\quad | \\quad E_{\\text{área}} = \\left(\\frac{d}{D}\\right)^2 \\quad | \\quad E_{\\text{vol}} = \\left(\\frac{d}{D}\\right)^3$$',
    enemTrapAlert: 'Para calcular a MEDIANA em gráficos ou tabelas, nunca esqueça de colocar todos os valores em ordem crescente antes de pegar o termo central!',
    flashcards: [
      {
        id: 'fc-enem-med-10',
        front: '[ENEM Medicina · Matemática] Em uma maquete na escala 1:100, se a área real de um terreno é 500 m², qual é a área na maquete em cm²?',
        back: 'Como é ÁREA, usa-se a escala ao quadrado: 1:100² = 1:10.000. 500 m² = 5.000.000 cm². Dividindo por 10.000 = 500 cm².',
        cardType: 'latex',
      },
    ],
    question: {
      id: 'q-enem-mat-1',
      yearRef: 'Estilo ENEM (Matemática)',
      area: 'Matemática',
      topic: 'Estatística · Mediana',
      difficulty: 'Fácil (TRI Base)',
      statement:
        'Um posto de saúde registrou o número de atendimentos diários durante 6 dias de campanha de vacinação: 120, 95, 140, 110, 150 e 105. A mediana do número de atendimentos diários nesse período foi:',
      options: ['110', '115', '120', '125', '130'],
      correctIndex: 1,
      explanation:
        'Ordenando os 6 valores: 95, 105, 110, 120, 140, 150. Os dois termos centrais são 110 e 120. A mediana é a média deles: (110 + 120) / 2 = 115 (Alternativa B).',
    },
  },
  {
    id: 'enem-mat-geometria-funcoes',
    area: 'Matemática',
    title: 'Geometria Espacial, Funções (1º/2º Grau) & Probabilidade',
    incidenceLabel: '34% da prova de Matemática',
    triPriority: 'Alta Incidência',
    youtubeTitle: 'Geometria Espacial, Função Quadrática (Vértice) e Probabilidade no ENEM',
    youtubeChannel: 'Professor Ferretto',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Professor+Ferretto+Geometria+Espacial+Funcao+Quadratica+Probabilidade+ENEM',
    durationLabel: '55 min',
    summaryPoints: [
      'Volumes campeões: Prisma/Cilindro (V = Ab · h); Pirâmide/Cone (V = Ab · h / 3); Esfera (V = 4/3 · π · R³). Conversão vital: 1 m³ = 1.000 L e 1 dm³ = 1 L.',
      'Função do 2º grau (Otimização de lucro/área): o ponto de máximo ou mínimo está no VÉRTICE: Xv = -b/(2a) (valor que maximiza) e Yv = -Δ/(4a) (valor máximo obtido).',
      'Probabilidade: P(A) = Favoráveis / Possíveis. "E" (eventos independentes) multiplica; "OU" (mutuamente exclusivos) soma; probabilidade complementar: P(pelo menos 1) = 1 - P(nenhum).',
    ],
    keyFormulaOrRule: '$$X_v = -\\frac{b}{2a} \\quad | \\quad V_{\\text{cilindro}} = \\pi R^2 h \\quad | \\quad 1\\text{ m}^3 = 1000\\text{ L}$$',
    enemTrapAlert: 'Leia o comando com atenção na Função Quadrática: se pedir "quantas unidades para ter lucro máximo", calcule Xv; se pedir "qual é o lucro máximo", calcule Yv!',
    flashcards: [
      {
        id: 'fc-enem-med-11',
        front: '[ENEM Medicina · Matemática] Qual a fórmula do volume do cone e do cilindro, e quantos litros cabem em 1 m³?',
        back: 'Cilindro: V = π·R²·h. Cone: V = (π·R²·h)/3. Conversão: 1 m³ = 1.000 litros (e 1 cm³ = 1 mL).',
        cardType: 'latex',
      },
    ],
    question: {
      id: 'q-enem-mat-2',
      yearRef: 'Estilo ENEM (Matemática)',
      area: 'Matemática',
      topic: 'Função Quadrática · Otimização',
      difficulty: 'Média (TRI Alvo)',
      statement:
        'A receita mensal R(x), em milhares de reais, de uma clínica de exames de imagem em função do desconto x (em reais) concedido por procedimento é dada por R(x) = -2x² + 80x + 1200. O desconto x que maximiza a receita mensal da clínica é:',
      options: ['R$ 10,00', 'R$ 20,00', 'R$ 30,00', 'R$ 40,00', 'R$ 80,00'],
      correctIndex: 1,
      explanation:
        'Como a = -2 < 0, a parábola tem concavidade para baixo e ponto de máximo no vértice. O desconto que maximiza é Xv = -b / (2a) = -80 / (2 × -2) = -80 / -4 = 20 (Alternativa B).',
    },
  },
  {
    id: 'enem-hum-brasil-filo',
    area: 'Humanas',
    title: 'História do Brasil (Colônia, Vargas, Ditadura), Geografia Urbana & Contratualismo',
    incidenceLabel: '55% de Ciências Humanas',
    triPriority: 'Essencial TRI',
    youtubeTitle: 'Revisão Completa História do Brasil + Filosofia Política (Hobbes, Locke, Rousseau) ENEM',
    youtubeChannel: 'Débora Aladim & Parabólica (Pedro Rennó)',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Debora+Aladim+Parabolica+Historia+do+Brasil+Contratualistas+ENEM',
    durationLabel: '46 min',
    summaryPoints: [
      'História do Brasil: Escravidão e resistência quilombola, Era Vargas (CLT, industrialização e propaganda DIP), Ditadura Militar (AI-5, censura e redemocratização/Constituição de 1988).',
      'Geografia: Segregação socioespacial, gentrificação, ilhas de calor, estrutura fundiária e impactos ambientais na Amazônia/Cerrado.',
      'Filosofia & Sociologia: Contratualistas (Hobbes = absolutismo; Locke = direitos naturais/propriedade; Rousseau = vontade geral), Escola de Frankfurt (Indústria Cultural) e Fordismo vs. Toyotismo.',
    ],
    keyFormulaOrRule: 'Leia PRIMEIRO o comando da questão em Humanas e identifique o conceito central antes de ler o texto de apoio.',
    enemTrapAlert: 'No ENEM, alternativas com generalizações extremas ("sempre", "nunca", "exclusivamente") ou anacronismos costumam ser distratores!',
    flashcards: [
      {
        id: 'fc-enem-med-12',
        front: '[ENEM Medicina · Humanas] Compare a visão de Estado nos três contratualistas: Hobbes, Locke e Rousseau.',
        back: 'Hobbes: Estado forte/absolutista para conter o "homem lobo do homem". Locke: Estado limitado para garantir vida, liberdade e propriedade privada. Rousseau: soberania popular guiada pela "vontade geral".',
        cardType: 'basic',
      },
    ],
    question: {
      id: 'q-enem-hum-1',
      yearRef: 'Estilo ENEM (Ciências Humanas)',
      area: 'Humanas',
      topic: 'Sociologia · Mundo do Trabalho',
      difficulty: 'Fácil (TRI Base)',
      statement:
        'A transição do modelo produtivo fordista para o toyotismo, intensificada na segunda metade do século XX e ampliada pela plataformização digital contemporânea, caracteriza-se principalmente pela:',
      options: [
        'Produção em massa padronizada com grandes estoques e trabalhadores altamente especializados em uma única tarefa.',
        'Flexibilização da produção sob demanda (just-in-time), multifuncionalidade e precarização de vínculos trabalhistas.',
        'Eliminação completa das cadeias globais de suprimentos em favor de oficinas artesanais locais.',
        'Ampliação universal da jornada fixa de trabalho com garantia vitalícia de estabilidade no emprego.',
        'Substituição total do setor terciário pela agricultura de subsistência nos centros urbanos.',
      ],
      correctIndex: 1,
      explanation:
        'O toyotismo substituiu a rigidez e grandes estoques do fordismo pela produção flexível sob demanda (just-in-time), trabalhador polivalente e, na era digital, flexibilização/precarização dos vínculos (Alternativa B).',
    },
  },
  {
    id: 'enem-ling-interpretacao',
    area: 'Linguagens',
    title: 'Interpretação Textual, Funções da Linguagem & Variação Linguística',
    incidenceLabel: '60% da prova de Linguagens',
    triPriority: 'Essencial TRI',
    youtubeTitle: 'Funções da Linguagem, Variação Linguística e Interpretação de Texto para o ENEM',
    youtubeChannel: 'Professor Noslen',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Professor+Noslen+Funcoes+da+Linguagem+Variacao+Linguistica+ENEM',
    durationLabel: '35 min',
    summaryPoints: [
      '6 Funções da Linguagem: Referencial (informação objetiva), Emotiva (1ª pessoa/sentimentos), Apelativa/Conativa (persuadir o receptor — propagandas), Fática (testar o canal), Metalinguística (código explica o código), Poética (beleza/elaboração da mensagem).',
      'Variação Linguística: NÃO existe língua "errada", existe adequação ao contexto comunicativo. Combater o preconceito linguístico é valor central da matriz do INEP.',
      'Modernismo Brasileiro (Semana de 1922): ruptura estética, valorização da fala cotidiana brasileira e crítica social.',
    ],
    keyFormulaOrRule: 'Foco no Emissor = Emotiva | Receptor = Apelativa | Código = Metalinguística | Mensagem = Poética | Referente = Referencial.',
    enemTrapAlert: 'Em Linguagens, a resposta correta SEMPRE respeita o limite do texto — cuidado com extrapolações que parecem verdadeiras na vida real, mas não estão sustentadas no texto.',
    flashcards: [
      {
        id: 'fc-enem-med-13',
        front: '[ENEM Medicina · Linguagens] Qual função da linguagem predomina em um poema que fala sobre o próprio ato de escrever poesia?',
        back: 'Função METALINGUÍSTICA (o código explicando ou refletindo sobre o próprio código), frequentemente combinada com a função poética.',
        cardType: 'basic',
      },
    ],
    question: {
      id: 'q-enem-ling-1',
      yearRef: 'Estilo ENEM (Linguagens)',
      area: 'Linguagens',
      topic: 'Variação Linguística',
      difficulty: 'Fácil (TRI Base)',
      statement:
        'Em campanhas de saúde pública direcionadas a comunidades ribeirinhas, profissionais utilizam expressões regionais e linguagem acessível para explicar a prevenção de arboviroses. Do ponto de vista sociolinguístico, essa estratégia evidencia que:',
      options: [
        'A norma-padrão é a única forma legítima de comunicação em contextos institucionais.',
        'A adequação do registro linguístico ao público-alvo potencializa a eficácia comunicativa sem hierarquizar falares.',
        'As variedades regionais empobrecem o vocabulário técnico e devem ser substituídas por jargões médicos.',
        'A variação linguística ocorre apenas na modalidade escrita da língua portuguesa.',
        'O uso de regionalismos impede a compreensão de informações científicas básicas.',
      ],
      correctIndex: 1,
      explanation:
        'A sociolinguística valoriza a adequação comunicativa ao interlocutor e contexto, garantindo acesso à informação e combatendo o preconceito linguístico (Alternativa B).',
    },
  },
  {
    id: 'enem-redacao-1000',
    area: 'Redação',
    title: 'Redação Nota 1000: Estrutura em 4 Parágrafos & 5 Elementos da Competência 5',
    incidenceLabel: '20% a 30% do peso final em Medicina',
    triPriority: 'Essencial TRI',
    youtubeTitle: 'Redação ENEM Nota 1000 Passo a Passo — Introdução, D1, D2 e Conclusão Perfeita',
    youtubeChannel: 'Professor Noslen',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Professor+Noslen+Redacao+ENEM+Nota+1000+Estrutura+Competencia+5',
    durationLabel: '39 min',
    summaryPoints: [
      'Introdução (6–7 linhas): Repertório legitimado + contextualização do tema + Tese clara com 2 causas/problemas (Causa 1 → D1; Causa 2 → D2).',
      'Desenvolvimento 1 e 2 (7–8 linhas cada): Tópico frasal + Repertório produtivo conectado ao tema + Argumentação autoral + Fechamento crítico.',
      'Conclusão / Proposta de Intervenção (Competência 5 = 200 pts): DEVE conter os 5 elementos completos: (1) Agente (quem), (2) Ação (o quê), (3) Meio/Modo (por meio de), (4) Finalidade/Efeito (a fim de), (5) Detalhamento de um dos elementos!',
    ],
    keyFormulaOrRule: 'C5 = Agente + Ação + Meio/Modo + Finalidade + Detalhamento (5/5 = 200 pontos garantidos!).',
    enemTrapAlert: 'Use conectivos interparágrafos no início do D2 ("Ademais,") e da Conclusão ("Portanto,") para garantir 200 pontos na Competência 4 (Coesão).',
    flashcards: [
      {
        id: 'fc-enem-med-14',
        front: '[ENEM Medicina · Redação] Quais são os 5 elementos obrigatórios da Proposta de Intervenção para tirar 200 pontos na Competência 5?',
        back: '1) Agente (quem faz); 2) Ação (o que faz); 3) Meio/Modo (como faz); 4) Finalidade/Efeito (para quê); 5) Detalhamento (explicação extra de um dos elementos anteriores).',
        cardType: 'basic',
      },
    ],
    question: {
      id: 'q-enem-red-1',
      yearRef: 'Matriz de Correção INEP (Redação)',
      area: 'Redação',
      topic: 'Competência 5 · Proposta de Intervenção',
      difficulty: 'Fácil (TRI Base)',
      statement:
        'Para alcançar a pontuação máxima (200 pontos) na Competência 5 da redação do ENEM, respeitando os direitos humanos, a proposta de intervenção apresentada na conclusão precisa obrigatoriamente conter:',
      options: [
        'Apenas o agente responsável e a finalidade esperada, em tom opinativo.',
        'Citação literal de um artigo científico internacional sobre o problema.',
        'Agente, ação, meio/modo, finalidade/efeito e o detalhamento de pelo menos um desses elementos.',
        'Duas propostas distintas e incompletas para demonstrar amplitude de soluções.',
        'Resumo dos argumentos do D1 e D2 sem indicação de agente específico.',
      ],
      correctIndex: 2,
      explanation:
        'A grade oficial do INEP atribui 200 pontos na Competência 5 apenas quando há uma proposta completa contendo os 5 elementos válidos: agente, ação, meio/modo, finalidade e detalhamento (Alternativa C).',
    },
  },
];

export function buildEnemMedicinaFlashcards(): Flashcard[] {
  return ENEM_2027_LESSONS.flatMap((lesson) =>
    lesson.flashcards.map((fc) => ({
      id: fc.id,
      deckName: 'ENEM 2027 · Medicina',
      cardType: fc.cardType,
      frontText: fc.front,
      backText: fc.back,
      fsrsStability: 1.5,
      fsrsDifficulty: 4.8,
      reps: 1,
      lapses: 0,
      nextReviewAt: '2026-12-15',
      lastReviewAt: '2026-12-12',
      isTemplateSeed: true,
    })),
  );
}

export function buildEnemMedicinaSyllabusItems(): StudySyllabusItem[] {
  return ENEM_2027_LESSONS.map((lesson, idx) => ({
    id: `syl-enem27-${idx + 1}`,
    track: 'enem',
    subTrack: lesson.area,
    subject: `${lesson.area} · ENEM 2027`,
    topic: lesson.title,
    subtopic: `${lesson.youtubeChannel} · ${lesson.incidenceLabel}`,
    priority: lesson.triPriority === 'Essencial TRI' ? 5 : 4,
    incidence: lesson.triPriority === 'Essencial TRI' ? 'Muito Alta' : 'Alta',
    status: idx < 3 ? 'Questões' : idx < 6 ? 'Resumo' : 'Teoria',
    accuracyPct: idx < 3 ? 84 : idx < 6 ? 76 : 68,
    lastReviewDate: '2026-12-15',
    checklist: {
      aula: idx < 5,
      resumo: idx < 4,
      autoexplicacao: idx < 3,
      questoes: idx < 3,
      revisao: idx < 2,
      simulado: idx < 1,
    },
    isTemplateSeed: true,
  }));
}

export function buildDefaultStudyPrepConfig(): StudyPrepConfig {
  return {
    targetExam: 'ENEM 2027 · Medicina (SISU 805+ TRI)',
    targetDate: '2027-11-07',
    weeklyHoursGoal: 28,
    weeklyQuestionsGoal: 150,
    weeklyEssaysGoal: 2,
    dailyChecklist: [
      { id: 'dc-1', label: 'Revisar flashcards FSRS pendentes do dia (retenção >= 90%)', done: true },
      { id: 'dc-2', label: 'Assistir 1 aula de alta incidência ENEM Medicina e revisar resumo', done: true },
      { id: 'dc-3', label: 'Resolver bloco de 20 questões cronometradas (Natureza ou Matemática)', done: false },
      { id: 'dc-4', label: 'Registrar erros no Caderno de Erros e gerar flashcards', done: false },
      { id: 'dc-5', label: 'Praticar repertório ou parágrafo de Redação Nota 1000', done: false },
    ],
  };
}

export function buildDefaultStudySessions(): StudySessionLog[] {
  return [
    {
      id: 'st-sess-1',
      date: '2026-12-17',
      durationMin: 110,
      subject: 'Biologia',
      track: 'ENEM 2027 · Medicina',
      questionsTotal: 25,
      questionsCorrect: 22,
      notes: 'Ecologia, Eutrofização e Magnificação Trófica (aula Paulo Jubilut)',
      isTemplateSeed: true,
    },
    {
      id: 'st-sess-2',
      date: '2026-12-16',
      durationMin: 135,
      subject: 'Matemática',
      track: 'ENEM 2027 · Medicina',
      questionsTotal: 30,
      questionsCorrect: 26,
      notes: 'Escalas, Porcentagem e Estatística (aula Prof. Ferretto)',
      isTemplateSeed: true,
    },
    {
      id: 'st-sess-3',
      date: '2026-12-15',
      durationMin: 95,
      subject: 'Química',
      track: 'ENEM 2027 · Medicina',
      questionsTotal: 20,
      questionsCorrect: 16,
      notes: 'Estequiometria com rendimento e pureza (Gabriel Cabral)',
      isTemplateSeed: true,
    },
    {
      id: 'st-sess-4',
      date: '2026-12-14',
      durationMin: 120,
      subject: 'Física',
      track: 'ENEM 2027 · Medicina',
      questionsTotal: 22,
      questionsCorrect: 18,
      notes: 'Eletrodinâmica: circuitos e consumo em kWh (Prof. Boaro)',
      isTemplateSeed: true,
    },
    {
      id: 'st-sess-5',
      date: '2026-12-13',
      durationMin: 90,
      subject: 'Redação',
      track: 'ENEM 2027 · Medicina',
      questionsTotal: 10,
      questionsCorrect: 9,
      notes: 'Redação completa: IA e Saúde Pública no Brasil (nota estimada 940)',
      isTemplateSeed: true,
    },
    {
      id: 'st-sess-6',
      date: '2026-12-11',
      durationMin: 100,
      subject: 'Provas',
      track: 'Provas',
      questionsTotal: 18,
      questionsCorrect: 15,
      notes: 'Simulado parcial de provas objetivas',
      isTemplateSeed: true,
    },
    {
      id: 'st-sess-7',
      date: '2026-12-09',
      durationMin: 85,
      subject: 'Humanas',
      track: 'ENEM 2027 · Medicina',
      questionsTotal: 24,
      questionsCorrect: 20,
      notes: 'Era Vargas, Ditadura e Contratualismo (Débora Aladim / Parabólica)',
      isTemplateSeed: true,
    },
  ];
}
