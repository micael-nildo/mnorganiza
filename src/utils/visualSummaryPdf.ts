import { jsPDF } from 'jspdf';
import type {
  VisualSummaryBlockColor,
  VisualSummaryBlockKind,
  VisualSummaryDoc,
  VisualSummaryThemeId,
} from '../types/platform';

export interface ThemePalette {
  id: VisualSummaryThemeId;
  label: string;
  swatchHex: string;
  headerBg: [number, number, number];
  headerAccent: [number, number, number];
  headerTextClass: string;
  bannerGradientClass: string;
  softBgClass: string;
  borderClass: string;
}

export const VISUAL_SUMMARY_THEMES: Record<VisualSummaryThemeId, ThemePalette> = {
  indigo: {
    id: 'indigo',
    label: 'Índigo Elétrico',
    swatchHex: '#4f46e5',
    headerBg: [67, 56, 202],
    headerAccent: [129, 140, 248],
    headerTextClass: 'text-indigo-700',
    bannerGradientClass: 'from-indigo-600 via-blue-600 to-violet-600',
    softBgClass: 'bg-indigo-50/70',
    borderClass: 'border-indigo-200',
  },
  emerald: {
    id: 'emerald',
    label: 'Esmeralda Bio',
    swatchHex: '#059669',
    headerBg: [4, 120, 87],
    headerAccent: [52, 211, 153],
    headerTextClass: 'text-emerald-700',
    bannerGradientClass: 'from-emerald-600 via-teal-600 to-cyan-600',
    softBgClass: 'bg-emerald-50/70',
    borderClass: 'border-emerald-200',
  },
  amber: {
    id: 'amber',
    label: 'Âmbar Solar',
    swatchHex: '#d97706',
    headerBg: [180, 83, 9],
    headerAccent: [251, 191, 36],
    headerTextClass: 'text-amber-700',
    bannerGradientClass: 'from-amber-500 via-orange-500 to-rose-500',
    softBgClass: 'bg-amber-50/70',
    borderClass: 'border-amber-200',
  },
  rose: {
    id: 'rose',
    label: 'Rosa Coral',
    swatchHex: '#e11d48',
    headerBg: [190, 18, 60],
    headerAccent: [251, 113, 133],
    headerTextClass: 'text-rose-700',
    bannerGradientClass: 'from-rose-600 via-pink-600 to-fuchsia-600',
    softBgClass: 'bg-rose-50/70',
    borderClass: 'border-rose-200',
  },
  sky: {
    id: 'sky',
    label: 'Céu Oceânico',
    swatchHex: '#0284c7',
    headerBg: [3, 105, 161],
    headerAccent: [56, 189, 248],
    headerTextClass: 'text-sky-700',
    bannerGradientClass: 'from-sky-600 via-cyan-600 to-blue-600',
    softBgClass: 'bg-sky-50/70',
    borderClass: 'border-sky-200',
  },
  violet: {
    id: 'violet',
    label: 'Violeta Criativo',
    swatchHex: '#7c3aed',
    headerBg: [109, 40, 217],
    headerAccent: [192, 132, 252],
    headerTextClass: 'text-violet-700',
    bannerGradientClass: 'from-violet-600 via-purple-600 to-fuchsia-600',
    softBgClass: 'bg-violet-50/70',
    borderClass: 'border-violet-200',
  },
};

export interface BlockColorStyle {
  id: VisualSummaryBlockColor;
  label: string;
  swatchHex: string;
  bgRgb: [number, number, number];
  borderRgb: [number, number, number];
  accentRgb: [number, number, number];
  titleRgb: [number, number, number];
  cardClass: string;
  badgeClass: string;
  titleClass: string;
  accentBarHex: string;
}

