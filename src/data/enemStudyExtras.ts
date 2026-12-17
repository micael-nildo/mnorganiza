import { ENEM_2027_LESSONS, type EnemArea, type EnemQuestion } from './enemMedicina2027';

export interface EnemScheduleDayTask {
  id: string;
  day: string;
  area: EnemArea | 'Simulado' | 'Revisão';
  title: string;
  lessonId?: string;
  durationMin: number;
  deliverable: string;
}

export interface EnemScheduleWeek {
  id: string;
  weekLabel: string;
  phaseLabel: string;
  focus: string;
  hoursTarget: number;
  tasks: EnemScheduleDayTask[];
}

export interface EnemSimuladoPack {
  id: string;
  title: string;
  subtitle: string;
  dayTag: 'Dia 1 · Linguagens & Humanas' | 'Dia 2 · Natureza & Matemática' | 'Completo · Medicina TRI';
  durationMin: number;
  questions: EnemQuestion[];
}

/** Visual diagram mapping for every ENEM lesson module */
export const ENEM_LESSON_DIAGRAM_MAP: Record<string, string> = {
  'enem-bio-ecologia': 'enem-ecologia',
  'enem-bio-genetica': 'enem-genetica',
  'enem-bio-fisiologia': 'enem-fisiologia',
  'enem-qui-estequiometria': 'enem-estequiometria',
  'enem-qui-organica-eletro': 'enem-pilha',
  'enem-fis-eletrodinamica': 'enem-eletrodinamica',
  'enem-fis-mecanica-ondas': 'enem-ondas',
  'enem-mat-basica-estatistica': 'enem-escalas',
  'enem-mat-geometria-funcoes': 'enem-geometria',
  'enem-hum-brasil-filo': 'enem-historia',
  'enem-ling-interpretacao': 'enem-linguagens',
  'enem-redacao-1000': 'enem-redacao',
};

