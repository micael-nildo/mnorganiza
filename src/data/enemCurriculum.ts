import type {
  EnemLearningTopic,
  EnemTopicArea,
  EnemTopicStage,
  Flashcard,
} from '../types/platform';

export const ENEM_STAGE_META: Record<
  EnemTopicStage,
  {
    label: string;
    shortLabel: string;
    description: string;
    accentHex: string;
    badgeClass: string;
  }
> = {
  1: {
    label: 'Etapa 1 · Fundamentos & Base TRI',
    shortLabel: 'Etapa 1 · Base',
    description: 'Pré-requisitos obrigatórios que sustentam todas as matérias e garantem pontuação máxima nas questões fáceis da TRI.',
    accentHex: '#10B981',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800',
  },
  2: {
    label: 'Etapa 2 · Núcleo de Alta Incidência',
    shortLabel: 'Etapa 2 · Núcleo',
    description: 'Assuntos que representam mais de 60% das questões recorrentes do ENEM em Natureza, Matemática, Humanas e Linguagens.',
    accentHex: '#4F46E5',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800',
  },
  3: {
    label: 'Etapa 3 · Aprofundamento Medicina & Exatas',
    shortLabel: 'Etapa 3 · Aprofundamento',
    description: 'Tópicos intermediários e avançados que elevam a nota acima de 780+ em Natureza e 850+ em Matemática.',
    accentHex: '#D97706',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800',
  },
  4: {
    label: 'Etapa 4 · Alta Performance & Síntese Final',
    shortLabel: 'Etapa 4 · Alta Performance',
    description: 'Consolidação dos diferenciais competitivos, questões interdisciplinares complexas e blindagem da Redação Nota 1000.',
    accentHex: '#E11D48',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800',
  },
};

export const ENEM_AREA_COLORS: Record<EnemTopicArea, string> = {
  Matemática: '#4F46E5',
  Biologia: '#10B981',
  Química: '#8B5CF6',
  Física: '#0EA5E9',
  Linguagens: '#06B6D4',
  Humanas: '#D97706',
  Redação: '#EC4899',
};

/**
 * Complete ENEM 2027 curriculum organized in strict pedagogical learning order
 * (Etapa 1 -> Etapa 4, respecting prerequisites across all 7 areas).
 */