export const VISUAL_SUMMARY_BLOCK_COLORS: Record<VisualSummaryBlockColor, BlockColorStyle> = {
  indigo: {
    id: 'indigo',
    label: 'Índigo',
    swatchHex: '#4f46e5',
    bgRgb: [238, 242, 255],
    borderRgb: [199, 210, 254],
    accentRgb: [79, 70, 229],
    titleRgb: [49, 46, 129],
    cardClass: 'bg-indigo-50/90 border-indigo-200',
    badgeClass: 'bg-indigo-600 text-white',
    titleClass: 'text-indigo-950',
    accentBarHex: '#4f46e5',
  },
  emerald: {
    id: 'emerald',
    label: 'Esmeralda',
    swatchHex: '#059669',
    bgRgb: [236, 253, 245],
    borderRgb: [167, 243, 208],
    accentRgb: [5, 150, 105],
    titleRgb: [6, 78, 59],
    cardClass: 'bg-emerald-50/90 border-emerald-200',
    badgeClass: 'bg-emerald-600 text-white',
    titleClass: 'text-emerald-950',
    accentBarHex: '#059669',
  },
  amber: {
    id: 'amber',
    label: 'Âmbar',
    swatchHex: '#d97706',
    bgRgb: [255, 251, 235],
    borderRgb: [253, 230, 138],
    accentRgb: [217, 119, 6],
    titleRgb: [120, 53, 15],
    cardClass: 'bg-amber-50/90 border-amber-200',
    badgeClass: 'bg-amber-600 text-white',
    titleClass: 'text-amber-950',
    accentBarHex: '#d97706',
  },
  rose: {
    id: 'rose',
    label: 'Rosa',
    swatchHex: '#e11d48',
    bgRgb: [255, 241, 242],
    borderRgb: [254, 205, 211],
    accentRgb: [225, 29, 72],
    titleRgb: [136, 19, 55],
    cardClass: 'bg-rose-50/90 border-rose-200',
    badgeClass: 'bg-rose-600 text-white',
    titleClass: 'text-rose-950',
    accentBarHex: '#e11d48',
  },
  sky: {
    id: 'sky',
    label: 'Azul Céu',
    swatchHex: '#0284c7',
    bgRgb: [240, 249, 255],
    borderRgb: [186, 230, 253],
    accentRgb: [2, 132, 199],
    titleRgb: [12, 74, 110],
    cardClass: 'bg-sky-50/90 border-sky-200',
    badgeClass: 'bg-sky-600 text-white',
    titleClass: 'text-sky-950',
    accentBarHex: '#0284c7',
  },
  violet: {
    id: 'violet',
    label: 'Violeta',
    swatchHex: '#7c3aed',
    bgRgb: [245, 243, 255],
    borderRgb: [221, 214, 254],
    accentRgb: [124, 58, 237],
    titleRgb: [76, 29, 149],
    cardClass: 'bg-violet-50/90 border-violet-200',
    badgeClass: 'bg-violet-600 text-white',
    titleClass: 'text-violet-950',
    accentBarHex: '#7c3aed',
  },
  teal: {
    id: 'teal',
    label: 'Turquesa',
    swatchHex: '#0d9488',
    bgRgb: [240, 253, 250],
    borderRgb: [153, 246, 228],
    accentRgb: [13, 148, 136],
    titleRgb: [19, 78, 74],
    cardClass: 'bg-teal-50/90 border-teal-200',
    badgeClass: 'bg-teal-600 text-white',
    titleClass: 'text-teal-950',
    accentBarHex: '#0d9488',
  },
  orange: {
    id: 'orange',
    label: 'Laranja',
    swatchHex: '#ea580c',
    bgRgb: [255, 247, 237],
    borderRgb: [254, 215, 170],
    accentRgb: [234, 88, 12],
    titleRgb: [124, 45, 18],
    cardClass: 'bg-orange-50/90 border-orange-200',
    badgeClass: 'bg-orange-600 text-white',
    titleClass: 'text-orange-950',
    accentBarHex: '#ea580c',
  },
};

export const VISUAL_SUMMARY_BLOCK_KINDS: Record<
  VisualSummaryBlockKind,
  {
    label: string;
    pdfTag: string;
    defaultColor: VisualSummaryBlockColor;
    defaultTitle: string;
    defaultContent: string;
  }