/** 2 extra post-lesson training questions per ENEM module (combined with base question = 3 per topic, 36 total) */
export const ENEM_EXTRA_QUESTIONS_BY_LESSON: Record<string, EnemQuestion[]> = {
  'enem-bio-ecologia': [
    {
      id: 'q-enem-bio-1b',
      yearRef: 'Treino ENEM · Ecologia',
      area: 'Biologia',
      topic: 'Magnificação Trófica',
      difficulty: 'Média (TRI Alvo)',
      statement:
        'Em um estuário contaminado por mercúrio descartado por garimpos ilegais, pesquisadores analisaram a concentração do metal pesado em fitoplâncton, zooplâncton, peixes herbívoros e aves piscívoras. O grupo que apresentará a MAIOR concentração de mercúrio por quilograma de tecido é:',
      options: [
        'O fitoplâncton, por estar na base da cadeia e absorver diretamente a água.',
        'O zooplâncton, devido à alta taxa de reprodução celular.',
        'Os peixes herbívoros, por filtrarem grande volume de sedimento.',
        'As aves piscívoras, por ocuparem o nível trófico de predadores de topo.',
        'Todos os níveis apresentarão exatamente a mesma concentração por diluição hídrica.',
      ],
      correctIndex: 3,
      explanation:
        'O mercúrio é não biodegradável e bioacumulativo (magnificação trófica). A cada nível alimentar, o predador acumula os poluentes de dezenas de presas, atingindo o pico nos consumidores de topo (aves piscívoras — Alternativa D).',
    },
    {
      id: 'q-enem-bio-1c',
      yearRef: 'Treino ENEM · Ecologia',
      area: 'Biologia',
      topic: 'Relações Ecológicas · Mutualismo',
      difficulty: 'Fácil (TRI Base)',
      statement:
        'Na agricultura sustentável, o plantio de leguminosas como a soja dispensa grandes volumes de fertilizantes nitrogenados devido à associação obrigatória entre suas raízes e bactérias do gênero Rhizobium, que fixam N₂ atmosférico e recebem carboidratos da planta. Essa interação é classificada como:',
      options: ['Comensalismo', 'Mutualismo', 'Amensalismo', 'Parasitismo', 'Inquilinismo'],
      correctIndex: 1,
      explanation:
        'Ambas as espécies obtêm benefício mútuo em associação íntima e interdependente (+/+), definindo o mutualismo (Alternativa B).',
    },
  ],
  'enem-bio-genetica': [
    {
      id: 'q-enem-bio-2b',
      yearRef: 'Treino ENEM · Genética',
      area: 'Biologia',
      topic: 'Código Genético & Transgenia',
      difficulty: 'Fácil (TRI Base)',
      statement:
        'A insulina humana utilizada por pacientes diabéticos é produzida em larga escala por bactérias Escherichia coli geneticamente modificadas que receberam o gene humano da insulina. Esse processo biotecnológico só é possível porque o código genético é:',
      options: [
        'Exclusivo de organismos eucariontes mamíferos.',
        'Universal, sendo lido da mesma maneira na quase totalidade dos seres vivos.',
        'Ambíguo, permitindo que um mesmo códon produza vários aminoácidos distintos.',
        'Dependente da presença de núcleo organizado para iniciar a tradução.',
        'Imutável e incapaz de sofrer transcrição em procariontes.',
      ],
      correctIndex: 1,
      explanation:
        'Por ser universal, os mesmos códons de RNAm especificam os mesmos aminoácidos em bactérias e em humanos, viabilizando a produção de proteínas humanas por transgenia (Alternativa B).',
    },
    {
      id: 'q-enem-bio-2c',
      yearRef: 'Treino ENEM · Imunologia',
      area: 'Biologia',
      topic: 'Vacina vs. Soro',
      difficulty: 'Fácil (TRI Base)',
      statement:
        'Um trabalhador rural foi picado por uma serpente peçonhenta do gênero Bothrops (jararaca) e levado imediatamente ao pronto-socorro. O tratamento adequado para neutralizar rapidamente a toxina circulante é a aplicação de:',
      options: [
        'Vacina antiofídica, para estimular memória imunológica de longo prazo.',
        'Antibiótico de amplo espectro, para destruir a parede celular do veneno.',
        'Soro antiofídico, contendo anticorpos prontos para imunização passiva imediata.',
        'Antiviral inibidor da transcrição reversa.',
        'Suplemento de vitamina C para acelerar a fagocitose das toxinas.',
      ],
      correctIndex: 2,
      explanation:
        'Em acidentes com venenos que agem rápido, aplica-se SORO (imunização passiva com anticorpos prontos), pois a vacina levaria semanas para induzir resposta imune (Alternativa C).',
    },
  ],
  'enem-bio-fisiologia': [
    {
      id: 'q-enem-bio-3b',
      yearRef: 'Treino ENEM · Fisiologia',
      area: 'Biologia',
      topic: 'Osmorregulação & ADH',
      difficulty: 'Média (TRI Alvo)',
      statement:
        'Em um dia muito quente de baixa ingestão hídrica, o organismo humano ativa mecanismos hormonais para evitar desidratação severa. Nessa situação, ocorre:',
      options: [
        'Inibição do ADH pela hipófise e produção de grande volume de urina diluída.',
        'Maior liberação de ADH pela neuro-hipófise, aumentando a reabsorção de água nos néfrons e tornando a urina mais concentrada.',
        'Aumento da secreção de insulina para converter ureia em água metabólica.',
        'Bloqueio completo da filtração glomerular nos rins.',
        'Liberação de glucagon para diluir o plasma sanguíneo.',
      ],
      correctIndex: 1,
      explanation:
        'Com desidratação/alta osmolaridade plasmática, a neuro-hipófise secreta mais ADH (vasopressina), aumentando a permeabilidade dos túbulos coletores à água → maior reabsorção → urina escassa e concentrada (Alternativa B).',
    },
    {
      id: 'q-enem-bio-3c',
      yearRef: 'Treino ENEM · Fisiologia',
      area: 'Biologia',
      topic: 'Sistema Cardiovascular',
      difficulty: 'Fácil (TRI Base)',
      statement:
        'Sobre a circulação sanguínea dupla e completa em seres humanos, o vaso sanguíneo que sai do ventrículo direito conduzindo sangue pobre em oxigênio (venoso) em direção aos pulmões para a hematose é a:',
      options: ['Artéria aorta', 'Veia cava superior', 'Artéria pulmonar', 'Veia pulmonar', 'Artéria coronária'],
      correctIndex: 2,
      explanation:
        'Todo vaso que SAI do coração é uma artéria. A artéria pulmonar sai do ventrículo direito levando sangue venoso aos pulmões (Alternativa C).',
    },
  ],
  'enem-qui-estequiometria': [
    {
      id: 'q-enem-qui-1b',
      yearRef: 'Treino ENEM · Química',
      area: 'Química',
      topic: 'Termoquímica & Catalisadores',
      difficulty: 'Fácil (TRI Base)',
      statement:
        'Os catalisadores automotivos convertem gases tóxicos (CO e NOₓ) em substâncias menos nocivas (CO₂ e N₂) em frações de segundo. Do ponto de vista energético e cinético, a função do catalisador nessa reação é:',
      options: [
        'Tornar o ΔH mais negativo, liberando mais calor no escapamento.',
        'Aumentar a massa final dos produtos formados.',
        'Fornecer um mecanismo alternativo de menor energia de ativação (Ea), acelerando a reação sem alterar o ΔH.',
        'Transformar uma reação endotérmica em exotérmica.',
        'Consumir-se completamente junto com os reagentes gasosos.',
      ],
      correctIndex: 2,
      explanation:
        'Catalisadores apenas reduzem a energia de ativação (Ea) criando um caminho alternativo mais rápido; não são consumidos e nunca alteram o ΔH (Alternativa C).',
    },
    {
      id: 'q-enem-qui-1c',
      yearRef: 'Treino ENEM · Química',
      area: 'Química',
      topic: 'Estequiometria · Pureza de Reagente',
      difficulty: 'Média (TRI Alvo)',
      statement:
        'Na calcinação do calcário (CaCO₃ → CaO + CO₂, massas molares: CaCO₃ = 100 g/mol, CaO = 56 g/mol), aqueceu-se 500 g de um minério com 80% de pureza em CaCO₃. A massa máxima de óxido de cálcio (CaO) formada será:',
      options: ['112 g', '224 g', '280 g', '400 g', '448 g'],
      correctIndex: 1,
      explanation:
        'Primeiro aplica-se a pureza no reagente: 80% de 500 g = 400 g de CaCO₃ puro = 4 mols. Pela proporção 1:1, formam-se 4 mols de CaO → 4 × 56 g = 224 g (Alternativa B).',
    },
  ],
  'enem-qui-organica-eletro': [
    {
      id: 'q-enem-qui-2b',
      yearRef: 'Treino ENEM · Química Orgânica',
      area: 'Química',
      topic: 'Interações Intermoleculares & Sabões',
      difficulty: 'Fácil (TRI Base)',
      statement:
        'Os detergentes e sabões conseguem remover gorduras (apolares) utilizando água (polar) porque suas moléculas possuem estrutura anfifílica, formando micelas. Nesse processo, a remoção da gordura ocorre pois:',
      options: [
        'A cabeça polar do sabão dissolve diretamente o óleo por forças de London.',
        'A cauda apolar interage com a gordura e a cabeça polar interage com a água, dispersando a sujeira.',
        'O sabão converte quimicamente a água em um solvente apolar.',
        'As ligações iônicas da gordura são quebradas por hidrólise ácida.',
        'A cadeia carbônica longa forma ligações de hidrogênio com o óleo.',
      ],
      correctIndex: 1,
      explanation:
        'Pela regra "semelhante dissolve semelhante", a longa cauda carbônica (apolar) envolve a gordura enquanto a cabeça polar/iônica interage com a água, formando micelas laváveis (Alternativa B).',
    },
    {
      id: 'q-enem-qui-2c',
      yearRef: 'Treino ENEM · Eletroquímica',
      area: 'Química',
      topic: 'Pilha de Daniell',
      difficulty: 'Média (TRI Alvo)',
      statement:
        'Na pilha de Daniell formada por Zn²⁺/Zn (E° = -0,76 V) e Cu²⁺/Cu (E° = +0,34 V), durante o funcionamento espontâneo observa-se que:',
      options: [
        'A ddp padrão da pilha é +0,42 V e os elétrons fluem do cobre para o zinco.',
        'O eletrodo de zinco atua como ânodo (oxida e perde massa) e a ddp padrão é +1,10 V.',
        'O eletrodo de cobre sofre corrosão por atuar como polo negativo.',
        'A ponte salina impede a passagem de íons para manter os eletrodos polarizados.',
        'A massa da placa de zinco aumenta enquanto a de cobre diminui.',
      ],
      correctIndex: 1,
      explanation:
        'Quem tem maior E°red reduz (Cu = cátodo, ganha massa); quem tem menor oxida (Zn = ânodo, corrói). ΔE° = +0,34 - (-0,76) = +1,10 V (Alternativa B).',
    },
  ],
  'enem-fis-eletrodinamica': [
    {
      id: 'q-enem-fis-1b',
      yearRef: 'Treino ENEM · Física',
      area: 'Física',
      topic: 'Associação de Resistores & Chuveiro',
      difficulty: 'Fácil (TRI Base)',
      statement:
        'Em uma residência alimentada sob tensão constante de 220 V, um morador muda a chave do chuveiro elétrico da posição "Verão" para a posição "Inverno" para obter água mais quente. Essa mudança faz com que:',
      options: [
        'A resistência elétrica do chuveiro aumente e a corrente elétrica diminua.',
        'A resistência elétrica diminua, aumentando a corrente e a potência elétrica dissipada.',
        'A tensão elétrica da rede suba automaticamente para 380 V.',
        'A potência permaneça constante, alterando apenas o calor específico da água.',
        'Os resistores passem de ligação em paralelo para ligação em série.',
      ],
      correctIndex: 1,
      explanation:
        'Como P = U²/R e a tensão U (220 V) é fixa, para aumentar a potência (mais calor no Inverno) o seletor reduz o comprimento do fio resistivo, diminuindo R e aumentando i e P (Alternativa B).',
    },
    {
      id: 'q-enem-fis-1c',
      yearRef: 'Treino ENEM · Física',
      area: 'Física',
      topic: 'Circuitos Residenciais (Paralelo)',
      difficulty: 'Fácil (TRI Base)',
      statement:
        'Por que lâmpadas e tomadas de uma residência são ligadas em PARALELO à rede elétrica, e não em série?',
      options: [
        'Para que todos os aparelhos recebam a mesma corrente elétrica fixa.',
        'Para que cada aparelho opere sob a mesma tensão nominal e funcione de forma independente caso outro queime.',
        'Para aumentar a resistência equivalente total da casa e zerar a corrente no disjuntor.',
        'Porque circuitos em paralelo não consomem energia em kWh.',
        'Para reduzir a tensão de 220 V igualmente entre cada cômodo.',
      ],
      correctIndex: 1,
      explanation:
        'Na ligação em paralelo, todos os ramos ficam submetidos à mesma ddp (127 V ou 220 V) e são independentes: se uma lâmpada queimar, as demais continuam acesas (Alternativa B).',
    },
  ],
  'enem-fis-mecanica-ondas': [
    {
      id: 'q-enem-fis-2b',
      yearRef: 'Treino ENEM · Física',
      area: 'Física',
      topic: 'Calorimetria · Calor Sensível',
      difficulty: 'Fácil (TRI Base)',
      statement:
        'Para aquecer 500 g de água (c = 1 cal/g·°C) de 20 °C até 80 °C em uma chaleira, a quantidade de calor sensível absorvida pela água é:',
      options: ['10.000 cal', '20.000 cal', '30.000 cal', '40.000 cal', '60.000 cal'],
      correctIndex: 2,
      explanation:
        'Aplicando Q = m · c · ΔT: Q = 500 × 1 × (80 - 20) = 500 × 60 = 30.000 cal = 30 kcal (Alternativa C).',
    },
    {
      id: 'q-enem-fis-2c',
      yearRef: 'Treino ENEM · Física',
      area: 'Física',
      topic: 'Fenômenos Ondulatórios · Polarização',
      difficulty: 'Média (TRI Alvo)',
      statement:
        'Óculos de sol polarizados reduzem o ofuscamento causado pela luz refletida no asfalto ou na água. O fenômeno da polarização NÃO pode ocorrer com ondas sonoras no ar porque o som é uma onda:',
      options: [
        'Eletromagnética de altíssima frequência.',
        'Transversal que só se propaga no vácuo.',
        'Mecânica e longitudinal (vibra na mesma direção de propagação).',
        'Incapaz de sofrer difração ou reflexão.',
        'Que possui comprimento de onda nulo.',
      ],
      correctIndex: 2,
      explanation:
        'A polarização seleciona um único plano de vibração e só ocorre em ondas TRANSVERSAIS (como a luz). Ondas sonoras nos fluidos são LONGITUDINAIS e não sofrem polarização (Alternativa C).',
    },
  ],
  'enem-mat-basica-estatistica': [
    {
      id: 'q-enem-mat-1b',
      yearRef: 'Treino ENEM · Matemática',
      area: 'Matemática',
      topic: 'Porcentagens Sucessivas',
      difficulty: 'Fácil (TRI Base)',
      statement:
        'Um equipamento hospitalar custava R$ 10.000,00. No primeiro semestre sofreu um aumento de 20% e, no segundo semestre, recebeu um desconto promocional de 20% sobre o novo preço. O valor final do equipamento passou a ser:',
      options: ['R$ 10.000,00', 'R$ 9.800,00', 'R$ 9.600,00', 'R$ 9.400,00', 'R$ 10.400,00'],
      correctIndex: 2,
      explanation:
        'Multiplicando os fatores: 10.000 × 1,20 × 0,80 = 10.000 × 0,96 = R$ 9.600,00 (Alternativa C). Pegadinha clássica: +20% e -20% NÃO voltam ao valor original!',
    },
    {
      id: 'q-enem-mat-1c',
      yearRef: 'Treino ENEM · Matemática',
      area: 'Matemática',
      topic: 'Escala Volumétrica (E³)',
      difficulty: 'Média (TRI Alvo)',
      statement:
        'Uma miniatura de reservatório d’água foi construída na escala linear 1:10. Se a miniatura comporta exatamente 2 litros de água, a capacidade real do reservatório será de:',
      options: ['20 litros', '200 litros', '1.000 litros', '2.000 litros', '20.000 litros'],
      correctIndex: 3,
      explanation:
        'Para VOLUME, eleva-se a razão de escala ao CUBO: (1/10)³ = 1/1.000. Logo, V_real = 2 × 1.000 = 2.000 litros (Alternativa D).',
    },
  ],
  'enem-mat-geometria-funcoes': [
    {
      id: 'q-enem-mat-2b',
      yearRef: 'Treino ENEM · Matemática',
      area: 'Matemática',
      topic: 'Geometria Espacial · Cilindro e Litros',
      difficulty: 'Média (TRI Alvo)',
      statement:
        'Uma caixa d’água cilíndrica tem raio interno de 1 m e altura de 2 m (considere π ≈ 3,1). A capacidade total dessa caixa d’água, em litros, é:',
      options: ['620 L', '3.100 L', '6.200 L', '9.300 L', '12.400 L'],
      correctIndex: 2,
      explanation:
        'V = π · R² · h = 3,1 × 1² × 2 = 6,2 m³. Como 1 m³ = 1.000 L, a capacidade é 6,2 × 1.000 = 6.200 litros (Alternativa C).',
    },
    {
      id: 'q-enem-mat-2c',
      yearRef: 'Treino ENEM · Matemática',
      area: 'Matemática',
      topic: 'Probabilidade Complementar',
      difficulty: 'Média (TRI Alvo)',
      statement:
        'Um dado honesto de 6 faces é lançado duas vezes consecutivas. A probabilidade de sair o número 6 em PELO MENOS UM dos dois lançamentos é:',
      options: ['1/36', '1/6', '11/36', '12/36', '25/36'],
      correctIndex: 2,
      explanation:
        'Pelo evento complementar: P(não sair 6 em nenhum) = (5/6) × (5/6) = 25/36. Logo, P(pelo menos um 6) = 1 - 25/36 = 11/36 (Alternativa C).',
    },
  ],
  'enem-hum-brasil-filo': [
    {
      id: 'q-enem-hum-1b',
      yearRef: 'Treino ENEM · História do Brasil',
      area: 'Humanas',
      topic: 'Era Vargas · Trabalhismo e DIP',
      difficulty: 'Fácil (TRI Base)',
      statement:
        'Durante o Estado Novo (1937–1945), o governo de Getúlio Vargas combinou a consolidação de direitos trabalhistas (CLT) com rígido controle estatal sobre os sindicatos e a propaganda oficial pelo DIP. Essa estratégia política visava:',
      options: [
        'Garantir total autonomia revolucionária aos sindicatos operários independentes.',
        'Ampliar a base de apoio popular por meio do trabalhismo enquanto neutralizava oposições políticas.',
        'Restaurar o sistema monárquico parlamentarista do Segundo Reinado.',
        'Eliminar a industrialização urbana em favor exclusiva do café paulista.',
        'Promover eleições diretas anuais com liberdade irrestrita de imprensa.',
      ],
      correctIndex: 1,
      explanation:
        'O trabalhismo varguista combinou concessão de direitos sociais (CLT) com tutela sindical e propaganda (DIP), construindo legitimidade popular sob regime autoritário (Alternativa B).',
    },
    {
      id: 'q-enem-hum-1c',
      yearRef: 'Treino ENEM · Geografia Urbana',
      area: 'Humanas',
      topic: 'Ilhas de Calor & Urbanização',
      difficulty: 'Fácil (TRI Base)',
      statement:
        'O fenômeno das "ilhas de calor" nos grandes centros urbanos brasileiros resulta diretamente da substituição da cobertura vegetal por asfalto e concreto. Uma medida urbana eficaz para mitigar esse fenômeno é:',
      options: [
        'Intensificar a impermeabilização do solo nos fundos de vale.',
        'Expandir parques arborizados, telhados verdes e pavimentos permeáveis.',
        'Concentrar edifícios envidraçados altos bloqueando a circulação dos ventos.',
        'Substituir o transporte coletivo elétrico por veículos individuais a combustão.',
        'Reduzir a distância entre zonas industriais e áreas residenciais.',
      ],
      correctIndex: 1,
      explanation:
        'Áreas verdes (evapotranspiração), telhados verdes e superfícies claras/permeáveis reduzem a absorção térmica e amenizam as ilhas de calor (Alternativa B).',
    },
  ],
  'enem-ling-interpretacao': [
    {
      id: 'q-enem-ling-1b',
      yearRef: 'Treino ENEM · Linguagens',
      area: 'Linguagens',
      topic: 'Funções da Linguagem',
      difficulty: 'Fácil (TRI Base)',
      statement:
        'Em uma campanha publicitária do Ministério da Saúde com o slogan "Vacine-se hoje e proteja quem você ama!", a função da linguagem predominante — marcada por verbos no imperativo voltados a convencer o leitor — é a:',
      options: ['Metalinguística', 'Fática', 'Apelativa (Conativa)', 'Referencial', 'Emotiva'],
      correctIndex: 2,
      explanation:
        'A função Apelativa ou Conativa centra-se no receptor, utilizando imperativos e vocativos com objetivo de persuadir ou orientar comportamentos (Alternativa C).',
    },
    {
      id: 'q-enem-ling-1c',
      yearRef: 'Treino ENEM · Literatura',
      area: 'Linguagens',
      topic: 'Modernismo Brasileiro (1922)',
      difficulty: 'Média (TRI Alvo)',
      statement:
        'A Primeira Fase do Modernismo Brasileiro (1922–1930), liderada por nomes como Oswald de Andrade e Mário de Andrade, teve como característica marcante:',
      options: [
        'O culto rigoroso à métrica parnasiana e à linguagem erudita de Portugal.',
        'A ruptura com o academicismo, uso de versos livres e valorização da linguagem cotidiana e da identidade brasileira.',
        'A idealização medieval e o escapismo melancólico típicos do Ultrarromantismo.',
        'O retorno estrito aos modelos greco-latinos do Arcadismo mineiro.',
        'A rejeição completa de temas sociais ou culturais brasileiros.',
      ],
      correctIndex: 1,
      explanation:
        'A fase heroica modernista rompeu com o parnasianismo, adotou versos livres, ironia e a língua falada no Brasil (como no "Manifesto Antropofágico") (Alternativa B).',
    },
  ],
  'enem-redacao-1000': [
    {
      id: 'q-enem-red-1b',
      yearRef: 'Matriz INEP · Redação',
      area: 'Redação',
      topic: 'Competência 4 · Coesão Textual',
      difficulty: 'Fácil (TRI Base)',
      statement:
        'Para alcançar 200 pontos na Competência 4 (Coesão) da Redação ENEM, o candidato deve assegurar presença expressiva de elementos coesivos interparágrafos e intraparágrafos. Um requisito indispensável dessa grade é:',
      options: [
        'Repetir o mesmo conectivo "além disso" no início de todos os períodos.',
        'Empregar operadores argumentativos articulando pelo menos dois parágrafos (ex.: início do D2 e da Conclusão) e conectivos variados dentro dos parágrafos.',
        'Escrever parágrafos de apenas um único período longo sem pontuação.',
        'Evitar pronomes demonstrativos como "esse" ou "tal" ao retomar ideias.',
        'Inserir citações em língua estrangeira sem tradução.',
      ],
      correctIndex: 1,
      explanation:
        'A grade oficial da C4 exige repertório diversificado de recursos coesivos com pelo menos dois operadores interparágrafos (ex.: "Ademais," no D2 e "Portanto," na Conclusão) e raras/nenhuma inadequação (Alternativa B).',
    },
    {
      id: 'q-enem-red-1c',
      yearRef: 'Matriz INEP · Redação',
      area: 'Redação',
      topic: 'Competência 2 · Repertório Produtivo',
      difficulty: 'Média (TRI Alvo)',
      statement:
        'Na Competência 2, a diferença entre um repertório sociocultural "pertinente" e um repertório "produtivo" (necessário para 200 pontos) está em:',
      options: [
        'Citar um filósofo famoso mesmo sem explicar sua ligação com o problema debatido.',
        'Copiar trechos literais dos textos motivadores da prova.',
        'Articular o repertório legitimado diretamente à discussão do tema e à tese defendida no parágrafo.',
        'Usar apenas dados estatísticos inventados pelo candidato.',
        'Escrever a redação em formato de crônica narrativa.',
      ],
      correctIndex: 2,
      explanation:
        'Repertório nota 200 na C2 precisa ser: (1) Legitimado (área do conhecimento), (2) Pertinente ao tema e (3) Produtivo — efetivamente conectado à argumentação do parágrafo (Alternativa C).',
    },
  ],
};

