export interface OpenConcursoItem {
  id: string;
  orgao: string;
  cargo: string;
  vagas: string;
  salario: string;
  nivel: 'Médio' | 'Superior' | 'Médio/Superior';
  area: 'Policial' | 'Tribunais' | 'Educação/Adm' | 'Saúde' | 'Fiscal' | 'Prefeituras';
  banca: string;
  status: 'Inscrições Abertas' | 'Edital Publicado' | 'Edital Iminente';
  inscricoesAte: string;
  dataProva: string;
  uf: string;
  editalUrl: string;
  materiasChave: string[];
}

export interface ConcursoQuestion {
  id: string;
  banca: string;
  subject: string;
  topic: string;
  format: 'multipla' | 'certo_errado';
  statement: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface ConcursoStudyModule {
  id: string;
  subject: string;
  title: string;
  weightLabel: string;
  bancasFoco: string;
  diagramId: string;
  youtubeTitle: string;
  youtubeChannel: string;
  youtubeUrl: string;
  durationLabel: string;
  summaryPoints: string[];
  keyLawOrFormula: string;
  bancaTrapAlert: string;
  questions: ConcursoQuestion[];
}

export interface ConcursoScheduleWeek {
  id: string;
  weekLabel: string;
  phase: string;
  focusTitle: string;
  hoursTarget: number;
  tasks: Array<{
    id: string;
    day: string;
    subject: string;
    activity: string;
    moduleId?: string;
    durationMin: number;
  }>;
}

export interface ConcursoSimuladoPack {
  id: string;
  title: string;
  subtitle: string;
  bancaStyle: string;
  durationMin: number;
  cebraspePenalty: boolean;
  questions: ConcursoQuestion[];
}

export const OPEN_CONCURSOS_CATALOG: OpenConcursoItem[] = [
  {
    id: 'open-pmsp-2027',
    orgao: 'Polícia Militar de São Paulo (PM SP)',
    cargo: 'Aluno-Soldado PM 2ª Classe',
    vagas: '2.000 vagas imediatas',
    salario: 'R$ 5.482,51',
    nivel: 'Médio',
    area: 'Policial',
    banca: 'Vunesp',
    status: 'Inscrições Abertas',
    inscricoesAte: '07/01/2027',
    dataProva: '2027-02-28',
    uf: 'SP',
    editalUrl: 'https://www.vunesp.com.br/',
    materiasChave: ['Língua Portuguesa', 'Matemática', 'Conhecimentos Gerais', 'Informática', 'Administração Pública'],
  },
  {
    id: 'open-iff-2027',
    orgao: 'Instituto Federal Fluminense (IFFluminense)',
    cargo: 'Técnico-Administrativo em Educação (TAE)',
    vagas: '91 vagas imediatas',
    salario: 'Até R$ 5.215,39 + benefícios',
    nivel: 'Médio/Superior',
    area: 'Educação/Adm',
    banca: 'Instituto AOCP',
    status: 'Inscrições Abertas',
    inscricoesAte: '18/01/2027',
    dataProva: '2027-03-14',
    uf: 'RJ',
    editalUrl: 'https://www.institutoaocp.org.br/',
    materiasChave: ['Português', 'Raciocínio Lógico', 'Informática', 'Legislação (Lei 8.112/90)', 'Conhecimentos Específicos'],
  },
  {
    id: 'open-msaude-2026',
    orgao: 'Ministério da Saúde (Federal)',
    cargo: 'Técnico Administrativo, Analista de Dados e Gestor',
    vagas: '759 vagas + CR',
    salario: 'Até R$ 8.300,00',
    nivel: 'Médio/Superior',
    area: 'Saúde',
    banca: 'Instituto Avalia',
    status: 'Inscrições Abertas',
    inscricoesAte: '21/12/2026',
    dataProva: '2027-01-17',
    uf: 'Nacional / DF',
    editalUrl: 'https://www.avalia.org.br/',
    materiasChave: ['Português', 'SUS & Políticas de Saúde', 'Ética no Serviço Público', 'Informática', 'Gestão Pública'],
  },
  {
    id: 'open-dpern-2027',
    orgao: 'Defensoria Pública do RN (DPE RN)',
    cargo: 'Analista e Técnico da Defensoria',
    vagas: 'Vagas + Cadastro Reserva',
    salario: 'Até R$ 9.850,00',
    nivel: 'Superior',
    area: 'Tribunais',
    banca: 'Cebraspe',
    status: 'Inscrições Abertas',
    inscricoesAte: '13/01/2027',
    dataProva: '2027-03-07',
    uf: 'RN',
    editalUrl: 'https://www.cebraspe.org.br/',
    materiasChave: ['Português', 'Direito Constitucional', 'Direito Administrativo', 'Direito Penal/Processo', 'Raciocínio Lógico'],
  },
  {
    id: 'open-seappe-2027',
    orgao: 'SEAP Pernambuco (Polícia Penal PE)',
    cargo: 'Policial Penal',
    vagas: '700 vagas',
    salario: 'R$ 5.700,00+',
    nivel: 'Médio/Superior',
    area: 'Policial',
    banca: 'Cebraspe',
    status: 'Inscrições Abertas',
    inscricoesAte: '15/01/2027',
    dataProva: '2027-03-21',
    uf: 'PE',
    editalUrl: 'https://www.cebraspe.org.br/',
    materiasChave: ['Português', 'Direito Constitucional', 'Direito Penal', 'Direito Administrativo', 'Informática', 'LEP'],
  },
  {
    id: 'open-trt23-2027',
    orgao: 'TRT 23ª Região (Mato Grosso)',
    cargo: 'Analista Judiciário e Técnico Judiciário',
    vagas: 'Cadastro Reserva (alta nomeação)',
    salario: 'Até R$ 16.040,88',
    nivel: 'Superior',
    area: 'Tribunais',
    banca: 'FCC',
    status: 'Edital Publicado',
    inscricoesAte: '12/02/2027',
    dataProva: '2027-04-11',
    uf: 'MT',
    editalUrl: 'https://www.concursosfcc.com.br/',
    materiasChave: ['Português', 'Direito Constitucional', 'Direito Administrativo', 'Direito do Trabalho', 'Raciocínio Lógico'],
  },
  {
    id: 'open-cofen-2027',
    orgao: 'Conselho Federal / Regional de Enfermagem (Cofen / Coren)',
    cargo: 'Analista Administrativo, TI e Técnico',
    vagas: 'Vagas imediatas + CR',
    salario: 'Até R$ 18.000,00',
    nivel: 'Médio/Superior',
    area: 'Saúde',
    banca: 'Quadrix / Vunesp',
    status: 'Inscrições Abertas',
    inscricoesAte: '20/01/2027',
    dataProva: '2027-03-14',
    uf: 'Nacional / SP',
    editalUrl: 'https://www.pciconcursos.com.br/',
    materiasChave: ['Português', 'Direito Administrativo', 'Informática', 'Raciocínio Lógico', 'Ética e Legislação'],
  },
  {
    id: 'open-jandira-2027',
    orgao: 'Prefeitura de Jandira (SP)',
    cargo: 'Agente Administrativo, Saúde, Educação e TI',
    vagas: '308 vagas',
    salario: 'R$ 1.621,00 a R$ 6.812,14',
    nivel: 'Médio/Superior',
    area: 'Prefeituras',
    banca: 'Vunesp',
    status: 'Inscrições Abertas',
    inscricoesAte: '04/01/2027',
    dataProva: '2027-02-14',
    uf: 'SP',
    editalUrl: 'https://www.vunesp.com.br/',
    materiasChave: ['Português', 'Matemática', 'Informática', 'Atualidades', 'Conhecimentos Específicos'],
  },
  {
    id: 'open-rfb-2027',
    orgao: 'Receita Federal do Brasil (RFB)',
    cargo: 'Auditor-Fiscal e Analista-Tributário',
    vagas: '146 vagas (banca FGV contratada)',
    salario: 'R$ 24.000,00+',
    nivel: 'Superior',
    area: 'Fiscal',
    banca: 'FGV',
    status: 'Edital Iminente',
    inscricoesAte: 'Previsto Jan/2027',
    dataProva: '2027-05-23',
    uf: 'Nacional',
    editalUrl: 'https://conhecimento.fgv.br/',
    materiasChave: ['Português FGV', 'Direito Tributário', 'Direito Constitucional', 'Direito Administrativo', 'Contabilidade', 'RLM'],
  },
];

export const CONCURSO_STUDY_MODULES: ConcursoStudyModule[] = [
  {
    id: 'conc-mod-portugues',
    subject: 'Língua Portuguesa',
    title: 'Interpretação, Crase, Regência, Concordância & Reescrita de Frases',
    weightLabel: '25% a 30% da prova',
    bancasFoco: 'Vunesp · Cebraspe · FGV · FCC',
    diagramId: 'conc-crase-fluxo',
    youtubeTitle: 'Português Completo para Concursos — Crase, Regência e Concordância sem Decoreba',
    youtubeChannel: 'Prof. Noslen & Prof. Elias Santana',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Elias+Santana+Portugues+Concursos+Crase+Regencia+Concordancia',
    durationLabel: '48 min',
    summaryPoints: [
      'Crase obrigatória: fusão da preposição "a" + artigo "a(s)" antes de palavra feminina determinada (macete: troque por masculina — se der "ao", tem crase!). Obrigatória também em horas exatas ("às 14h") e locuções adverbiais femininas ("às vezes", "à medida que").',
      'Crase PROIBIDA: antes de verbo ("a partir"), palavra masculina ("a pé"), pronome pessoal/tratamento (exceto senhora/senhorita/dona), palavras repetidas ("cara a cara") e "a" no singular antes de plural ("a pessoas").',
      'Concordância Verbal: sujeito composto anteposto vai ao plural; verbo "haver" no sentido de existir é IMPESSOAL (fica na 3ª pessoa do singular: "Houve muitos erros"). "Fazer" indicando tempo decorrido também é impessoal ("Faz dois anos").',
      'Voz Passiva Sintética ("Vendem-se casas" = Casas são vendidas): verbo transitivo direto + "se" (partícula apassivadora) concorda com o sujeito paciente. Com verbo transitivo indireto ("Precisa-se de técnicos"), "se" é índice de indeterminação e o verbo fica SEMPRE no singular.',
    ],
    keyLawOrFormula: 'Haver (existir) = SINGULAR | "VTD + se" concorda com o sujeito | "VTI + se" fica SEMPRE no singular | Troque feminino por masculino: se virar "AO", usa-se crase (À).',
    bancaTrapAlert: 'Pegadinha clássica de Vunesp/FCC/Cebraspe: "Assiste-se a filmes" (correto, singular, VTI) vs. "Alugam-se salas" (correto, plural, VTD). Nunca use crase antes de "a partir de" ou "a prazo"!',
    questions: [
      {
        id: 'qc-port-1',
        banca: 'Estilo Vunesp / FCC',
        subject: 'Língua Portuguesa',
        topic: 'Emprego do Sinal Indicativo de Crase',
        format: 'multipla',
        statement: 'Assinale a alternativa em que o emprego do sinal indicativo de crase está INTEGRALMENTE de acordo com a norma-padrão:',
        options: [
          'Os candidatos chegaram à tempo de entregar os documentos à banca examinadora.',
          'A partir das 14h, os servidores passaram à atender os cidadãos frente à frente.',
          'O edital refere-se à obrigatoriedade de comparecimento às 8h, com acesso restrito à pessoas autorizadas.',
          'O órgão comunicou à diretoria que a entrega dos relatórios ocorrerá às 15h, conforme previsto à época.',
          'O servidor dedicou-se à estudar legislação específica voltada à concursos federais.',
        ],
        correctIndex: 3,
        explanation: 'Na alternativa D: "comunicou à diretoria" (VTD/VTDI + feminina), "às 15h" (hora exata) e "à época" (locução adverbial feminina) estão 100% corretas. Em A ("tempo" é masc.), B ("atender" é verbo; "frente a frente" é repetida), C ("à pessoas" = singular antes de plural) e E ("estudar" é verbo; "concursos" é masc.) há erros.',
      },
      {
        id: 'qc-port-2',
        banca: 'Estilo Cebraspe',
        subject: 'Língua Portuguesa',
        topic: 'Concordância Verbal — Verbo Haver e Partícula SE',
        format: 'certo_errado',
        statement: 'Julgue o item a seguir: Na frase "Houveram diversas retificações no edital, motivo pelo qual precisam-se de novos fiscais", a concordância verbal respeita integralmente a norma culta da Língua Portuguesa.',
        options: ['CERTO', 'ERRADO'],
        correctIndex: 1,
        explanation: 'ERRADO. Dois erros graves: (1) "Haver" no sentido de existir é impessoal e deve ficar no singular ("Houve diversas retificações"); (2) "Precisar de" é VTI com índice de indeterminação do sujeito ("se"), devendo ficar obrigatoriamente no singular ("precisa-se de novos fiscais").',
      },
      {
        id: 'qc-port-3',
        banca: 'Estilo FGV',
        subject: 'Língua Portuguesa',
        topic: 'Coesão e Valor Semântico de Conectivos',
        format: 'multipla',
        statement: 'No período "Conquanto o prazo fosse exíguo, a comissão concluiu a auditoria com rigor técnico", o conectivo destacado pode ser substituído, sem alteração de sentido, por:',
        options: ['Portanto', 'Porquanto', 'Embora', 'Contudo', 'À medida que'],
        correctIndex: 2,
        explanation: '"Conquanto" é uma conjunção subordinativa CONCESSIVA, equivalente a "embora", "ainda que", "mesmo que" (Alternativa C). Atenção à pegadinha FGV: "Porquanto" significa "porque" (causal/explicativa)!',
      },
    ],
  },
  {
    id: 'conc-mod-constitucional',
    subject: 'Direito Constitucional',
    title: 'Direitos Fundamentais (Art. 5º), Remédios Constitucionais & Adm. Pública (Art. 37)',
    weightLabel: '15% a 20% da prova',
    bancasFoco: 'Cebraspe · FCC · FGV · Vunesp',
    diagramId: 'conc-const-limpe',
    youtubeTitle: 'Direito Constitucional para Concursos — Art. 5º e Art. 37 (LIMPE) na Prática',
    youtubeChannel: 'Estratégia Concursos / Prof. Nelma Fontana',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Direito+Constitucional+Concursos+Art+5+Art+37+LIMPE',
    durationLabel: '50 min',
    summaryPoints: [
      'Art. 5º da CF/88: Inviolabilidade do domicílio — ninguém pode entrar sem consentimento, SALVO: (a) flagrante delito, (b) desastre, (c) prestar socorro (qualquer hora do dia ou noite); ou (d) determinação judicial, SOMENTE DURANTE O DIA!',
      'Remédios Constitucionais: Habeas Corpus (liberdade de locomoção, gratuito), Habeas Data (acesso/retificação de dados pessoais, gratuito), Mandado de Segurança (direito líquido e certo não amparado por HC/HD), Mandado de Injunção (omissão legislativa), Ação Popular (qualquer CIDADÃO com título de eleitor, anular ato lesivo ao patrimônio público).',
      'Art. 37 — Princípios Expressos (L-I-M-P-E): Legalidade (servidor só faz o que a lei autoriza), Impessoalidade (vedada promoção pessoal em publicidade oficial), Moralidade, Publicidade (regra geral, salvo sigilo imprescindível) e Eficiência (inserido pela EC 19/1998).',
      'Acumulação de cargos (Art. 37, XVI): regra é PROIBIDA. Exceções com compatibilidade de horários: 2 de professor; 1 de professor + 1 técnico/científico; 2 privativos de profissionais de saúde com profissões regulamentadas.',
    ],
    keyLawOrFormula: 'Art. 37 CF/88 = LIMPE (Legalidade, Impessoalidade, Moralidade, Publicidade, Eficiência) | Validade de concurso: até 2 anos, prorrogável 1 vez por igual período.',
    bancaTrapAlert: 'Pegadinha campeã: Mandado de Segurança NÃO exige prévia via administrativa, mas HABEAS DATA exige prova da recusa administrativa prévia! E na casa, ordem judicial SÓ vale durante o DIA.',
    questions: [
      {
        id: 'qc-const-1',
        banca: 'Estilo Cebraspe',
        subject: 'Direito Constitucional',
        topic: 'Inviolabilidade de Domicílio (Art. 5º, XI)',
        format: 'certo_errado',
        statement: 'Julgue o item: Em cumprimento de mandado judicial de busca e apreensão devidamente fundamentado, a autoridade policial poderá ingressar na residência do investigado durante o período noturno, mesmo sem o consentimento do morador.',
        options: ['CERTO', 'ERRADO'],
        correctIndex: 1,
        explanation: 'ERRADO. Segundo o Art. 5º, XI, da CF/88, por determinação judicial o ingresso sem consentimento só pode ocorrer DURANTE O DIA. À noite, somente em caso de flagrante delito, desastre ou para prestar socorro.',
      },
      {
        id: 'qc-const-2',
        banca: 'Estilo FCC / Vunesp',
        subject: 'Direito Constitucional',
        topic: 'Acumulação Remunerada de Cargos (Art. 37, XVI)',
        format: 'multipla',
        statement: 'Havendo compatibilidade de horários e observado o teto constitucional, a Constituição Federal de 1988 PERMITE a acumulação remunerada de:',
        options: [
          'Dois cargos públicos puramente administrativos de nível médio.',
          'Um cargo de técnico administrativo de nível médio e um cargo de professor.',
          'Dois cargos privativos de profissionais de saúde com profissões regulamentadas.',
          'Três cargos de professor em redes públicas distintas.',
          'Um cargo de policial penal e um cargo de analista judiciário.',
        ],
        correctIndex: 2,
        explanation: 'O Art. 37, XVI da CF/88 permite apenas: (a) 2 de professor; (b) 1 de professor + 1 técnico ou científico; (c) 2 privativos de profissionais de saúde com profissões regulamentadas (Alternativa C).',
      },
      {
        id: 'qc-const-3',
        banca: 'Estilo FGV',
        subject: 'Direito Constitucional',
        topic: 'Remédios Constitucionais',
        format: 'multipla',
        statement: 'Para anular ato lesivo ao patrimônio público, à moralidade administrativa ou ao meio ambiente, o remédio constitucional que pode ser proposto por qualquer cidadão (em pleno gozo dos direitos políticos) é:',
        options: ['Habeas Data', 'Mandado de Injunção', 'Ação Popular', 'Habeas Corpus', 'Mandado de Segurança Coletivo'],
        correctIndex: 2,
        explanation: 'A Ação Popular (Art. 5º, LXXIII) tem legitimidade ativa exclusiva do CIDADÃO (eleitor), ficando o autor, salvo comprovada má-fé, isento de custas judiciais e do ônus da sucumbência (Alternativa C).',
      },
    ],
  },
  {
    id: 'conc-mod-administrativo',
    subject: 'Direito Administrativo',
    title: 'Atos Administrativos (COFIFOMO & PATI), Poderes e Licitações (Lei 14.133/2021)',
    weightLabel: '15% a 20% da prova',
    bancasFoco: 'Cebraspe · FCC · FGV · AOCP',
    diagramId: 'conc-adm-atos',
    youtubeTitle: 'Atos Administrativos e Nova Lei de Licitações (14.133/2021) — Resumo Completo',
    youtubeChannel: 'Prof. Herbert Almeida / Prof. Thállius Moraes',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Herbert+Almeida+Atos+Administrativos+Lei+14133+Concursos',
    durationLabel: '54 min',
    summaryPoints: [
      'Elementos/Requisitos do Ato (CO-FI-FO-M-O): Competência, Finalidade e Forma são, em regra, VINCULADOS; Motivo e Objeto compõem o MÉRITO administrativo (podem ser discricionários).',
      'Atributos do Ato (P-A-T-I): Presunção de legitimidade/veracidade (relativa — admite prova em contrário), Autoexecutoriedade (nem todos têm, ex.: cobrança de multa exige Judiciário), Tipicidade e Imperatividade.',
      'Extinção — Anulação vs. Revogação (Súmula 473 STF): ANULAÇÃO = ato ILEGAL (efeito ex tunc — retroage; feita pela Administração ou Judiciário). REVOGAÇÃO = ato LEGAL mas inoportuno/inconveniente (efeito ex nunc — não retroage; feita SOMENTE pela própria Administração).',
      'Nova Lei de Licitações (Lei 14.133/2021): 5 modalidades (Pregão, Concorrência, Concurso, Leilão e Diálogo Competitivo — extinguiram Tomada de Preços e Convite!).',
    ],
    keyLawOrFormula: 'Requisitos: CO-FI-FO (vinculados) + M-O (mérito) | Anulação = Ilegal (ex tunc, Adm ou Jud) | Revogação = Mérito (ex nunc, SÓ Adm).',
    bancaTrapAlert: 'O Poder Judiciário NUNCA revoga ato administrativo discricionário de outro Poder por conveniência/oportunidade — o Judiciário só realiza controle de LEGALIDADE (anulação)!',
    questions: [
      {
        id: 'qc-adm-1',
        banca: 'Estilo Cebraspe',
        subject: 'Direito Administrativo',
        topic: 'Anulação e Revogação (Súmula 473 STF)',
        format: 'certo_errado',
        statement: 'Julgue o item: A revogação de um ato administrativo válido por razões de conveniência e oportunidade produz efeitos retroativos (ex tunc) e pode ser decretada tanto pela Administração quanto pelo Poder Judiciário.',
        options: ['CERTO', 'ERRADO'],
        correctIndex: 1,
        explanation: 'ERRADO. A revogação produz efeitos EX NUNC (não retroage, respeitando direitos adquiridos) e é privativa da Administração que editou o ato. Quem gera efeitos ex tunc e pode ser feita também pelo Judiciário é a ANULAÇÃO.',
      },
      {
        id: 'qc-adm-2',
        banca: 'Estilo FGV / FCC',
        subject: 'Direito Administrativo',
        topic: 'Nova Lei de Licitações (Lei 14.133/2021)',
        format: 'multipla',
        statement: 'De acordo com a Lei nº 14.133/2021 (Nova Lei de Licitações e Contratos Administrativos), são modalidades de licitação vigentes:',
        options: [
          'Pregão, Concorrência, Tomada de Preços, Convite e Leilão.',
          'Pregão, Concorrência, Concurso, Leilão e Diálogo Competitivo.',
          'Pregão, Carta-Convite, Concurso, Leilão e Registro de Preços.',
          'Concorrência, Tomada de Preços, Credenciamento e Diálogo Competitivo.',
          'Pregão Eletrônico, Dispensa, Inexigibilidade e Leilão.',
        ],
        correctIndex: 1,
        explanation: 'O art. 28 da Lei 14.133/2021 prevê exatamente 5 modalidades: Pregão, Concorrência, Concurso, Leilão e Diálogo Competitivo (Alternativa B). Tomada de Preços e Convite foram extintas; Registro de Preços e Credenciamento são procedimentos auxiliares.',
      },
      {
        id: 'qc-adm-3',
        banca: 'Estilo Vunesp / AOCP',
        subject: 'Direito Administrativo',
        topic: 'Elementos do Ato Administrativo',
        format: 'multipla',
        statement: 'Os dois elementos do ato administrativo que caracterizam o chamado "mérito administrativo" (conveniência e oportunidade nos atos discricionários) são:',
        options: [
          'Competência e Finalidade.',
          'Forma e Competência.',
          'Motivo e Objeto.',
          'Finalidade e Motivo.',
          'Imperatividade e Autoexecutoriedade.',
        ],
        correctIndex: 2,
        explanation: 'No mnemônico CO-FI-FO-M-O, Competência, Finalidade e Forma são vinculados; Motivo e Objeto são os dois elementos que formam o mérito administrativo (Alternativa C).',
      },
    ],
  },
  {
    id: 'conc-mod-rlm',
    subject: 'Raciocínio Lógico-Matemático',
    title: 'Proposições, Tabela-Verdade, Negação (De Morgan) e Equivalências Lógicas',
    weightLabel: '10% a 15% da prova',
    bancasFoco: 'Cebraspe · Vunesp · FGV · FCC',
    diagramId: 'conc-rlm-logica',
    youtubeTitle: 'Raciocínio Lógico do Zero para Concursos — Tabela-Verdade, Negação e Equivalências',
    youtubeChannel: 'Prof. Brunno Lima & Prof. Felippe Loureiro',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Felippe+Loureiro+Raciocinio+Logico+Concursos+Negacao+Equivalencia',
    durationLabel: '44 min',
    summaryPoints: [
      'Condicional (P → Q): ÚNICO caso em que é FALSA é "V → F" (macete: Vera Fischer é Falsa!). Nos demais casos (V→V, F→V, F→F) é VERDADEIRA.',
      'Negação da Condicional ~(P → Q): Regra do MANÉ — Mantém a primeira E Nega a segunda: P ∧ ~Q! Atenção: a negação do "Se... então" NUNCA é outro "Se... então"!',
      'Equivalências da Condicional (P → Q): (1) Contrapositiva: inverte e nega tudo (~Q → ~P); (2) Regra do NEYMAR: Nega a primeira OU Mantém a segunda (~P ∨ Q).',
      'Leis de De Morgan: ~(P ∧ Q) ≡ ~P ∨ ~Q (troca E por OU e nega ambas); ~(P ∨ Q) ≡ ~P ∧ ~Q. Negação de "Todo A é B" é "Algum A não é B" (PEA + não).',
    ],
    keyLawOrFormula: '~(P → Q) ≡ P ∧ ~Q (MANÉ) | (P → Q) ≡ (~Q → ~P) ≡ (~P ∨ Q) (NEYMAR) | ~(Todo) = Algum... não',
    bancaTrapAlert: 'A pegadinha #1 de RLM em concursos é oferecer "Nenhum A é B" como negação de "Todo A é B" — ERRADO! A negação de "Todo" é "Algum/Existe/Pelo menos um ... NÃO".',
    questions: [
      {
        id: 'qc-rlm-1',
        banca: 'Estilo Vunesp / FCC',
        subject: 'Raciocínio Lógico',
        topic: 'Negação da Condicional',
        format: 'multipla',
        statement: 'A negação lógica da proposição "Se o candidato revisar por flashcards, então será aprovado no concurso" é:',
        options: [
          'Se o candidato não revisar por flashcards, então não será aprovado no concurso.',
          'O candidato não revisa por flashcards ou será aprovado no concurso.',
          'O candidato revisa por flashcards e não é aprovado no concurso.',
          'Se o candidato não for aprovado no concurso, então não revisou por flashcards.',
          'O candidato não revisa por flashcards e não é aprovado no concurso.',
        ],
        correctIndex: 2,
        explanation: 'Aplicando a regra do MANÉ para ~(P → Q) ≡ P ∧ ~Q: mantém a primeira ("O candidato revisa por flashcards") E nega a segunda ("não é aprovado no concurso") (Alternativa C). Obs.: B e D são equivalências, não negações!',
      },
      {
        id: 'qc-rlm-2',
        banca: 'Estilo Cebraspe',
        subject: 'Raciocínio Lógico',
        topic: 'Equivalência Lógica Contrapositiva',
        format: 'certo_errado',
        statement: 'Julgue o item: A proposição "Se não chover, irei à biblioteca" é logicamente equivalente a "Se eu não for à biblioteca, então choveu".',
        options: ['CERTO', 'ERRADO'],
        correctIndex: 0,
        explanation: 'CERTO! P = "não chover", Q = "ir à biblioteca". A contrapositiva (~Q → ~P) inverte e nega ambas: "Se não for à biblioteca (~Q), então choveu (~P)". Equivalência perfeita!',
      },
      {
        id: 'qc-rlm-3',
        banca: 'Estilo FGV',
        subject: 'Raciocínio Lógico',
        topic: 'Negação de Quantificadores',
        format: 'multipla',
        statement: 'A negação lógica da afirmação "Todos os auditores dominam Direito Tributário" é:',
        options: [
          'Nenhum auditor domina Direito Tributário.',
          'Todos os auditores não dominam Direito Tributário.',
          'Pelo menos um auditor não domina Direito Tributário.',
          'Alguns auditores dominam Direito Tributário.',
          'Quem domina Direito Tributário não é auditor.',
        ],
        correctIndex: 2,
        explanation: 'A negação do quantificador universal afirmativo ("Todo") é o existencial negativo ("Pelo menos um / Algum / Existe ... não") (Alternativa C).',
      },
    ],
  },
  {
    id: 'conc-mod-informatica',
    subject: 'Informática & Segurança',
    title: 'Segurança da Informação (CID, Ransomware, Phishing), Redes e Excel/Calc',
    weightLabel: '10% a 15% da prova',
    bancasFoco: 'Vunesp · Cebraspe · AOCP · Avalia',
    diagramId: 'conc-info-seguranca',
    youtubeTitle: 'Informática para Concursos — Segurança da Informação, Malware, Redes e Excel',
    youtubeChannel: 'Prof. Rani Passos',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Rani+Passos+Informatica+Concursos+Seguranca+Informacao+Excel',
    durationLabel: '42 min',
    summaryPoints: [
      'Princípios da Segurança (C-I-D-A): Confidencialidade (acesso só a autorizados — criptografia), Integridade (dados sem alteração indevida — hash), Disponibilidade (sistema acessível quando necessário — backup/redundância) e Autenticidade (identidade garantida — assinatura digital).',
      'Pragas Virtuais (Malwares): Ransomware (criptografa arquivos e exige resgate), Worm (propaga-se automaticamente pela rede sem hospedeiro), Cavalo de Troia/Trojan (disfarça-se de software legítimo e abre portas), Phishing (engenharia social por e-mail/site falso para roubar credenciais).',
      'Assinatura Digital (Criptografia Assimétrica): Emissor assina com sua CHAVE PRIVADA → Destinatário valida com a CHAVE PÚBLICA do emissor (garante Autenticidade, Integridade e Não Repúdio — mas NÃO garante sigilo sozinha!).',
      'Excel/Calc: Referência absoluta usa cifrão ($A$1 trava linha e coluna); SE(teste; verdadeiro; falso); PROCV(valor; matriz; col; FALSO) busca exata na primeira coluna.',
    ],
    keyLawOrFormula: 'Assinatura Digital: assina com PRIVADA, confere com PÚBLICA (Autenticidade + Integridade + Não Repúdio) | Sigilo = cifra com PÚBLICA do destinatário.',
    bancaTrapAlert: 'Pegadinha recorrente: Assinatura Digital NÃO garante confidencialidade! Para garantir sigilo (confidencialidade), é preciso CRIPTOGRAFAR a mensagem com a chave pública do destinatário.',
    questions: [
      {
        id: 'qc-info-1',
        banca: 'Estilo Cebraspe / Vunesp',
        subject: 'Informática',
        topic: 'Malwares e Engenharia Social',
        format: 'multipla',
        statement: 'O tipo de malware que sequestra os dados de um órgão público por meio de criptografia, bloqueando o acesso aos arquivos e exigindo pagamento de resgate para fornecer a chave de descriptografia, é denominado:',
        options: ['Spyware', 'Ransomware', 'Adware', 'Rootkit', 'Keylogger'],
        correctIndex: 1,
        explanation: 'Ransomware (de "ransom", resgate em inglês) criptografa os dados da vítima e exige pagamento — geralmente em criptomoedas — para devolução do acesso (Alternativa B).',
      },
      {
        id: 'qc-info-2',
        banca: 'Estilo Cebraspe',
        subject: 'Informática',
        topic: 'Assinatura Digital e Criptografia',
        format: 'certo_errado',
        statement: 'Julgue o item: A assinatura digital de um documento eletrônico garante automaticamente a confidencialidade (sigilo) do conteúdo transmitido pela internet.',
        options: ['CERTO', 'ERRADO'],
        correctIndex: 1,
        explanation: 'ERRADO! A assinatura digital garante Autenticidade, Integridade e Não Repúdio (irretratabilidade), mas NÃO garante confidencialidade — qualquer pessoa com a chave pública pode ler o documento se ele não estiver cifrado.',
      },
      {
        id: 'qc-info-3',
        banca: 'Estilo Vunesp / AOCP',
        subject: 'Informática',
        topic: 'Planilhas Eletrônicas (Excel / Calc)',
        format: 'multipla',
        statement: 'Em uma planilha do Microsoft Excel, a fórmula =SOMA(A1:A3;B1) somará quais células?',
        options: [
          'Apenas A1, A3 e B1.',
          'A1, A2, A3 e B1.',
          'Todas as células do retângulo de A1 até B3.',
          'Apenas A1 e B1, ignorando o intervalo.',
          'Retornará erro #NOME? por misturar dois-pontos e ponto e vírgula.',
        ],
        correctIndex: 1,
        explanation: 'Dois-pontos (:) indica intervalo contínuo ("até": A1, A2 e A3); ponto e vírgula (;) indica união ("e": adiciona B1). Logo, soma A1 + A2 + A3 + B1 (Alternativa B).',
      },
    ],
  },
  {
    id: 'conc-mod-penal-etica',
    subject: 'Direito Penal & Ética Pública',
    title: 'Crimes contra a Adm. Pública (Peculato, Corrupção, Concussão) e Lei 8.112/90',
    weightLabel: '12% a 18% (Policial / Tribunais / TAE)',
    bancasFoco: 'Cebraspe · Vunesp · AOCP · FCC',
    diagramId: 'conc-penal-crimes',
    youtubeTitle: 'Crimes contra a Administração Pública (Arts. 312 a 327 CP) — Esquema Completo',
    youtubeChannel: 'Estratégia Concursos / Prof. Renan Araujo',
    youtubeUrl: 'https://www.youtube.com/results?search_query=Renan+Araujo+Crimes+contra+Administracao+Publica+Peculato+Concussao+Corrupcao',
    durationLabel: '46 min',
    summaryPoints: [
      'Peculato (Art. 312 CP): funcionário público apropria-se ou desvia bem público/particular de que tem posse em razão do cargo. É o ÚNICO dos grandes crimes funcionais que admite modalidade CULPOSA (Peculato Culposo: reparação do dano antes da sentença EXTINGUE a punibilidade!).',
      'Concussão (Art. 316) vs. Corrupção Passiva (Art. 317): Concussão = EXIGIR vantagem indevida (há imposição/coação). Corrupção Passiva = SOLICITAR, RECEBER ou ACEITAR PROMESSA de vantagem indevida.',
      'Prevaricação (Art. 319): retardar ou deixar de praticar ato de ofício para satisfazer INTERESSE OU SENTIMENTO PESSOAL. Se for cedendo a pedido/influência de outrem, é Corrupção Passiva Privilegiada (Art. 317, §2º)!',
      'Regime Jurídico Federal (Lei 8.112/90): Provimento originário = Nomeação. Derivados = Promoção, Readaptação, Reversão (volta do aposentado), Aproveitamento, Reintegração (demitido ilegalmente) e Recondução.',
    ],
    keyLawOrFormula: 'Concussão = EXIGIR | Corrupção Passiva = SOLICITAR / RECEBER / ACEITAR | Prevaricação = Sentimento Pessoal | Peculato = Único com forma Culposa.',
    bancaTrapAlert: 'Diferença de ouro cobrada todo ano: deixar de autuar um amigo por AMIZADE (sentimento pessoal) = Prevaricação; deixar de autuar atendendo a PEDIDO de um vereador = Corrupção Passiva Privilegiada!',
    questions: [
      {
        id: 'qc-pen-1',
        banca: 'Estilo Cebraspe / Vunesp',
        subject: 'Direito Penal',
        topic: 'Concussão vs. Corrupção Passiva',
        format: 'multipla',
        statement: 'Um fiscal público, valendo-se de sua função, EXIGE de um comerciante o pagamento de R$ 5.000,00 sob ameaça de interditar o estabelecimento injustamente. A conduta do servidor tipifica o crime de:',
        options: ['Corrupção passiva', 'Prevaricação', 'Concussão', 'Peculato-desvio', 'Condescendência criminosa'],
        correctIndex: 2,
        explanation: 'O núcleo verbal "EXIGIR" vantagem indevida, em razão da função pública, caracteriza o crime de CONCUSSÃO (Art. 316 do Código Penal) — crime formal que se consuma com a simples exigência (Alternativa C).',
      },
      {
        id: 'qc-pen-2',
        banca: 'Estilo Cebraspe',
        subject: 'Direito Penal',
        topic: 'Peculato Culposo',
        format: 'certo_errado',
        statement: 'Julgue o item: No peculato culposo, se o servidor reparar integralmente o dano antes da sentença irrecorrível, fica extinta a punibilidade; se a reparação ocorrer após a sentença irrecorrível, a pena imposta é reduzida de metade.',
        options: ['CERTO', 'ERRADO'],
        correctIndex: 0,
        explanation: 'CERTO! Essa é a literalidade do Art. 312, §3º, do Código Penal: reparação antes da sentença irrecorrível extingue a punibilidade; após, reduz de metade a pena imposta.',
      },
      {
        id: 'qc-pen-3',
        banca: 'Estilo AOCP / FCC',
        subject: 'Direito Administrativo / Lei 8.112',
        topic: 'Formas de Provimento Derivado',
        format: 'multipla',
        statement: 'Conforme a Lei nº 8.112/1990, o retorno à atividade de servidor público aposentado (seja por invalidez cessada ou no interesse da Administração) denomina-se:',
        options: ['Reintegração', 'Readaptação', 'Reversão', 'Recondução', 'Aproveitamento'],
        correctIndex: 2,
        explanation: 'Reversão (macete: "Reversão do Velhinho") é o retorno à atividade do servidor aposentado (Art. 25 da Lei 8.112/90). Reintegração é do demitido; Readaptação é por limitação física/mental (Alternativa C).',
      },
    ],
  },
];

export const CONCURSO_STUDY_SCHEDULE: ConcursoScheduleWeek[] = [
  {
    id: 'cs-w1',
    weekLabel: 'Semana 1',
    phase: 'Ciclo Básico · Fundação',
    focusTitle: 'Português (Crase/Concordância) + Direito Constitucional (Art. 5º)',
    hoursTarget: 18,
    tasks: [
      { id: 'cst-1', day: 'Seg', subject: 'Língua Portuguesa', activity: 'Aula YouTube + Resumo Visual de Crase e Regência + 15 questões', moduleId: 'conc-mod-portugues', durationMin: 120 },
      { id: 'cst-2', day: 'Ter', subject: 'Direito Constitucional', activity: 'Leitura seca Art. 5º CF/88 + Aula Remédios Constitucionais', moduleId: 'conc-mod-constitucional', durationMin: 120 },
      { id: 'cst-3', day: 'Qua', subject: 'Raciocínio Lógico', activity: 'Tabela-Verdade e Negação da Condicional (MANÉ) + bateria de treino', moduleId: 'conc-mod-rlm', durationMin: 110 },
      { id: 'cst-4', day: 'Qui', subject: 'Informática', activity: 'Segurança da Informação (CID, Ransomware, Phishing) + resumo', moduleId: 'conc-mod-informatica', durationMin: 100 },
      { id: 'cst-5', day: 'Sex', subject: 'Direito Administrativo', activity: 'Atos Administrativos (COFIFOMO & PATI) + Anulação vs. Revogação', moduleId: 'conc-mod-administrativo', durationMin: 120 },
      { id: 'cst-6', day: 'Sáb', subject: 'Simulado & Revisão', activity: 'Simulado Diagnóstico Ciclo Básico + Caderno de Erros FSRS', durationMin: 150 },
    ],
  },
  {
    id: 'cs-w2',
    weekLabel: 'Semana 2',
    phase: 'Ciclo Básico · Consolidação',
    focusTitle: 'Art. 37 (LIMPE), Lei 14.133/2021, Equivalências Lógicas e Crimes Funcionais',
    hoursTarget: 20,
    tasks: [
      { id: 'cst-7', day: 'Seg', subject: 'Direito Constitucional', activity: 'Art. 37 (LIMPE, Acumulação e Validade de Concurso) + 20 questões', moduleId: 'conc-mod-constitucional', durationMin: 120 },
      { id: 'cst-8', day: 'Ter', subject: 'Direito Administrativo', activity: 'Nova Lei de Licitações 14.133/2021 (5 modalidades) + mapa visual', moduleId: 'conc-mod-administrativo', durationMin: 120 },
      { id: 'cst-9', day: 'Qua', subject: 'Língua Portuguesa', activity: 'Voz Passiva Sintética, Verbo Haver e Conectivos FGV/Vunesp', moduleId: 'conc-mod-portugues', durationMin: 110 },
      { id: 'cst-10', day: 'Qui', subject: 'Direito Penal & Ética', activity: 'Peculato, Concussão, Corrupção Passiva e Lei 8.112/90', moduleId: 'conc-mod-penal-etica', durationMin: 120 },
      { id: 'cst-11', day: 'Sex', subject: 'Informática & RLM', activity: 'Assinatura Digital + Excel (PROCV/SE) + De Morgan e Quantificadores', moduleId: 'conc-mod-informatica', durationMin: 120 },
      { id: 'cst-12', day: 'Sáb', subject: 'Simulado Banca', activity: 'Simulado Estilo Cebraspe (Certo/Errado) ou Vunesp/FCC + revisão ativa', durationMin: 160 },
    ],
  },
  {
    id: 'cs-w3',
    weekLabel: 'Semana 3',
    phase: 'Aprofundamento & Jurisprudência',
    focusTitle: 'Treino Massivo por Banca (Vunesp / Cebraspe / FCC / FGV)',
    hoursTarget: 22,
    tasks: [
      { id: 'cst-13', day: 'Seg–Qua', subject: 'Baterias de Questões', activity: 'Resolver 90 questões filtradas da banca do edital escolhido + FSRS', durationMin: 180 },
      { id: 'cst-14', day: 'Qui–Sex', subject: 'Lei Seca & Específicas', activity: 'Revisão dirigida dos artigos mais cobrados e conteúdos específicos do cargo', durationMin: 150 },
      { id: 'cst-15', day: 'Sáb–Dom', subject: 'Simulado Completo', activity: 'Simulado cronometrado integral com cartão-resposta e análise de erros', durationMin: 180 },
    ],
  },
];

export const CONCURSO_SIMULADOS: ConcursoSimuladoPack[] = [
  {
    id: 'sim-conc-ciclo-basico',
    title: 'Simulado Ciclo Básico Nacional (Vunesp / FCC / AOCP)',
    subtitle: '12 questões de múltipla escolha cobrindo Português, Constitucional, Administrativo, RLM, Informática e Penal',
    bancaStyle: 'Múltipla Escolha (A–E)',
    durationMin: 40,
    cebraspePenalty: false,
    questions: CONCURSO_STUDY_MODULES.flatMap((m) => m.questions.filter((q) => q.format === 'multipla')),
  },
  {
    id: 'sim-conc-cebraspe',
    title: 'Simulado Estilo Cebraspe (Certo ou Errado · Fator de Correção)',
    subtitle: '6 itens de alta incidência no padrão Polícia Penal / DPE / Tribunais — com opção de 1 errada anular 1 certa',
    bancaStyle: 'Cebraspe (Certo / Errado)',
    durationMin: 20,
    cebraspePenalty: true,
    questions: CONCURSO_STUDY_MODULES.flatMap((m) => m.questions.filter((q) => q.format === 'certo_errado')),
  },
  {
    id: 'sim-conc-completo',
    title: 'Simulado Geral Concursos 2027 (Todas as Disciplinas)',
    subtitle: 'Todas as 18 questões comentadas (múltipla escolha + julgamento de itens) para medir seu percentual real',
    bancaStyle: 'Misto (Vunesp · Cebraspe · FGV · FCC)',
    durationMin: 60,
    cebraspePenalty: false,
    questions: CONCURSO_STUDY_MODULES.flatMap((m) => m.questions),
  },
];