> = {
  conceito: {
    label: 'Conceito-Chave',
    pdfTag: 'CONCEITO',
    defaultColor: 'sky',
    defaultTitle: 'Conceito Central',
    defaultContent: 'Explique a ideia principal de forma objetiva e conecte com um exemplo do cotidiano.',
  },
  formula: {
    label: 'Fórmula & Equação',
    pdfTag: 'FORMULA',
    defaultColor: 'indigo',
    defaultTitle: 'Fórmula Essencial',
    defaultContent: '$$y = ax^2 + bx + c$$\nUse o teclado matemático acima para inserir frações, raízes, potências e símbolos.',
  },
  dica: {
    label: 'Dica de Ouro',
    pdfTag: 'DICA DE OURO',
    defaultColor: 'emerald',
    defaultTitle: 'Macete de Prova',
    defaultContent: '**Atalho ENEM:** verifique sempre as unidades do SI antes de substituir os valores.',
  },
  alerta: {
    label: 'Pegadinha / Alerta',
    pdfTag: 'PEGADINHA',
    defaultColor: 'rose',
    defaultTitle: 'Cuidado na Prova!',
    defaultContent: 'Não confunda grandezas diretamente proporcionais com inversamente proporcionais.',
  },
  passos: {
    label: 'Passo a Passo',
    pdfTag: 'PASSO A PASSO',
    defaultColor: 'amber',
    defaultTitle: 'Roteiro de Resolução',
    defaultContent: '1. Leia o comando da questão e grife os dados.\n2. Escolha a relação matemática adequada.\n3. Confira a unidade da resposta final.',
  },
  comparacao: {
    label: 'Comparação',
    pdfTag: 'COMPARACAO',
    defaultColor: 'violet',
    defaultTitle: 'Diferenças Importantes',
    defaultContent: '**Caso A:** característica principal e comportamento.\n**Caso B:** contraste direto e quando aplicar.',
  },
};

