import React, { useState } from 'react';
import { Calculator, ChevronDown, ChevronUp } from 'lucide-react';
import { MathText } from './MathText';

interface MathKeyItem {
  label: string;
  preview: string;
  snippet: string;
  title: string;
}

const MATH_KEY_CATEGORIES: Record<string, MathKeyItem[]> = {
  'Álgebra & Frações': [
    { label: 'Fração', preview: '$\\frac{a}{b}$', snippet: '\\frac{a}{b}', title: 'Fração' },
    { label: 'Potência', preview: '$x^{n}$', snippet: 'x^{2}', title: 'Potência' },
    { label: 'Subscrito', preview: '$x_{i}$', snippet: 'x_{i}', title: 'Subscrito' },
    { label: 'Raiz', preview: '$\\sqrt{x}$', snippet: '\\sqrt{x}', title: 'Raiz quadrada' },
    { label: 'Raiz n', preview: '$\\sqrt[n]{x}$', snippet: '\\sqrt[n]{x}', title: 'Raiz enésima' },
    { label: 'Parênteses', preview: '$\\left( x \\right)$', snippet: '\\left(  \\right)', title: 'Parênteses adaptáveis' },
    { label: 'Mais/Menos', preview: '$\\pm$', snippet: '\\pm ', title: 'Mais ou menos' },
    { label: 'Multiplicar', preview: '$\\cdot$', snippet: '\\cdot ', title: 'Produto escalar / multiplicação' },
    { label: 'Logaritmo', preview: '$\\log_{10} x$', snippet: '\\log_{10}(x)', title: 'Logaritmo base 10' },
    { label: 'Ln', preview: '$\\ln x$', snippet: '\\ln(x)', title: 'Logaritmo natural' },
    { label: 'Bhaskara', preview: '$\\frac{-b \\pm \\sqrt{\\Delta}}{2a}$', snippet: 'x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}', title: 'Fórmula de Bhaskara' },
    { label: 'Binômio', preview: '$\\binom{n}{k}$', snippet: '\\binom{n}{k}', title: 'Coeficiente binomial' },
  ],
  'Cálculo & Somas': [
    { label: 'Integral', preview: '$\\int_{a}^{b}$', snippet: '\\int_{a}^{b} f(x)\\,dx', title: 'Integral definida' },
    { label: 'Somatório', preview: '$\\sum_{i=1}^{n}$', snippet: '\\sum_{i=1}^{n} a_i', title: 'Somatório' },
    { label: 'Produtório', preview: '$\\prod_{i=1}^{n}$', snippet: '\\prod_{i=1}^{n} a_i', title: 'Produtório' },
    { label: 'Limite', preview: '$\\lim_{x\\to\\infty}$', snippet: '\\lim_{x \\to \\infty} f(x)', title: 'Limite' },
    { label: 'Derivada', preview: '$\\frac{df}{dx}$', snippet: '\\frac{df}{dx}', title: 'Derivada ordinária' },
    { label: 'Parcial', preview: '$\\frac{\\partial f}{\\partial x}$', snippet: '\\frac{\\partial f}{\\partial x}', title: 'Derivada parcial' },
    { label: 'Infinito', preview: '$\\infty$', snippet: '\\infty', title: 'Infinito' },
    { label: 'Seno', preview: '$\\sin\\theta$', snippet: '\\sin\\theta', title: 'Seno' },
    { label: 'Cosseno', preview: '$\\cos\\theta$', snippet: '\\cos\\theta', title: 'Cosseno' },
    { label: 'Tangente', preview: '$\\tan\\theta$', snippet: '\\tan\\theta', title: 'Tangente' },
    { label: 'Vetor', preview: '$\\vec{v}$', snippet: '\\vec{v}', title: 'Vetor' },
    { label: 'Gradiente', preview: '$\\nabla$', snippet: '\\nabla ', title: 'Nabla / Gradiente' },
  ],
  'Gregas & Física': [
    { label: 'Alpha', preview: '$\\alpha$', snippet: '\\alpha', title: 'Alpha' },
    { label: 'Beta', preview: '$\\beta$', snippet: '\\beta', title: 'Beta' },
    { label: 'Gamma', preview: '$\\gamma$', snippet: '\\gamma', title: 'Gamma' },
    { label: 'Delta', preview: '$\\Delta$', snippet: '\\Delta', title: 'Delta maiúsculo' },
    { label: 'Theta', preview: '$\\theta$', snippet: '\\theta', title: 'Theta' },
    { label: 'Lambda', preview: '$\\lambda$', snippet: '\\lambda', title: 'Lambda' },
    { label: 'Mu', preview: '$\\mu$', snippet: '\\mu', title: 'Mu' },
    { label: 'Pi', preview: '$\\pi$', snippet: '\\pi', title: 'Pi' },
    { label: 'Rho', preview: '$\\rho$', snippet: '\\rho', title: 'Rho (densidade)' },
    { label: 'Sigma', preview: '$\\sigma$', snippet: '\\sigma', title: 'Sigma' },
    { label: 'Omega', preview: '$\\omega$', snippet: '\\omega', title: 'Omega minúsculo' },
    { label: 'Ohm', preview: '$\\Omega$', snippet: '\\Omega', title: 'Omega maiúsculo (Ohm)' },
  ],
  'Relações & Matrizes': [
    { label: 'Menor igual', preview: '$\\le$', snippet: '\\le ', title: 'Menor ou igual' },
    { label: 'Maior igual', preview: '$\\ge$', snippet: '\\ge ', title: 'Maior ou igual' },
    { label: 'Diferente', preview: '$\\neq$', snippet: '\\neq ', title: 'Diferente' },
    { label: 'Aproximado', preview: '$\\approx$', snippet: '\\approx ', title: 'Aproximadamente' },
    { label: 'Implica', preview: '$\\implies$', snippet: '\\implies ', title: 'Implica' },
    { label: 'Se e só se', preview: '$\\iff$', snippet: '\\iff ', title: 'Se e somente se' },
    { label: 'Reação', preview: '$\\rightleftharpoons$', snippet: '\\rightleftharpoons ', title: 'Equilíbrio químico' },
    { label: 'Pertence', preview: '$\\in$', snippet: '\\in ', title: 'Pertence' },
    { label: 'Reais', preview: '$\\mathbb{R}$', snippet: '\\mathbb{R}', title: 'Conjunto dos Reais' },
    { label: 'Matriz 2×2', preview: '$\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}$', snippet: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}', title: 'Matriz 2x2' },
    { label: 'Sistema', preview: '$\\begin{cases} x \\\\ y \\end{cases}$', snippet: '\\begin{cases} x + y = 1 \\\\ x - y = 0 \\end{cases}', title: 'Sistema de equações' },
    { label: 'Bloco $$', preview: '$\\text{$$}$', snippet: '$$  $$', title: 'Inserir bloco matemático centralizado' },
  ],
};