export function buildDefaultEnemLearningTopics(): EnemLearningTopic[] {
  return [
    // =========================================================================
    // ETAPA 1 — FUNDAMENTOS & BASE TRI (01..07)
    // =========================================================================
    {
      id: 'enem-t-01',
      orderIndex: 1,
      stage: 1,
      area: 'Matemática',
      title: 'Aritmética, Razão, Proporção, Regra de Três e Porcentagem',
      incidence: 'Muito Alta',
      prerequisites: ['Operações básicas com inteiros e frações'],
      detailedSubtopics: [
        'Conjuntos numéricos, potências, radiciação e notação científica',
        'Razão, proporção, grandezas direta e inversamente proporcionais',
        'Regra de três simples e composta aplicada a problemas cotidianos',
        'Porcentagem, aumentos/descontos sucessivos e juros simples/compostos',
        'Escalas cartográficas (linear, de área $E^2$ e de volume $E^3$) e conversão de unidades',
      ],
      keyConcepts: 'Escala linear $E = \\frac{d}{D}$; área varia com $E^2$ e volume com $E^3$. Juros compostos: $M = C(1 + i)^t$.',
      estimatedHours: 14,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Ferreto+Matematica+Basica+Razao+Proporcao+Porcentagem+Escala+ENEM',
      studyStatus: 'estudado',
      linkedLessonId: 'enem-mat-basica',
    },
    {
      id: 'enem-t-02',
      orderIndex: 2,
      stage: 1,
      area: 'Biologia',
      title: 'Bioquímica Celular, Citologia e Metabolismo Energético',
      incidence: 'Muito Alta',
      prerequisites: ['Noções básicas de moléculas e água'],
      detailedSubtopics: [
        'Água, sais minerais, carboidratos, lipídios, proteínas, enzimas e vitaminas',
        'Membrana plasmática: mosaico fluido, difusão, osmose e transporte ativo (bomba $Na^+/K^+$)',
        'Organelas citoplasmáticas: ribossomos, retículos, complexo golgiense, lisossomos e mitocôndrias',
        'Respiração celular (glicólise, ciclo de Krebs, cadeia respiratória) e fermentação',
        'Fotossíntese (fase clara e ciclo de Calvin) e quimiossíntese',
        'Divisão celular: mitose (crescimento/regeneração) e meiose (gametas e crossing-over)',
      ],
      keyConcepts: 'Osmose: água passa do meio hipotônico para o hipertônico. Respiração aeróbica gera maior saldo de ATP na cadeia respiratória.',
      estimatedHours: 12,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Paulo+Jubilut+Citologia+Organelas+Respiracao+Celular+Fotossintese+ENEM',
      studyStatus: 'estudado',
    },
    {
      id: 'enem-t-03',
      orderIndex: 3,
      stage: 1,
      area: 'Química',
      title: 'Química Geral, Modelos Atômicos, Ligações e Funções Inorgânicas',
      incidence: 'Muito Alta',
      prerequisites: ['Leitura básica da Tabela Periódica'],
      detailedSubtopics: [
        'Estados físicos da matéria, mudanças de fase e separação de misturas (destilação, filtração, decantação)',
        'Modelos atômicos (Dalton, Thomson, Rutherford, Bohr) e distribuição eletrônica',
        'Tabela Periódica e propriedades periódicas (eletronegatividade, raio atômico, energia de ionização)',
        'Ligações químicas (iônica, covalente, metálica), geometria molecular e polaridade',
        'Forças intermoleculares (dipolo induzido, dipolo-dipolo, ligações de hidrogênio) e solubilidade',
        'Ácidos, bases, sais, óxidos e reações de neutralização e chuva ácida',
      ],
      keyConcepts: 'Semelhante dissolve semelhante. Força intermolecular: Ligação de H > Dipolo-Dipolo > Dipolo Induzido (define ponto de ebulição).',
      estimatedHours: 12,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Quimica+Geral+Ligacoes+Forcas+Intermoleculares+Funcoes+Inorganicas+ENEM',
      studyStatus: 'em_estudo',
    },
    {
      id: 'enem-t-04',
      orderIndex: 4,
      stage: 1,
      area: 'Física',
      title: 'Grandezas Físicas, Cinemática e Leis de Newton (Dinâmica)',
      incidence: 'Muito Alta',
      prerequisites: ['Aritmética, Razão, Proporção e Equações de 1º/2º grau'],
      detailedSubtopics: [
        'Sistema Internacional (SI), vetores e análise dimensional básica',
        'Movimento Uniforme (MU), gráficos $s \\times t$ e $v \\times t$ e velocidade média',
        'Movimento Uniformemente Variado (MUV), queda livre e lançamento oblíquo',
        'Movimento Circular Uniforme (MCU), frequência, período e transmissão de polias',
        'As 3 Leis de Newton: inércia, princípio fundamental ($F_R = m \\cdot a$) e ação-reação',
        'Força peso, normal, tração, atrito estático/cinético e plano inclinado',
      ],
      keyConcepts: '$v = v_0 + a t$, $\\Delta s = v_0 t + \\frac{1}{2}at^2$, $v^2 = v_0^2 + 2a\\Delta s$ e $F_R = m \\cdot a$.',
      estimatedHours: 14,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Boaro+Cinematica+Leis+de+Newton+Dinamica+ENEM',
      studyStatus: 'em_estudo',
    },
    {
      id: 'enem-t-05',
      orderIndex: 5,
      stage: 1,
      area: 'Linguagens',
      title: 'Interpretação Textual, Gêneros e Funções da Linguagem',
      incidence: 'Muito Alta',
      prerequisites: ['Leitura ativa e identificação de tese central'],
      detailedSubtopics: [
        'Tipologias textuais (narração, descrição, dissertação, injunção) vs. Gêneros textuais',
        'Funções da linguagem (referencial, emotiva, conativa, fática, metalinguística e poética)',
        'Figuras de linguagem (metáfora, metonímia, ironia, antítese, paradoxo, eufemismo)',
        'Estratégia de leitura ENEM: comando da questão → texto → eliminação de distratores',
        'Textos multimodais: charges, tirinhas, infográficos e campanhas publicitárias',
      ],
      keyConcepts: 'No ENEM, leia sempre o comando antes do texto-base e identifique a função comunicativa predominante.',
      estimatedHours: 8,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Noslen+Funcoes+da+Linguagem+Generos+Textuais+Interpretacao+ENEM',
      studyStatus: 'estudado',
      linkedLessonId: 'enem-ling-generos',
    },
    {
      id: 'enem-t-06',
      orderIndex: 6,
      stage: 1,
      area: 'Humanas',
      title: 'Brasil Colônia, Cartografia e Geografia Física do Brasil',
      incidence: 'Alta',
      prerequisites: ['Noções de linha do tempo histórica e mapas'],
      detailedSubtopics: [
        'Expansão marítima, sistema colonial, pacto colonial e economia açucareira/mineradora',
        'Escravidão africana e indígena, quilombos e resistências coloniais',
        'Cartografia: coordenadas geográficas, fusos horários, projeções (Mercator vs. Peters) e curvas de nível',
        'Climas, domínios morfoclimáticos (Aziz Ab’Sáber) e bacias hidrográficas brasileiras',
        'Estrutura geológica, relevo e formação dos solos no Brasil',
      ],
      keyConcepts: 'Projeção de Mercator preserva ângulos/formas (eurocêntrica); Peters preserva áreas proporcionais.',
      estimatedHours: 10,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Parabola+Brasil+Colonia+Cartografia+Dominios+Morfoclimaticos+ENEM',
      studyStatus: 'nao_iniciado',
    },
    {
      id: 'enem-t-07',
      orderIndex: 7,
      stage: 1,
      area: 'Redação',
      title: 'Estrutura Dissertativo-Argumentativa & Matriz das 5 Competências',
      incidence: 'Muito Alta',
      prerequisites: ['Interpretação textual e clareza sintática'],
      detailedSubtopics: [
        'Projeto de texto estratégico em 4 parágrafos (Introdução, D1, D2 e Conclusão)',
        'Introdução: contextualização com repertório + recorte temático + tese com 2 causas',
        'Desenvolvimento 1 e 2: tópico frasal + repertório legitimado + aprofundamento crítico + fechamento',
        'Critérios de pontuação (0 a 200 pontos) das Competências C1, C2, C3, C4 e C5 do INEP',
        'Erros que zeram a redação: fuga ao tema, desrespeito ao tipo textual e cópia dos textos motivadores',
      ],
      keyConcepts: 'Nota 1000 = 5 Competências × 200 pts. Tese explícita na introdução guia D1 e D2 sem lacunas argumentativas.',
      estimatedHours: 8,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Lucas+Felpi+Redacao+ENEM+Estrutura+5+Competencias+Nota+1000',
      studyStatus: 'estudado',
      linkedLessonId: 'enem-red-c5',
    },

    // =========================================================================
    // ETAPA 2 — NÚCLEO DE ALTA INCIDÊNCIA (08..15)
    // =========================================================================
    {
      id: 'enem-t-08',
      orderIndex: 8,
      stage: 2,
      area: 'Matemática',
      title: 'Funções (1º Grau, 2º Grau, Exponencial e Logarítmica) e Gráficos',
      incidence: 'Muito Alta',
      prerequisites: ['Aritmética, Razão, Proporção e Porcentagem'],
      detailedSubtopics: [
        'Conceito de função, domínio, contradomínio, imagem e leitura de gráficos',
        'Função Afim ($f(x) = ax + b$): taxa de variação, raiz e modelagem de tarifas/custos',
        'Função Quadrática ($f(x) = ax^2 + bx + c$): raízes, Bhaskara e vértice ($x_v, y_v$) de máximo/mínimo',
        'Função Exponencial: crescimento populacional, meia-vida radioativa e juros',
        'Logaritmos: definição, propriedades operatórias, escala pH, Richter e decibéis',
      ],
      keyConcepts: 'Vértice da parábola: $x_v = -\\frac{b}{2a}$ e $y_v = -\\frac{\\Delta}{4a}$. Logaritmo: $\\log_a(b \\cdot c) = \\log_a b + \\log_a c$.',
      estimatedHours: 16,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Ferreto+Funcao+Afim+Quadratica+Exponencial+Logaritmo+ENEM',
      studyStatus: 'em_estudo',
      linkedLessonId: 'enem-mat-funcoes',
    },
    {
      id: 'enem-t-09',
      orderIndex: 9,
      stage: 2,
      area: 'Matemática',
      title: 'Geometria Plana: Polígonos, Áreas, Semelhança e Pitágoras',
      incidence: 'Muito Alta',
      prerequisites: ['Razão, Proporção e Equações algébricas'],
      detailedSubtopics: [
        'Ângulos, retas paralelas cortadas por transversal e soma dos ângulos internos de polígonos',
        'Triângulos: propriedades, Teorema de Pitágoras, relações métricas e semelhança (Teorema de Tales)',
        'Áreas de figuras planas: triângulo, retângulo, quadrado, losango, trapézio e hexágono regular',
        'Círculo e circunferência: comprimento ($2\\pi R$), área ($\\pi R^2$) e setor circular',
        'Problemas contextualizados de pavimentação, terrenos, embalagens e otimização de área',
      ],
      keyConcepts: 'Triângulo equilátero: $A = \\frac{L^2\\sqrt{3}}{4}$. Círculo: $A = \\pi R^2$. Semelhança: razão entre áreas é $k^2$.',
      estimatedHours: 14,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Sandro+Curio+Geometria+Plana+Areas+Triangulos+Circulo+ENEM',
      studyStatus: 'nao_iniciado',
    },
    {
      id: 'enem-t-10',
      orderIndex: 10,
      stage: 2,
      area: 'Biologia',
      title: 'Ecologia Completa, Ciclos Biogeoquímicos e Impactos Ambientais',
      incidence: 'Muito Alta',
      prerequisites: ['Bioquímica Celular e Fotossíntese'],
      detailedSubtopics: [
        'Cadeias e teias alimentares, pirâmides ecológicas e fluxo unidirecional de energia',
        'Relações ecológicas harmônicas (mutualismo, protocooperação, comensalismo) e desarmônicas',
        'Ciclos biogeoquímicos: Carbono, Nitrogênio (fixação, nitrificação, desnitrificação) e Água',
        'Sucessão ecológica (primária e secundária) e biomas brasileiros (Amazônia, Cerrado, Caatinga, Mata Atlântica)',
        'Desequilíbrios ambientais: eutrofização, magnificação trófica, efeito estufa, chuva ácida e ilhas de calor',
      ],
      keyConcepts: 'Eutrofização: excesso de N/P → algas → bactérias aeróbicas consomem $O_2$ → morte de peixes. Biomagnificação cresce no topo.',
      estimatedHours: 12,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Paulo+Jubilut+Ecologia+Completa+Ciclos+Biogeoquimicos+ENEM',
      studyStatus: 'estudado',
      linkedLessonId: 'enem-bio-ecologia',
    },
    {
      id: 'enem-t-11',
      orderIndex: 11,
      stage: 2,
      area: 'Química',
      title: 'Cálculos Químicos, Estequiometria, Soluções e Termoquímica',
      incidence: 'Muito Alta',
      prerequisites: ['Química Geral, Funções Inorgânicas e Razão/Proporção'],
      detailedSubtopics: [
        'Massa molar, número de mols ($n = m/M$), constante de Avogadro e volume molar CNTP ($22,4\\,L$)',
        'Balanceamento de equações e estequiometria com pureza, rendimento e reagente limitante/excesso',
        'Soluções: concentração comum ($g/L$), molaridade ($mol/L$), título, ppm e diluição ($C_1V_1 = C_2V_2$)',
        'Termoquímica: processos endotérmicos ($\\Delta H > 0$) e exotérmicos ($\\Delta H < 0$)',
        'Entalpia de formação, energia de ligação, Lei de Hess e poder calorífico de combustíveis',
      ],
      keyConcepts: 'Estequiometria: Balancear → Converter para mol → Proporção → Aplicar pureza/rendimento. Diluição: $C_1 V_1 = C_2 V_2$.',
      estimatedHours: 15,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Gabriel+Cabral+Estequiometria+Solucoes+Termoquimica+ENEM',
      studyStatus: 'em_estudo',
      linkedLessonId: 'enem-qui-estequiometria',
    },
    {
      id: 'enem-t-12',
      orderIndex: 12,
      stage: 2,
      area: 'Física',
      title: 'Trabalho, Energia Mecânica, Impulso e Termologia/Calorimetria',
      incidence: 'Muito Alta',
      prerequisites: ['Cinemática e Leis de Newton'],
      detailedSubtopics: [
        'Trabalho de uma força ($\\tau = F \\cdot d \\cdot \\cos\\theta$), potência mecânica e rendimento',
        'Energia cinética, potencial gravitacional/elástica e conservação de energia mecânica',
        'Impulso, quantidade de movimento e colisões elásticas/inelásticas',
        'Termometria, dilatação térmica e calorimetria ($Q = m c \\Delta T$ e $Q = m L$)',
        'Propagação de calor (condução, convecção e irradiação) e gases ideais ($PV = nRT$)',
        '1ª e 2ª Leis da Termodinâmica, máquinas térmicas e Ciclo de Carnot',
      ],
      keyConcepts: 'Calor sensível: $Q = m c \\Delta T$; calor latente: $Q = m L$. Conservação: $E_{m,i} = E_{m,f}$ em sistemas conservativos.',
      estimatedHours: 14,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Boaro+Energia+Mecanica+Calorimetria+Termodinamica+ENEM',
      studyStatus: 'nao_iniciado',
    },
    {
      id: 'enem-t-13',
      orderIndex: 13,
      stage: 2,
      area: 'Linguagens',
      title: 'Variação Linguística, Literatura Brasileira (Modernismo) e Artes',
      incidence: 'Alta',
      prerequisites: ['Interpretação Textual e Funções da Linguagem'],
      detailedSubtopics: [
        'Variação linguística (regional, social, histórica, situacional) e combate ao preconceito linguístico',
        'Escolas literárias chave: Barroco, Romantismo, Realismo (Machado de Assis) e Naturalismo',
        'Vanguardas Europeias e Semana de Arte Moderna de 1922 (1ª, 2ª e 3ª gerações modernistas)',
        'Literatura contemporânea, poesia concreta, tropicalismo e arte engajada',
        'Corpo, cultura digital, patrimônio cultural e língua estrangeira (Inglês/Espanhol)',
      ],
      keyConcepts: 'Toda variedade linguística é funcional em seu contexto; norma-padrão não anula a legitimidade das variações.',
      estimatedHours: 10,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Literatura+Brasileira+Modernismo+Variacao+Linguistica+ENEM',
      studyStatus: 'nao_iniciado',
    },
    {
      id: 'enem-t-14',
      orderIndex: 14,
      stage: 2,
      area: 'Humanas',
      title: 'Brasil Império, República, Era Vargas, Ditadura e Geopolítica',
      incidence: 'Muito Alta',
      prerequisites: ['Brasil Colônia e Cartografia'],
      detailedSubtopics: [
        'Independência, 1º e 2º Reinados, economia cafeeira, abolição e imigração',
        'República Velha (coronelismo, café com leite, revoltas sociais) e Revolução de 1930',
        'Era Vargas (trabalhismo, CLT, Estado Novo), Juscelino Kubitschek e Regime Militar (1964–1985)',
        'Redemocratização, Constituição de 1988 e cidadania contemporânea',
        'Globalização, blocos econômicos, Guerra Fria, nova ordem mundial e agronegócio/industrialização',
      ],
      keyConcepts: 'Era Vargas equilibrou concessões trabalhistas (CLT) com controle sindical/autoritário no Estado Novo.',
      estimatedHours: 14,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Parabola+Era+Vargas+Republica+Ditadura+Geopolitica+ENEM',
      studyStatus: 'em_estudo',
      linkedLessonId: 'enem-hum-vargas',
    },
    {
      id: 'enem-t-15',
      orderIndex: 15,
      stage: 2,
      area: 'Redação',
      title: 'Repertório Sociocultural Produtivo (C2) e Projeto Argumentativo (C3)',
      incidence: 'Muito Alta',
      prerequisites: ['Estrutura Dissertativo-Argumentativa'],
      detailedSubtopics: [
        'Repertórios coringa legitimados por eixo (Saúde, Educação, Tecnologia, Meio Ambiente, Cultura, Trabalho)',
        'Como tornar o repertório PERTINENTE e PRODUTIVO (conectado diretamente à tese)',
        'Construção de relações causa-consequência sólidas sem lacunas argumentativas',
        'Uso estratégico de Constituição Federal de 1988, filósofos, sociólogos e dados históricos',
      ],
      keyConcepts: 'Repertório produtivo precisa de 3 requisitos: Legitimado (área do conhecimento) + Pertinente ao tema + Articulado à discussão.',
      estimatedHours: 8,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Redacao+ENEM+Competencia+2+e+3+Repertorio+Produtivo+Argumentacao',
      studyStatus: 'nao_iniciado',
    },

    // =========================================================================
    // ETAPA 3 — APROFUNDAMENTO MEDICINA & EXATAS (16..23)
    // =========================================================================
    {
      id: 'enem-t-16',
      orderIndex: 16,
      stage: 3,
      area: 'Matemática',
      title: 'Geometria Espacial, Trigonometria no Triângulo e Ciclo Trigonométrico',
      incidence: 'Muito Alta',
      prerequisites: ['Geometria Plana e Funções'],
      detailedSubtopics: [
        'Projeções ortogonais e visão espacial (vistas frontal, lateral e superior)',
        'Prismas, cilindros, pirâmides, cones e esferas: área superficial e volume',
        'Tronco de cone/pirâmide e razão de semelhança entre volumes ($k^3$)',
        'Trigonometria no triângulo retângulo ($\\sin, \\cos, \\tan$), Lei dos Senos e Lei dos Cossenos',
        'Funções trigonométricas periódicas ($f(x) = a + b\\sin(cx + d)$): amplitude e período',
      ],
      keyConcepts: 'Cilindro: $V = \\pi R^2 h$. Cone/Pirâmide: $V = \\frac{1}{3} A_b h$. Esfera: $V = \\frac{4}{3}\\pi R^3$. Período: $T = \\frac{2\\pi}{|c|}$.',
      estimatedHours: 16,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Ferreto+Geometria+Espacial+Volumes+Trigonometria+ENEM',
      studyStatus: 'nao_iniciado',
      linkedLessonId: 'enem-mat-geometria',
    },
    {
      id: 'enem-t-17',
      orderIndex: 17,
      stage: 3,
      area: 'Matemática',
      title: 'Estatística, Análise Combinatória e Probabilidade',
      incidence: 'Muito Alta',
      prerequisites: ['Aritmética, Razão, Proporção e Porcentagem'],
      detailedSubtopics: [
        'Estatística descritiva: média aritmética/ponderada, mediana, moda, variância e desvio padrão',
        'Princípio Fundamental da Contagem (PFC), fatorial e permutação (simples, com repetição, circular)',
        'Arranjo vs. Combinação simples ($C_{n,p} = \\frac{n!}{p!(n-p)!}$)',
        'Probabilidade clássica, união/interseção de eventos, eventos independentes e probabilidade condicional',
        'Probabilidade binomial aplicada a testes diagnósticos e genética',
      ],
      keyConcepts: 'Ordem importa → Arranjo/Permutação; Ordem NÃO importa → Combinação. Probabilidade condicional: $P(A|B) = \\frac{P(A \\cap B)}{P(B)}$.',
      estimatedHours: 14,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Sandro+Curio+Analise+Combinatoria+Probabilidade+Estatistica+ENEM',
      studyStatus: 'nao_iniciado',
      linkedLessonId: 'enem-mat-probabilidade',
    },
    {
      id: 'enem-t-18',
      orderIndex: 18,
      stage: 3,
      area: 'Biologia',
      title: 'Genética Mendeliana, Genética Molecular, Evolução e Biotecnologia',
      incidence: 'Muito Alta',
      prerequisites: ['Citologia, Mitose e Meiose'],
      detailedSubtopics: [
        '1ª e 2ª Leis de Mendel, heredogramas, polialelia (sistema ABO/Rh) e herança ligada ao sexo',
        'Dogma central: replicação do DNA, transcrição (RNAm), splicing e tradução proteica',
        'Mutações gênicas/cromossômicas e código genético universal/degenerado',
        'Biotecnologia: DNA recombinante, transgênicos, PCR, eletroforese, CRISPR e vacinas de mRNA',
        'Evolução: Darwin, Lamarck, Neodarwinismo, seleção natural, especiação e cladogramas',
      ],
      keyConcepts: 'DNA → (Transcrição) → RNAm → (Tradução) → Proteína. Vacina gera imunização ATIVA (memória); soro gera imunização PASSIVA.',
      estimatedHours: 15,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Paulo+Jubilut+Genetica+Biotecnologia+Evolucao+ENEM',
      studyStatus: 'em_estudo',
      linkedLessonId: 'enem-bio-genetica',
    },
    {
      id: 'enem-t-19',
      orderIndex: 19,
      stage: 3,
      area: 'Química',
      title: 'Cinética, Equilíbrio Químico, pH/Tampão e Eletroquímica',
      incidence: 'Muito Alta',
      prerequisites: ['Estequiometria, Soluções e Termoquímica'],
      detailedSubtopics: [
        'Cinética química: fatores que alteram velocidade (temperatura, superfície, concentração, catalisador)',
        'Equilíbrio químico ($K_c, K_p$) e Princípio de Le Chatelier (deslocamento do equilíbrio)',
        'Equilíbrio iônico: $pH = -\\log[H^+]$, $pOH$, hidrólise salina e solução tampão no sangue',
        'Oxirredução (NOx), pilhas galvânicas (ânodo oxida / cátodo reduz) e cálculo de $\\Delta E^\\circ$',
        'Eletrólise ígnea e aquosa, corrosão, galvanização e proteção catódica (metal de sacrifício)',
      ],
      keyConcepts: 'Pilha: espontânea ($\\Delta E^\\circ = E_{red,cat} - E_{red,an} > 0$). Catalisador reduz energia de ativação sem alterar $\\Delta H$.',
      estimatedHours: 16,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Equilibrio+Quimico+pH+Eletroquimica+Pilhas+ENEM',
      studyStatus: 'nao_iniciado',
      linkedLessonId: 'enem-qui-eletroquimica',
    },
    {
      id: 'enem-t-20',
      orderIndex: 20,
      stage: 3,
      area: 'Química',
      title: 'Química Orgânica: Cadeias, Funções Orgânicas e Isomeria',
      incidence: 'Muito Alta',
      prerequisites: ['Ligações Químicas, Polaridade e Forças Intermoleculares'],
      detailedSubtopics: [
        'Classificação de carbonos e cadeias carbônicas, hibridização ($sp^3, sp^2, sp$) e nomenclatura IUPAC',
        'Identificação de funções orgânicas (álcool, fenol, aldeído, cetona, ácido carboxílico, éster, éter, amina, amida)',
        'Propriedades físicas de compostos orgânicos (solubilidade em água/gordura e ponto de ebulição)',
        'Isomeria plana (cadeia, posição, função, metameria, tautomeria)',
        'Isomeria espacial: geométrica (cis-trans) e óptica (carbono quiral e enantiômeros em fármacos)',
      ],
      keyConcepts: 'Carbono quiral possui 4 ligantes distintos (atividade óptica). Grupo $-OH$ ligado a anel aromático é Fenol (caráter ácido).',
      estimatedHours: 14,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Gabriel+Cabral+Funcoes+Organicas+Isomeria+ENEM',
      studyStatus: 'nao_iniciado',
      linkedLessonId: 'enem-qui-organica',
    },
    {
      id: 'enem-t-21',
      orderIndex: 21,
      stage: 3,
      area: 'Física',
      title: 'Eletrodinâmica, Circuitos Elétricos, Ondulatória e Óptica',
      incidence: 'Muito Alta',
      prerequisites: ['Grandezas Físicas, Trabalho e Energia'],
      detailedSubtopics: [
        'Corrente elétrica, 1ª e 2ª Leis de Ohm ($U = R \\cdot i$, $R = \\rho L/A$) e potência elétrica',
        'Consumo em kWh, associação de resistores em série/paralelo, curto-circuito e geradores',
        'Ondulatória: equação fundamental ($v = \\lambda f$), ondas mecânicas vs. eletromagnéticas',
        'Fenômenos ondulatórios: reflexão, refração, difração, interferência, ressonância, polarização e efeito Doppler',
        'Acústica (altura, intensidade, timbre) e Óptica geométrica (espelhos, lentes e defeitos da visão)',
      ],
      keyConcepts: '$U = R \\cdot i$, $P = U \\cdot i = R i^2 = \\frac{U^2}{R}$, $E = P \\cdot \\Delta t$. Ondas: $v = \\lambda \\cdot f$.',
      estimatedHours: 16,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Boaro+Eletrodinamica+Ondulatoria+Optica+ENEM',
      studyStatus: 'em_estudo',
      linkedLessonId: 'enem-fis-eletrodinamica',
    },
    {
      id: 'enem-t-22',
      orderIndex: 22,
      stage: 3,
      area: 'Humanas',
      title: 'Filosofia Antiga/Moderna e Sociologia Clássica & Contemporânea',
      incidence: 'Alta',
      prerequisites: ['Interpretação Textual e Contexto Histórico'],
      detailedSubtopics: [
        'Filosofia Antiga: Sócrates (maiêutica), Platão (mundo das ideias) e Aristóteles (ética e política)',
        'Filosofia Moderna: Racionalismo (Descartes), Empirismo (Locke/Hume), Contratualistas e Kant',
        'Sociologia Clássica: Émile Durkheim (fato social), Max Weber (ação social) e Karl Marx (mais-valia/classes)',
        'Sociologia Contemporânea: Zygmunt Bauman, Pierre Bourdieu (habitus), Foucault (biopoder) e Hannah Arendt',
        'Indústria cultural (Escola de Frankfurt), movimentos sociais, democracia e direitos humanos',
      ],
      keyConcepts: 'Durkheim: fato social (coerção, exterioridade, generalidade). Weber: sentido da ação social. Marx: luta de classes e trabalho.',
      estimatedHours: 12,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Parabola+Filosofia+Sociologia+Durkheim+Weber+Marx+Kant+ENEM',
      studyStatus: 'nao_iniciado',
    },
    {
      id: 'enem-t-23',
      orderIndex: 23,
      stage: 3,
      area: 'Linguagens',
      title: 'Coesão Textual, Semântica, Intertextualidade e Norma-Padrão',
      incidence: 'Alta',
      prerequisites: ['Interpretação Textual e Variação Linguística'],
      detailedSubtopics: [
        'Operadores argumentativos e conectivos (adição, oposição, causa, consequência, conclusão)',
        'Coesão referencial (pronomes, anáfora, catáfora, elipse) e coesão sequencial',
        'Intertextualidade: paródia, paráfrase, alusão e citação',
        'Concordância verbal/nominal, regência, crase e pontuação aplicadas à Redação (C1 e C4)',
      ],
      keyConcepts: 'Conectivos interparágrafos obrigatórios (C4): "Em primeiro lugar", "Ademais", "Entretanto", "Portanto".',
      estimatedHours: 8,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Noslen+Coesao+Coerencia+Operadores+Argumentativos+Crase+ENEM',
      studyStatus: 'nao_iniciado',
    },

    // =========================================================================
    // ETAPA 4 — ALTA PERFORMANCE & SÍNTESE FINAL (24..28)
    // =========================================================================
    {
      id: 'enem-t-24',
      orderIndex: 24,
      stage: 4,
      area: 'Biologia',
      title: 'Fisiologia Humana, Imunologia, Microbiologia e Doenças',
      incidence: 'Muito Alta',
      prerequisites: ['Citologia, Metabolismo e Genética Molecular'],
      detailedSubtopics: [
        'Sistemas digestório, respiratório, circulatório (coração/hematose) e excretor (néfron e ADH)',
        'Sistema nervoso (impulso nervoso/sinapses) e endócrino (insulina, glucagon, adrenalina, tireoide)',
        'Sistema imunológico: imunidade inata e adaptativa, linfócitos B/T, vacinas e soros',
        'Doenças virais (dengue, HIV, HPV), bacterianas (tuberculose, leptospirose) e protozooses (malária, Chagas)',
        'Verminoses (esquistossomose, teníase/cisticercose, ascaridíase): vetores, profilaxia e saneamento',
      ],
      keyConcepts: 'Insulina reduz glicemia (captação celular); Glucagon eleva glicemia (glicogenólise). ADH aumenta reabsorção de água no néfron.',
      estimatedHours: 14,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Paulo+Jubilut+Fisiologia+Humana+Imunologia+Doencas+ENEM',
      studyStatus: 'nao_iniciado',
      linkedLessonId: 'enem-bio-fisiologia',
    },
    {
      id: 'enem-t-25',
      orderIndex: 25,
      stage: 4,
      area: 'Química',
      title: 'Reações Orgânicas, Polímeros, Radioatividade e Química Ambiental',
      incidence: 'Alta',
      prerequisites: ['Química Orgânica (Funções e Isomeria) e Equilíbrio'],
      detailedSubtopics: [
        'Reações de esterificação, hidrólise, saponificação (sabões e micelas) e transesterificação (biodiesel)',
        'Reações de adição, substituição, eliminação e oxidação de álcoois/alcenos',
        'Polímeros de adição, condensação, biodegradáveis e reciclagem',
        'Radioatividade: emissões alfa, beta e gama, fissão/fusão nuclear e tempo de meia-vida',
        'Tratamento de água (ETA) e esgoto (ETE), biodigestores e matriz energética limpa',
      ],
      keyConcepts: 'Saponificação: triglicerídeo + base forte → sabão (anfifílico: cabeça polar + cauda apolar) + glicerol.',
      estimatedHours: 12,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Reacoes+Organicas+Saponificacao+Esterificacao+Radioatividade+ENEM',
      studyStatus: 'nao_iniciado',
    },
    {
      id: 'enem-t-26',
      orderIndex: 26,
      stage: 4,
      area: 'Física',
      title: 'Hidrostática, Eletromagnetismo, Indução e Física Moderna',
      incidence: 'Alta',
      prerequisites: ['Dinâmica, Energia e Eletrodinâmica'],
      detailedSubtopics: [
        'Hidrostática: densidade, pressão ($P = F/A$), Teorema de Stevin, Pascal (prensa) e Empuxo ($E = d V g$)',
        'Campo magnético, força magnética em cargas e fios e regra da mão direita',
        'Indução eletromagnética (Leis de Faraday-Lenz), geradores e transformadores ($\\frac{U_1}{U_2} = \\frac{N_1}{N_2}$)',
        'Física Moderna: efeito fotoelétrico ($E = h f$), quantização da energia e radiações ionizantes',
      ],
      keyConcepts: 'Empuxo: $E = d_{liq} \\cdot V_{sub} \\cdot g$. Transformador só funciona em corrente alternada (CA): $\\frac{U_1}{U_2} = \\frac{N_1}{N_2}$.',
      estimatedHours: 12,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Boaro+Hidrostatica+Empuxo+Eletromagnetismo+Faraday+ENEM',
      studyStatus: 'nao_iniciado',
      linkedLessonId: 'enem-fis-ondulatoria',
    },
    {
      id: 'enem-t-27',
      orderIndex: 27,
      stage: 4,
      area: 'Humanas',
      title: 'Urbanização, Demografia, Questão Agrária e Direitos Humanos',
      incidence: 'Alta',
      prerequisites: ['Geografia Física, Geopolítica e Sociologia'],
      detailedSubtopics: [
        'Transição demográfica, envelhecimento populacional, bônus demográfico e migrações contemporâneas',
        'Urbanização brasileira, segregação socioespacial, gentrificação e mobilidade urbana',
        'Questão agrária, reforma agrária, agricultura familiar vs. agronegócio e demarcação indígena/quilombola',
        'Desigualdade social, racismo estrutural, trabalho precarizado (uberização) e políticas públicas',
      ],
      keyConcepts: 'Transição demográfica: queda da mortalidade seguida de queda da natalidade → alargamento do topo da pirâmide etária.',
      estimatedHours: 10,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Urbanizacao+Demografia+Questao+Agraria+Direitos+Humanos+ENEM',
      studyStatus: 'nao_iniciado',
    },
    {
      id: 'enem-t-28',
      orderIndex: 28,
      stage: 4,
      area: 'Redação',
      title: 'Proposta de Intervenção Completa (C5 · 5 Elementos) & Revisão Final',
      incidence: 'Muito Alta',
      prerequisites: ['Estrutura Dissertativa e Repertório/Argumentação'],
      detailedSubtopics: [
        'Os 5 elementos obrigatórios da Competência 5: Agente, Ação, Meio/Modo, Finalidade e Detalhamento',
        'Como escolher agentes válidos e articulados aos problemas de D1 e D2',
        'Detalhamento seguro (explicação do agente, exemplificação do meio ou desdobramento do efeito)',
        'Revisão de tempo (rascunho + folha definitiva em 75 min) e checklist final pré-entrega',
      ],
      keyConcepts: 'C5 = 200 pts exige: Agente + Ação concreta + Meio/Modo ("por meio de...") + Finalidade ("a fim de...") + Detalhamento.',
      estimatedHours: 8,
      youtubeUrl: 'https://www.youtube.com/results?search_query=Proposta+de+Intervencao+ENEM+5+Elementos+Competencia+5+Nota+1000',
      studyStatus: 'nao_iniciado',
    },
  ];
}