export function buildDefaultVisualSummaries(): VisualSummaryDoc[] {
  const today = new Date().toISOString().slice(0, 10);
  return [
    {
      id: 'vs-eletrodinamica-enem',
      title: 'Eletrodinâmica & Circuitos Elétricos',
      subtitle: 'Resumo visual completo para Física ENEM — Leis de Ohm, Potência, Associação e kWh',
      subject: 'Física',
      themeId: 'indigo',
      updatedAt: today,
      isTemplateSeed: true,
      blocks: [
        {
          id: 'vsb-1',
          kind: 'formula',
          title: '1ª Lei de Ohm e Corrente Elétrica',
          content: '$$U = R \\cdot i \\qquad\\text{e}\\qquad i = \\frac{\\Delta Q}{\\Delta t}$$\n**U:** tensão (V) · **R:** resistência ($\\Omega$) · **i:** corrente (A).',
          color: 'indigo',
          width: 'half',
        },
        {
          id: 'vsb-2',
          kind: 'formula',
          title: 'Potência Elétrica & Energia (kWh)',
          content: '$$P = U \\cdot i = R \\cdot i^2 = \\frac{U^2}{R}$$\n**Consumo:** $E = P \\cdot \\Delta t$ (para kWh, use $P$ em kW e $\\Delta t$ em horas).',
          color: 'violet',
          width: 'half',
        },
        {
          id: 'vsb-3',
          kind: 'comparacao',
          title: 'Associação em Série vs. Paralelo',
          content: '**Em Série:** mesma corrente ($i$ constante); tensões se somam; $R_{eq} = R_1 + R_2 + \\dots + R_n$.\n**Em Paralelo:** mesma tensão ($U$ constante); correntes se dividem; $\\frac{1}{R_{eq}} = \\frac{1}{R_1} + \\frac{1}{R_2}$. Para 2 resistores: $R_{eq} = \\frac{R_1 \\cdot R_2}{R_1 + R_2}$.',
          color: 'sky',
          width: 'full',
        },
        {
          id: 'vsb-4',
          kind: 'dica',
          title: 'Chuveiro Elétrico: Inverno × Verão',
          content: 'Na mesma rede ($U$ constante), $P = \\frac{U^2}{R}$. Para **esquentar mais** (Inverno), a potência precisa aumentar $\\implies$ **menor resistência** (fio mais curto).',
          color: 'emerald',
          width: 'half',
        },
        {
          id: 'vsb-5',
          kind: 'alerta',
          title: 'Pegadinha de Instrumentos de Medida',
          content: '**Amperímetro ideal:** ligado em **série** com $R \\to 0$.\n**Voltímetro ideal:** ligado em **paralelo** com $R \\to \\infty$. Se inverter no circuito, o voltímetro em série bloqueia a corrente!',
          color: 'rose',
          width: 'half',
        },
      ],
    },
    {
      id: 'vs-funcao-quadratica',
      title: 'Função Quadrática, Vértice & Bhaskara',
      subtitle: 'Guia colorido de Matemática ENEM para problemas de área máxima, lucro máximo e trajetórias',
      subject: 'Matemática',
      themeId: 'emerald',
      updatedAt: today,
      isTemplateSeed: true,
      blocks: [
        {
          id: 'vsb-q1',
          kind: 'formula',
          title: 'Lei da Função & Fórmula de Bhaskara',
          content: '$$f(x) = ax^2 + bx + c \\quad (a \\neq 0)$$\n$$x = \\frac{-b \\pm \\sqrt{\\Delta}}{2a} \\qquad \\text{com } \\Delta = b^2 - 4ac$$',
          color: 'emerald',
          width: 'full',
        },
        {
          id: 'vsb-q2',
          kind: 'formula',
          title: 'Coordenadas do Vértice (Máximo / Mínimo)',
          content: '$$x_v = \\frac{-b}{2a} = \\frac{x_1 + x_2}{2} \\qquad y_v = \\frac{-\\Delta}{4a} = f(x_v)$$\nSe $a > 0$: concavidade para cima (ponto de **mínimo**). Se $a < 0$: concavidade para baixo (ponto de **máximo**).',
          color: 'teal',
          width: 'half',
        },
        {
          id: 'vsb-q3',
          kind: 'dica',
          title: 'Soma, Produto & Forma Fatorada',
          content: '**Soma:** $S = x_1 + x_2 = -\\frac{b}{a}$\n**Produto:** $P = x_1 \\cdot x_2 = \\frac{c}{a}$\n**Forma fatorada:** $f(x) = a(x - x_1)(x - x_2)$ — acelera muito questões com gráfico!',
          color: 'amber',
          width: 'half',
        },
        {
          id: 'vsb-q4',
          kind: 'passos',
          title: 'Passo a Passo para Questão de Lucro Máximo',
          content: '1. Monte $R(x) = \\text{preço}(x) \\cdot \\text{quantidade}(x)$.\n2. Identifique as raízes direto da forma fatorada sem expandir.\n3. Calcule $x_v = \\frac{x_1 + x_2}{2}$ (média das raízes) e substitua para achar $y_v$.',
          color: 'indigo',
          width: 'full',
        },
      ],
    },
    {
      id: 'vs-equilibrio-quimico-ph',
      title: 'Equilíbrio Químico, pH & Le Chatelier',
      subtitle: 'Mapa colorido de Físico-Química — Constante Kc, deslocamento e escala ácido-base',
      subject: 'Química',
      themeId: 'violet',
      updatedAt: today,
      isTemplateSeed: true,
      blocks: [
        {
          id: 'vsb-c1',
          kind: 'formula',
          title: 'Constante de Equilíbrio (Kc)',
          content: 'Para $aA + bB \\rightleftharpoons cC + dD$:\n$$K_c = \\frac{[C]^c \\cdot [D]^d}{[A]^a \\cdot [B]^b}$$\n**Importante:** $K_c$ só muda de valor quando a **temperatura** muda!',
          color: 'violet',
          width: 'half',
        },
        {
          id: 'vsb-c2',
          kind: 'formula',
          title: 'Escala de pH e pOH (a 25 °C)',
          content: '$$\\text{pH} = -\\log_{10}[H^+] \\qquad \\text{pOH} = -\\log_{10}[OH^-]$$\n$$\\text{pH} + \\text{pOH} = 14$$\nCada queda de 1 unidade no pH significa $[H^+]$ **10 vezes maior**.',
          color: 'sky',
          width: 'half',
        },
        {
          id: 'vsb-c3',
          kind: 'conceito',
          title: 'Princípio de Le Chatelier',
          content: '**Aumentar concentração** de um lado $\\implies$ desloca para o lado oposto.\n**Aumentar pressão** $\\implies$ desloca para o lado de **menor volume gasoso** (menor soma de mols de gases).\n**Aumentar temperatura** $\\implies$ favorece o sentido **endotérmico** ($\\Delta H > 0$).',
          color: 'emerald',
          width: 'full',
        },
        {
          id: 'vsb-c4',
          kind: 'alerta',
          title: 'Duas Pegadinhas Clássicas do ENEM',
          content: '1. **Catalisador NÃO desloca o equilíbrio** — ele apenas acelera as reações direta e inversa igualmente, atingindo o equilíbrio mais rápido.\n2. **Sólidos (s) e líquidos puros (l)** NÃO entram na expressão de $K_c$.',
          color: 'rose',
          width: 'full',
        },
      ],
    },
  ];
}

/**
 * Converts LaTeX math and lightweight markdown syntax into crisp, Latin-1 safe
 * readable text for jsPDF built-in Helvetica font without garbled unicode glyphs.
 */
