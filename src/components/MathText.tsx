import React, { useMemo } from 'react';
import katex from 'katex';

interface MathTextProps {
  text: string;
  className?: string;
  onWikiLinkClick?: (title: string) => void;
}

/**
 * Safely renders prose mixed with KaTeX block ($$...$$), inline ($...$),
 * bold (**...**), and bidirectional [[wikilinks]] without raw unsanitized HTML injection.
 */
export const MathText: React.FC<MathTextProps> = ({ text, className = '', onWikiLinkClick }) => {
  const tokens = useMemo(() => {
    const regex = /(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$|\[\[[^\]]+\]\]|\*\*[^*]+\*\*)/g;
    const parts: Array<{ type: 'text' | 'blockMath' | 'inlineMath' | 'wiki' | 'bold'; value: string }> = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push({ type: 'text', value: text.slice(lastIndex, match.index) });
      }
      const raw = match[0];
      if (raw.startsWith('$$')) {
        parts.push({ type: 'blockMath', value: raw.slice(2, -2).trim() });
      } else if (raw.startsWith('$')) {
        parts.push({ type: 'inlineMath', value: raw.slice(1, -1).trim() });
      } else if (raw.startsWith('[[')) {
        parts.push({ type: 'wiki', value: raw.slice(2, -2).trim() });
      } else if (raw.startsWith('**')) {
        parts.push({ type: 'bold', value: raw.slice(2, -2) });
      }
      lastIndex = regex.lastIndex;
    }
    if (lastIndex < text.length) {
      parts.push({ type: 'text', value: text.slice(lastIndex) });
    }
    return parts;
  }, [text]);

  return (
    <div className={`whitespace-pre-wrap leading-relaxed ${className}`}>
      {tokens.map((tok, i) => {
        if (tok.type === 'blockMath') {
          const html = katex.renderToString(tok.value, { displayMode: true, throwOnError: false });
          return <div key={i} className="my-2 overflow-x-auto" dangerouslySetInnerHTML={{ __html: html }} />;
        }
        if (tok.type === 'inlineMath') {
          const html = katex.renderToString(tok.value, { displayMode: false, throwOnError: false });
          return <span key={i} className="inline-block align-middle" dangerouslySetInnerHTML={{ __html: html }} />;
        }
        if (tok.type === 'wiki') {
          return (
            <button
              key={i}
              type="button"
              onClick={() => onWikiLinkClick?.(tok.value)}
              className="mx-0.5 text-indigo-600 dark:text-indigo-400 underline decoration-indigo-400/50 underline-offset-2 hover:text-indigo-800 dark:hover:text-indigo-300 font-medium"
            >
              {tok.value}
            </button>
          );
        }
        if (tok.type === 'bold') {
          return <strong key={i} className="font-semibold text-slate-900 dark:text-slate-100">{tok.value}</strong>;
        }
        return <React.Fragment key={i}>{tok.value}</React.Fragment>;
      })}
    </div>
  );
};