export function sortEnemTopicsInLogicalOrder(topics: EnemLearningTopic[]): EnemLearningTopic[] {
  return [...topics].sort((a, b) => {
    if (a.stage !== b.stage) return a.stage - b.stage;
    return a.orderIndex - b.orderIndex;
  });
}

export function reorderEnemTopic(
  topics: EnemLearningTopic[],
  topicId: string,
  direction: 'up' | 'down',
): EnemLearningTopic[] {
  const ordered = sortEnemTopicsInLogicalOrder(topics);
  const idx = ordered.findIndex((t) => t.id === topicId);
  if (idx === -1) return topics;
  const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (swapIdx < 0 || swapIdx >= ordered.length) return ordered;

  const copy = [...ordered];
  const current = copy[idx];
  const target = copy[swapIdx];
  // Preserve target stage if moving across stage boundary so logical order stays consistent
  copy[idx] = { ...target };
  copy[swapIdx] = { ...current, stage: target.stage };

  return copy.map((item, i) => ({ ...item, orderIndex: i + 1 }));
}

export function generateFlashcardsForEnemTopic(
  topic: EnemLearningTopic,
  todayIso: string,
  existingIds?: Set<string>,
): Flashcard[] {
  const deckName = `ENEM · ${topic.area}`;
  const subList = topic.detailedSubtopics.filter((s) => s.trim().length > 0);
  const firstSub = subList[0] || topic.title;
  const secondSub = subList[1] || subList[0] || topic.title;
  const prereqText = topic.prerequisites.length > 0 ? topic.prerequisites.join(', ') : 'Fundamentos da disciplina';

  const candidates: Flashcard[] = [
    {
      id: `fc-topic-${topic.id}-1`,
      deckName,
      cardType: 'basic',
      frontText: `[ENEM · ${topic.area} · Etapa ${topic.stage}] Quais são os tópicos essenciais e a ideia central de "${topic.title}"?`,
      backText: `${topic.keyConcepts}\n\nSubassuntos-chave:\n• ${subList.slice(0, 4).join('\n• ')}`,
      fsrsStability: 1.5,
      fsrsDifficulty: 4.5,
      reps: 0,
      lapses: 0,
      nextReviewAt: todayIso,
      lastReviewAt: '',
    },
    {
      id: `fc-topic-${topic.id}-2`,
      deckName,
      cardType: 'latex',
      frontText: `[ENEM · ${topic.area}] Qual é a fórmula, lei ou regra-chave indispensável ao resolver questões sobre ${topic.title}?`,
      backText: topic.keyConcepts || `Dominar: ${firstSub}`,
      fsrsStability: 1.5,
      fsrsDifficulty: 4.5,
      reps: 0,
      lapses: 0,
      nextReviewAt: todayIso,
      lastReviewAt: '',
    },
    {
      id: `fc-topic-${topic.id}-3`,
      deckName,
      cardType: 'cloze',
      frontText: `[ENEM · ${topic.area}] Na sequência lógica (Etapa ${topic.stage}), para dominar {{c1::${topic.title}}} é necessário conectar o pré-requisito {{c2::${prereqText}}} aos pontos: {{c3::${secondSub}}}.`,
      backText: `Assunto: ${topic.title} · Pré-requisito: ${prereqText} · Aplicação: ${secondSub}`,
      fsrsStability: 1.5,
      fsrsDifficulty: 4.5,
      reps: 0,
      lapses: 0,
      nextReviewAt: todayIso,
      lastReviewAt: '',
    },
  ];

  if (!existingIds) return candidates;
  return candidates.filter((c) => !existingIds.has(c.id));
}