export function latexToReadablePdfText(raw: string): string {
  let text = raw || '';

  // Remove bold markers while keeping readable text
  text = text.replace(/\*\*([^*]+)\*\*/g, '$1');

  // Unwrap display and inline math delimiters
  text = text.replace(/\$\$([\s\S]*?)\$\$/g, (_m, inner: string) => ` ${inner.trim()} `);
  text = text.replace(/\$([^$\n]+?)\$/g, (_m, inner: string) => inner.trim());

  // Replace common LaTeX structural commands (iterate a couple times for nested fractions/roots)
  for (let pass = 0; pass < 3; pass += 1) {
    text = text.replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, '($1)/($2)');
    text = text.replace(/\\sqrt\[([^\]]+)\]\{([^{}]+)\}/g, 'raiz_$1($2)');
    text = text.replace(/\\sqrt\{([^{}]+)\}/g, 'sqrt($1)');
    text = text.replace(/\\text\{([^{}]+)\}/g, '$1');
    text = text.replace(/\\mathrm\{([^{}]+)\}/g, '$1');
    text = text.replace(/\\mathbb\{([^{}]+)\}/g, '$1');
    text = text.replace(/\\binom\{([^{}]+)\}\{([^{}]+)\}/g, 'C($1,$2)');
    text = text.replace(/\\vec\{([^{}]+)\}/g, 'vec($1)');
  }

  const replacements: Array<[RegExp, string]> = [
    [/\\qquad/g, '   '],
    [/\\quad/g, '  '],
    [/\\,/g, ' '],
    [/\\;/g, ' '],
    [/\\left\(/g, '('],
    [/\\right\)/g, ')'],
    [/\\left\[/g, '['],
    [/\\right\]/g, ']'],
    [/\\rightleftharpoons/g, '<=>'],
    [/\\implies/g, '=>'],
    [/\\iff/g, '<=>'],
    [/\\to/g, '->'],
    [/\\rightarrow/g, '->'],
    [/\\leftarrow/g, '<-'],
    [/\\pm/g, '±'],
    [/\\cdot/g, '·'],
    [/\\times/g, '×'],
    [/\\le\b/g, '<='],
    [/\\leq\b/g, '<='],
    [/\\ge\b/g, '>='],
    [/\\geq\b/g, '>='],
    [/\\neq\b/g, '!='],
    [/\\approx\b/g, '~='],
    [/\\infty/g, 'infinito'],
    [/\\in\b/g, 'pertence a'],
    [/\\Delta\b/g, 'Delta'],
    [/\\delta\b/g, 'delta'],
    [/\\Omega\b/g, 'Ohm'],
    [/\\omega\b/g, 'omega'],
    [/\\pi\b/g, 'pi'],
    [/\\alpha\b/g, 'alfa'],
    [/\\beta\b/g, 'beta'],
    [/\\gamma\b/g, 'gama'],
    [/\\theta\b/g, 'theta'],
    [/\\lambda\b/g, 'lambda'],
    [/\\mu\b/g, 'µ'],
    [/\\rho\b/g, 'rho'],
    [/\\sigma\b/g, 'sigma'],
    [/\\nabla\b/g, 'grad'],
    [/\\partial\b/g, 'd'],
    [/\\int_\{([^{}]+)\}\^\{([^{}]+)\}/g, 'Integral($1 ate $2)'],
    [/\\sum_\{([^{}]+)\}\^\{([^{}]+)\}/g, 'Somatorio($1 ate $2)'],
    [/\\prod_\{([^{}]+)\}\^\{([^{}]+)\}/g, 'Produtorio($1 ate $2)'],
    [/\\lim_\{([^{}]+)\}/g, 'lim($1)'],
    [/\\log_\{([^{}]+)\}/g, 'log_$1'],
    [/\\ln\b/g, 'ln'],
    [/\\sin\b/g, 'sen'],
    [/\\cos\b/g, 'cos'],
    [/\\tan\b/g, 'tg'],
    [/\\dots/g, '...'],
    [/\\begin\{pmatrix\}/g, '['],
    [/\\end\{pmatrix\}/g, ']'],
    [/\\begin\{cases\}/g, '{ '],
    [/\\end\{cases\}/g, ' }'],
    [/\\\\/g, '; '],
    [/\^\{2\}/g, '²'],
    [/\^2\b/g, '²'],
    [/\^\{3\}/g, '³'],
    [/\^3\b/g, '³'],
    [/\^\{([^{}]+)\}/g, '^($1)'],
    [/_\{([^{}]+)\}/g, '_$1'],
  ];

  for (const [pattern, replacement] of replacements) {
    text = text.replace(pattern, replacement);
  }

  // Normalize non-Latin1 unicode symbols that Helvetica cannot render natively
  text = text
    .replace(/→/g, '->')
    .replace(/⇒/g, '=>')
    .replace(/⇔/g, '<=>')
    .replace(/⇌/g, '<=>')
    .replace(/≤/g, '<=')
    .replace(/≥/g, '>=')
    .replace(/≠/g, '!=')
    .replace(/≈/g, '~=')
    .replace(/√/g, 'sqrt')
    .replace(/Δ/g, 'Delta')
    .replace(/Ω/g, 'Ohm')
    .replace(/π/g, 'pi')
    .replace(/—/g, '-')
    .replace(/–/g, '-')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");

  // Clean stray braces and extra spaces per line
  return text
    .split('\n')
    .map((line) => line.replace(/[{}]/g, '').replace(/\s{2,}/g, ' ').trim())
    .join('\n')
    .trim();
}