/** Helper: returns all 3 questions for a given ENEM lesson module */
export function getAllQuestionsForEnemLesson(lessonId: string): EnemQuestion[] {
  const base = ENEM_2027_LESSONS.find((l) => l.id === lessonId);
  if (!base) return [];
  return [base.question, ...(ENEM_EXTRA_QUESTIONS_BY_LESSON[lessonId] || [])];
}

/** Complete Weekly Study Schedule for ENEM (structured cycle with YouTube lessons, summaries, questions, simulado & redação) */
export const ENEM_WEEKLY_SCHEDULE: EnemScheduleWeek[] = [
  {
    id: 'enem-wk-1',
    weekLabel: 'Semana 1',
    phaseLabel: 'Base TRI · Alta Incidência',
    focus: 'Blindar os pilares de maior pontuação na TRI: Matemática Básica, Ecologia, Eletrodinâmica e Redação Nota 1000',
    hoursTarget: 26,
    tasks: [
      {
        id: 'ewt-1',
        day: 'Seg',
        area: 'Matemática',
        title: 'Escalas (E, E², E³), Porcentagem Sucessiva e Mediana — Prof. Ferretto',
        lessonId: 'enem-mat-basica-estatistica',
        durationMin: 150,
        deliverable: 'Assistir aula + estudar diagrama de escalas + 3 questões pós-aula',
      },
      {
        id: 'ewt-2',
        day: 'Ter',
        area: 'Biologia',
        title: 'Ecologia, Eutrofização e Magnificação Trófica — Paulo Jubilut',
        lessonId: 'enem-bio-ecologia',
        durationMin: 140,
        deliverable: 'Resumo visual + sincronizar flashcards FSRS + 3 questões',
      },
      {
        id: 'ewt-3',
        day: 'Qua',
        area: 'Física',
        title: 'Eletrodinâmica: Circuitos, Leis de Ohm e Conta de Luz (kWh) — Prof. Boaro',
        lessonId: 'enem-fis-eletrodinamica',
        durationMin: 150,
        deliverable: 'Esquema Série vs. Paralelo + treino de potência + 3 questões',
      },
      {
        id: 'ewt-4',
        day: 'Qui',
        area: 'Química',
        title: 'Estequiometria (Pureza/Rendimento) e Termoquímica — Gabriel Cabral',
        lessonId: 'enem-qui-estequiometria',
        durationMin: 140,
        deliverable: 'Fluxo g→mol→g + curva de entalpia + 3 questões',
      },
      {
        id: 'ewt-5',
        day: 'Sex',
        area: 'Linguagens',
        title: 'Interpretação Textual, Funções da Linguagem e Variação — Prof. Noslen',
        lessonId: 'enem-ling-interpretacao',
        durationMin: 120,
        deliverable: 'Diagrama Jakobson + leitura ativa + 3 questões',
      },
      {
        id: 'ewt-6',
        day: 'Sáb',
        area: 'Simulado',
        title: 'Simulado ENEM Dia 2 (Natureza & Matemática) Cronometrado + Caderno de Erros',
        durationMin: 180,
        deliverable: 'Resolver simulado completo + enviar erros para FSRS',
      },
      {
        id: 'ewt-7',
        day: 'Dom',
        area: 'Redação',
        title: 'Estrutura 4 Parágrafos + Escrever 1 Redação Completa com Correção INEP',
        lessonId: 'enem-redacao-1000',
        durationMin: 120,
        deliverable: 'Redação enviada no Estúdio + revisão dos 5 elementos C5',
      },
    ],
  },
  {
    id: 'enem-wk-2',
    weekLabel: 'Semana 2',
    phaseLabel: 'Aprofundamento Medicina & Exatas',
    focus: 'Genética Molecular, Eletroquímica, Geometria Espacial, Ondulatória e Humanas',
    hoursTarget: 28,
    tasks: [
      {
        id: 'ewt-8',
        day: 'Seg',
        area: 'Biologia',
        title: 'Genética Molecular, Síntese Proteica e Vacinas de mRNA — Paulo Jubilut',
        lessonId: 'enem-bio-genetica',
        durationMin: 150,
        deliverable: 'Diagrama Dogma Central + quadro Vacina vs. Soro + 3 questões',
      },
      {
        id: 'ewt-9',
        day: 'Ter',
        area: 'Matemática',
        title: 'Geometria Espacial (Volumes), Vértice da Parábola e Probabilidade — Ferretto',
        lessonId: 'enem-mat-geometria-funcoes',
        durationMin: 150,
        deliverable: 'Resumo visual de sólidos + fórmulas Xv/Yv + 3 questões',
      },
      {
        id: 'ewt-10',
        day: 'Qua',
        area: 'Química',
        title: 'Química Orgânica (Funções/Micelas) e Eletroquímica (Pilhas) — Gabriel Cabral',
        lessonId: 'enem-qui-organica-eletro',
        durationMin: 140,
        deliverable: 'Desenho Pilha de Daniell (CRAO) + metal de sacrifício + 3 questões',
      },
      {
        id: 'ewt-11',
        day: 'Qui',
        area: 'Física',
        title: 'Ondulatória (v = λf), Polarização e Calorimetria — Prof. Boaro',
        lessonId: 'enem-fis-mecanica-ondas',
        durationMin: 150,
        deliverable: 'Curva de aquecimento + fenômenos ondulatórios + 3 questões',
      },
      {
        id: 'ewt-12',
        day: 'Sex',
        area: 'Humanas',
        title: 'História do Brasil (Vargas/Ditadura), Ilhas de Calor e Contratualistas',
        lessonId: 'enem-hum-brasil-filo',
        durationMin: 130,
        deliverable: 'Linha do tempo visual + tabela Hobbes/Locke/Rousseau + 3 questões',
      },
      {
        id: 'ewt-13',
        day: 'Sáb',
        area: 'Biologia',
        title: 'Fisiologia Humana: Insulina/Glucagon, ADH e Circulação + Simulado Dia 1',
        lessonId: 'enem-bio-fisiologia',
        durationMin: 180,
        deliverable: 'Esquema hormonal + Simulado Dia 1 (Linguagens & Humanas)',
      },
      {
        id: 'ewt-14',
        day: 'Dom',
        area: 'Redação',
        title: 'Redação Temática (Desinformação Científica / Clima) + Revisão FSRS',
        lessonId: 'enem-redacao-1000',
        durationMin: 130,
        deliverable: 'Redação corrigida + meta >= 920 pontos + exportar resumo',
      },
    ],
  },
  {
    id: 'enem-wk-3',
    weekLabel: 'Semana 3',
    phaseLabel: 'Revisão Espaçada & Resistência de Prova',
    focus: 'Simulado Completo Medicina (4 áreas), Exportação de Caderno de Resumos e Blindagem de Erros',
    hoursTarget: 30,
    tasks: [
      {
        id: 'ewt-15',
        day: 'Seg–Qua',
        area: 'Revisão',
        title: 'Revisar todos os flashcards FSRS vencidos + reestudar pontos fracos (<75%)',
        durationMin: 180,
        deliverable: 'Zerar fila FSRS e exportar resumos visuais em PDF/HTML',
      },
      {
        id: 'ewt-16',
        day: 'Qui–Sex',
        area: 'Redação',
        title: 'Reescrever parágrafos com pontos de melhoria indicados na correção anterior',
        durationMin: 140,
        deliverable: 'Aplicar todos os 5 elementos da C5 e conectivos interparágrafos',
      },
      {
        id: 'ewt-17',
        day: 'Sáb–Dom',
        area: 'Simulado',
        title: 'Simulado Completo ENEM Medicina (18 questões de alta incidência) + Análise TRI',
        durationMin: 200,
        deliverable: 'Meta >= 80% de acerto e TRI estimada acima de 800 pontos',
      },
    ],
  },
];