export function generateFlashcardsForStudiedEnemTopics(
  topics: EnemLearningTopic[],
  todayIso: string,
  existingIds: Set<string>,
): { newCards: Flashcard[]; updatedTopics: EnemLearningTopic[] } {
  const seen = new Set(existingIds);
  const newCards: Flashcard[] = [];

  const updatedTopics = topics.map((topic) => {
    if (topic.studyStatus !== 'estudado') return topic;
    const generated = generateFlashcardsForEnemTopic(topic, todayIso, seen);
    if (generated.length === 0) {
      const expectedIds = [`fc-topic-${topic.id}-1`, `fc-topic-${topic.id}-2`, `fc-topic-${topic.id}-3`];
      const existingForTopic = expectedIds.filter((id) => seen.has(id));
      if (existingForTopic.length > (topic.generatedFlashcardIds?.length || 0)) {
        return { ...topic, generatedFlashcardIds: existingForTopic };
      }
      return topic;
    }
    generated.forEach((c) => {
      seen.add(c.id);
      newCards.push(c);
    });
    const mergedIds = Array.from(
      new Set([...(topic.generatedFlashcardIds || []), ...generated.map((c) => c.id)]),
    );
    return { ...topic, generatedFlashcardIds: mergedIds };
  });

  return { newCards, updatedTopics };
}