interface PreparedBlock {
  kindTag: string;
  titleLines: string[];
  bodyLines: string[];
  colorStyle: BlockColorStyle;
  heightMm: number;
  width: 'full' | 'half';
}

function prepareBlockForPdf(
  pdf: jsPDF,
  block: VisualSummaryDoc['blocks'][number],
  colWidthMm: number,
): PreparedBlock {
  const colorStyle = VISUAL_SUMMARY_BLOCK_COLORS[block.color] || VISUAL_SUMMARY_BLOCK_COLORS.indigo;
  const kindMeta = VISUAL_SUMMARY_BLOCK_KINDS[block.kind] || VISUAL_SUMMARY_BLOCK_KINDS.conceito;
  const textWidth = colWidthMm - 11;

  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  const titleLines = pdf.splitTextToSize(latexToReadablePdfText(block.title || 'Sem título'), textWidth) as string[];

  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.5);
  const rawParagraphs = latexToReadablePdfText(block.content || '').split('\n');
  const bodyLines: string[] = [];
  for (const para of rawParagraphs) {
    if (!para) {
      bodyLines.push('');
      continue;
    }
    const wrapped = pdf.splitTextToSize(para, textWidth) as string[];
    bodyLines.push(...wrapped);
  }

  const headerZone = 9.5; // top padding + badge
  const titleHeight = titleLines.length * 4.8 + 2.5;
  const bodyHeight = Math.max(1, bodyLines.length) * 4.4;
  const bottomPad = 5.5;

  return {
    kindTag: kindMeta.pdfTag,
    titleLines,
    bodyLines,
    colorStyle,
    heightMm: Math.max(24, headerZone + titleHeight + bodyHeight + bottomPad),
    width: block.width,
  };
}

function drawPreparedBlock(
  pdf: jsPDF,
  pb: PreparedBlock,
  x: number,
  y: number,
  width: number,
  forcedHeight?: number,
) {
  const h = forcedHeight ?? pb.heightMm;
  const { bgRgb, borderRgb, accentRgb, titleRgb } = pb.colorStyle;

  // Card fill & border
  pdf.setFillColor(bgRgb[0], bgRgb[1], bgRgb[2]);
  pdf.setDrawColor(borderRgb[0], borderRgb[1], borderRgb[2]);
  pdf.setLineWidth(0.45);
  pdf.roundedRect(x, y, width, h, 3, 3, 'FD');

  // Thick colored left accent bar
  pdf.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
  pdf.roundedRect(x, y, 2.4, h, 1.2, 1.2, 'F');

  // Kind pill tag
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(7.2);
  const tagText = pb.kindTag;
  const tagWidth = pdf.getTextWidth(tagText) + 5;
  pdf.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
  pdf.roundedRect(x + 5.5, y + 3.6, tagWidth, 4.4, 1.2, 1.2, 'F');
  pdf.setTextColor(255, 255, 255);
  pdf.text(tagText, x + 8, y + 6.7);

  // Title
  let cursorY = y + 12.2;
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(11);
  pdf.setTextColor(titleRgb[0], titleRgb[1], titleRgb[2]);
  for (const line of pb.titleLines) {
    pdf.text(line, x + 5.5, cursorY);
    cursorY += 4.8;
  }

  cursorY += 1.2;

  // Body lines
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9.5);
  pdf.setTextColor(30, 41, 59);
  for (const line of pb.bodyLines) {
    if (line === '') {
      cursorY += 2.6;
      continue;
    }
    pdf.text(line, x + 5.5, cursorY);
    cursorY += 4.4;
  }
}