/** 3 Complete Interactive ENEM Simulados */
export const ENEM_SIMULADOS: EnemSimuladoPack[] = [
  {
    id: 'sim-enem-dia2',
    title: 'Simulado ENEM Dia 2 — Ciências da Natureza & Matemática (TRI Alvo)',
    subtitle: '14 questões inéditas no padrão INEP cobrindo Biologia, Química, Física e Matemática de maior incidência',
    dayTag: 'Dia 2 · Natureza & Matemática',
    durationMin: 50,
    questions: ENEM_2027_LESSONS.filter((l) =>
      ['Biologia', 'Química', 'Física', 'Matemática'].includes(l.area),
    ).flatMap((l) => getAllQuestionsForEnemLesson(l.id).slice(0, 2)),
  },
  {
    id: 'sim-enem-dia1',
    title: 'Simulado ENEM Dia 1 — Linguagens, Ciências Humanas & Redação',
    subtitle: '9 questões focadas em interpretação, funções da linguagem, História do Brasil, Geografia, Sociologia e Matriz INEP',
    dayTag: 'Dia 1 · Linguagens & Humanas',
    durationMin: 35,
    questions: ENEM_2027_LESSONS.filter((l) =>
      ['Humanas', 'Linguagens', 'Redação'].includes(l.area),
    ).flatMap((l) => getAllQuestionsForEnemLesson(l.id)),
  },
  {
    id: 'sim-enem-medicina-full',
    title: 'Simulado Geral ENEM Medicina — Todas as Áreas (24 Questões)',
    subtitle: 'Bateria completa com questões Fáceis (TRI Base) e Médias (TRI Alvo) das 7 frentes do ENEM para estimar sua nota TRI',
    dayTag: 'Completo · Medicina TRI',
    durationMin: 80,
    questions: ENEM_2027_LESSONS.flatMap((l) => getAllQuestionsForEnemLesson(l.id).slice(0, 2)),
  },
];