interface MathKeyboardProps {
  onInsert: (snippet: string, wrapInline?: boolean) => void;
  targetLabel?: string;
  compact?: boolean;
  defaultOpen?: boolean;
}

export const MathKeyboard: React.FC<MathKeyboardProps> = ({
  onInsert,
  targetLabel,
  compact = false,
  defaultOpen = true,
}) => {
  const categories = Object.keys(MATH_KEY_CATEGORIES);
  const [open, setOpen] = useState(defaultOpen);
  const [activeCategory, setActiveCategory] = useState(categories[0]);
  const [autoWrapDollar, setAutoWrapDollar] = useState(true);

  const handleKeyClick = (item: MathKeyItem) => {
    if (item.snippet === '$$  $$') {
      onInsert('$$  $$', false);
      return;
    }
    if (autoWrapDollar) {
      onInsert(`$${item.snippet}$`, false);
    } else {
      onInsert(item.snippet, false);
    }
  };

  return (
    <div className="rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 bg-indigo-50/80 dark:bg-indigo-950/40 border-b border-indigo-200/70 dark:border-indigo-900/50">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-2 text-xs font-semibold text-indigo-800 dark:text-indigo-200 cursor-pointer"
        >
          <Calculator className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
          <span>Teclado de Fórmulas Matemáticas (LaTeX)</span>
          {targetLabel && (
            <span className="text-[10px] font-medium text-indigo-600 dark:text-indigo-300 bg-white/80 dark:bg-zinc-900 px-1.5 py-0.5 rounded">
              Inserindo em: {targetLabel}
            </span>
          )}
          {open ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {open && (
          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 text-[11px] text-zinc-600 dark:text-zinc-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoWrapDollar}
                onChange={(e) => setAutoWrapDollar(e.target.checked)}
                className="accent-indigo-600 rounded"
              />
              Auto-envolver com <code className="font-mono text-[10px] text-indigo-700 dark:text-indigo-300">$...$</code>
            </label>
            <button
              type="button"
              onClick={() => onInsert('$$  $$', false)}
              className="px-2 py-0.5 rounded text-[10px] font-semibold bg-white dark:bg-zinc-900 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 cursor-pointer"
            >
              + Bloco $$
            </button>
          </div>
        )}
      </div>

      {open && (
        <div className={compact ? 'p-2 space-y-2' : 'p-3 space-y-2.5'}>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  activeCategory === cat
                    ? 'bg-indigo-600 text-white'
                    : 'bg-white dark:bg-zinc-900 text-zinc-600 dark:text-zinc-300 border border-zinc-200 dark:border-zinc-800 hover:border-indigo-300'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-1.5">
            {MATH_KEY_CATEGORIES[activeCategory].map((item) => (
              <button
                key={item.label}
                type="button"
                title={`${item.title} (${item.snippet})`}
                onClick={() => handleKeyClick(item)}
                className="flex flex-col items-center justify-center gap-0.5 px-2 py-2 rounded-lg bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 hover:border-indigo-400 hover:bg-indigo-50/70 dark:hover:bg-indigo-950/40 transition-colors cursor-pointer min-h-[52px]"
              >
                <span className="text-xs text-zinc-900 dark:text-zinc-100 leading-none">
                  <MathText text={item.preview} />
                </span>
                <span className="text-[9px] text-zinc-400 truncate max-w-full">{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