export function createVisualSummaryPdfDocument(docData: VisualSummaryDoc): jsPDF {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = pdf.internal.pageSize.getWidth(); // 210
  const pageHeight = pdf.internal.pageSize.getHeight(); // 297
  const marginX = 12;
  const contentWidth = pageWidth - marginX * 2; // 186
  const colGap = 5;
  const halfWidth = (contentWidth - colGap) / 2; // 90.5
  const bottomLimit = pageHeight - 16;

  const theme = VISUAL_SUMMARY_THEMES[docData.themeId] || VISUAL_SUMMARY_THEMES.indigo;

  const drawHeaderBanner = (isFirstPage: boolean) => {
    if (isFirstPage) {
      pdf.setFillColor(theme.headerBg[0], theme.headerBg[1], theme.headerBg[2]);
      pdf.roundedRect(marginX, 10, contentWidth, 31, 4, 4, 'F');

      // Decorative accent stripe on right
      pdf.setFillColor(theme.headerAccent[0], theme.headerAccent[1], theme.headerAccent[2]);
      pdf.roundedRect(marginX, 38.5, contentWidth, 2.5, 1, 1, 'F');

      // Subject chip
      const subjectLabel = (docData.subject || 'ESTUDOS').toUpperCase();
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(7.8);
      const chipW = Math.min(60, pdf.getTextWidth(subjectLabel) + 7);
      pdf.setFillColor(255, 255, 255);
      pdf.roundedRect(marginX + 6, 14, chipW, 5.2, 1.5, 1.5, 'F');
      pdf.setTextColor(theme.headerBg[0], theme.headerBg[1], theme.headerBg[2]);
      pdf.text(subjectLabel, marginX + 9.5, 17.6);

      // Date top right
      pdf.setTextColor(235, 240, 255);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(8);
      pdf.text(`Atualizado em ${docData.updatedAt || new Date().toISOString().slice(0, 10)}`, pageWidth - marginX - 6, 17.6, {
        align: 'right',
      });

      // Main Title
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(16.5);
      pdf.setTextColor(255, 255, 255);
      const safeTitle = latexToReadablePdfText(docData.title || 'Resumo Visual');
      pdf.text(safeTitle.slice(0, 68), marginX + 6, 26.8);

      // Subtitle
      if (docData.subtitle) {
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(9.2);
        pdf.setTextColor(235, 242, 255);
        const subLines = pdf.splitTextToSize(latexToReadablePdfText(docData.subtitle), contentWidth - 12) as string[];
        pdf.text(subLines.slice(0, 2), marginX + 6, 32.5);
      }

      return 46;
    }

    // Continuation header
    pdf.setFillColor(theme.headerBg[0], theme.headerBg[1], theme.headerBg[2]);
    pdf.roundedRect(marginX, 10, contentWidth, 9.5, 2, 2, 'F');
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9.5);
    pdf.setTextColor(255, 255, 255);
    pdf.text(
      `${(docData.subject || 'ESTUDOS').toUpperCase()} · ${latexToReadablePdfText(docData.title || 'Resumo Visual')}`.slice(0, 88),
      marginX + 4.5,
      16,
    );
    return 24;
  };

  let cursorY = drawHeaderBanner(true);

  // Pair consecutive half-width blocks into 2-column rows
  const blocks = docData.blocks || [];
  let idx = 0;
  while (idx < blocks.length) {
    const current = blocks[idx];
    const next = blocks[idx + 1];

    if (current.width === 'half' && next && next.width === 'half') {
      const leftPb = prepareBlockForPdf(pdf, current, halfWidth);
      const rightPb = prepareBlockForPdf(pdf, next, halfWidth);
      const rowHeight = Math.max(leftPb.heightMm, rightPb.heightMm);

      if (cursorY + rowHeight > bottomLimit) {
        pdf.addPage();
        cursorY = drawHeaderBanner(false);
      }

      drawPreparedBlock(pdf, leftPb, marginX, cursorY, halfWidth, rowHeight);
      drawPreparedBlock(pdf, rightPb, marginX + halfWidth + colGap, cursorY, halfWidth, rowHeight);
      cursorY += rowHeight + 4.5;
      idx += 2;
    } else {
      const w = current.width === 'half' ? halfWidth : contentWidth;
      const pb = prepareBlockForPdf(pdf, current, w);
      if (cursorY + pb.heightMm > bottomLimit) {
        pdf.addPage();
        cursorY = drawHeaderBanner(false);
      }
      drawPreparedBlock(pdf, pb, marginX, cursorY, w);
      cursorY += pb.heightMm + 4.5;
      idx += 1;
    }
  }

  // Page footers
  const totalPages = pdf.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    pdf.setPage(p);
    pdf.setDrawColor(226, 232, 240);
    pdf.setLineWidth(0.3);
    pdf.line(marginX, pageHeight - 11.5, pageWidth - marginX, pageHeight - 11.5);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(8);
    pdf.setTextColor(100, 116, 139);
    pdf.text(`Resumo Visual Colorido · ${docData.subject || 'Estudos'}`, marginX, pageHeight - 7);
    pdf.text(`Página ${p} de ${totalPages}`, pageWidth - marginX, pageHeight - 7, { align: 'right' });
  }

  return pdf;
}

export function downloadVisualSummaryPdf(docData: VisualSummaryDoc): string {
  const pdf = createVisualSummaryPdfDocument(docData);
  const slug = (docData.title || 'resumo-visual')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
  const filename = `${slug || 'resumo-visual'}.pdf`;
  pdf.save(filename);
  return filename;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function downloadVisualSummaryHtml(docData: VisualSummaryDoc): string {
  const theme = VISUAL_SUMMARY_THEMES[docData.themeId] || VISUAL_SUMMARY_THEMES.indigo;
  const blocksHtml = (docData.blocks || [])
    .map((block) => {
      const style = VISUAL_SUMMARY_BLOCK_COLORS[block.color] || VISUAL_SUMMARY_BLOCK_COLORS.indigo;
      const kindMeta = VISUAL_SUMMARY_BLOCK_KINDS[block.kind] || VISUAL_SUMMARY_BLOCK_KINDS.conceito;
      const spanClass = block.width === 'full' ? 'span-full' : 'span-half';
      return `
        <article class="card ${spanClass}" style="background:rgb(${style.bgRgb.join(',')});border-color:rgb(${style.borderRgb.join(',')});border-left:5px solid ${style.accentBarHex}">
          <span class="tag" style="background:${style.accentBarHex}">${escapeHtml(kindMeta.pdfTag)}</span>
          <h2 style="color:rgb(${style.titleRgb.join(',')})">${escapeHtml(block.title)}</h2>
          <div class="body">${escapeHtml(block.content).replace(/\n/g, '<br/>')}</div>
        </article>`;
    })
    .join('\n');

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="UTF-8" />
<title>${escapeHtml(docData.title)} — Resumo Visual</title>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" />
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"></script>
<script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js" onload="renderMathInElement(document.body,{delimiters:[{left:'$$',right:'$$',display:true},{left:'$',right:'$',display:false}]});"></script>
<style>
  * { box-sizing: border-box; }
  body { font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; margin: 0; padding: 24px; background: #f8fafc; color: #0f172a; }
  .sheet { max-width: 820px; margin: 0 auto; background: #fff; padding: 28px; border-radius: 16px; box-shadow: 0 10px 30px rgba(15,23,42,.08); }
  .banner { padding: 22px 24px; border-radius: 14px; color: #fff; background: rgb(${theme.headerBg.join(',')}); margin-bottom: 20px; }
  .chip { display: inline-block; background: #fff; color: rgb(${theme.headerBg.join(',')}); font-weight: 700; font-size: 11px; padding: 3px 10px; border-radius: 999px; letter-spacing: .04em; text-transform: uppercase; }
  .banner h1 { margin: 10px 0 4px; font-size: 24px; }
  .banner p { margin: 0; opacity: .92; font-size: 13px; }
  .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
  .span-full { grid-column: span 2; }
  .span-half { grid-column: span 1; }
  .card { border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px 16px; break-inside: avoid; }
  .tag { display: inline-block; color: #fff; font-size: 10px; font-weight: 700; padding: 2px 8px; border-radius: 6px; letter-spacing: .05em; }
  .card h2 { margin: 8px 0 6px; font-size: 15px; }
  .body { font-size: 13px; line-height: 1.55; color: #1e293b; }
  @media print { body { background: #fff; padding: 0; } .sheet { box-shadow: none; padding: 0; max-width: none; } }
</style>
</head>
<body>
  <main class="sheet">
    <header class="banner">
      <span class="chip">${escapeHtml(docData.subject || 'Estudos')}</span>
      <h1>${escapeHtml(docData.title)}</h1>
      <p>${escapeHtml(docData.subtitle || '')}</p>
    </header>
    <section class="grid">${blocksHtml}</section>
  </main>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const slug = (docData.title || 'resumo-visual')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
  const filename = `${slug || 'resumo-visual'}.html`;
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return filename;
}
