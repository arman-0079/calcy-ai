import React, { useRef, useState } from 'react';
import { MathTex } from './MathTex.tsx';
import { expressionToLatex } from '../math/scientific.ts';

interface MathEditorProps {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  onSubmit?: () => void;
  rows?: number;
  label?: string;
}

const SYMBOL_GROUPS = [
  {
    name: 'Calculus & Algebra',
    items: [
      { label: 'a/b', insert: '\\frac{a}{b}', title: 'Fraction' },
      { label: 'xⁿ', insert: 'x^{2}', title: 'Superscript' },
      { label: 'xₙ', insert: 'x_{n}', title: 'Subscript' },
      { label: '√x', insert: '\\sqrt{x}', title: 'Square root' },
      { label: '∫', insert: '\\int_{0}^{1} x^2 \\,dx', title: 'Definite Integral' },
      { label: 'd/dx', insert: '\\frac{d}{dx}()', title: 'Derivative' },
      { label: '∂/∂x', insert: '\\frac{\\partial}{\\partial x}', title: 'Partial Derivative' },
      { label: 'lim', insert: '\\lim_{x \\to 0}', title: 'Limit' },
      { label: '∑', insert: '\\sum_{n=1}^{\\infty}', title: 'Summation' },
      { label: 'Matrix', insert: '\\begin{bmatrix} 1 & 2 \\\\ 3 & 4 \\end{bmatrix}', title: '2x2 Matrix' },
    ],
  },
  {
    name: 'Greek & Logic',
    items: [
      { label: 'π', insert: '\\pi', title: 'Pi' },
      { label: 'θ', insert: '\\theta', title: 'Theta' },
      { label: 'λ', insert: '\\lambda', title: 'Lambda' },
      { label: 'μ', insert: '\\mu', title: 'Mu' },
      { label: 'σ', insert: '\\sigma', title: 'Sigma' },
      { label: '∞', insert: '\\infty', title: 'Infinity' },
      { label: '±', insert: '\\pm', title: 'Plus-Minus' },
      { label: '≤', insert: '\\le', title: 'Less or equal' },
      { label: '≥', insert: '\\ge', title: 'Greater or equal' },
      { label: '≠', insert: '\\neq', title: 'Not equal' },
    ],
  },
];

export const MathEditor: React.FC<MathEditorProps> = ({
  value,
  onChange,
  placeholder = 'Enter a math problem in plain English, notation (e.g., Integrate x^2*e^x dx), or LaTeX...',
  onSubmit,
  rows = 3,
  label,
}) => {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [activeGroup, setActiveGroup] = useState(0);
  const [showPreview, setShowPreview] = useState(true);

  const insertToken = (token: string) => {
    const el = textareaRef.current;
    if (!el) {
      onChange(value + token);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const next = value.slice(0, start) + token + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + token.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const looksLikeLatex = /\\[a-zA-Z]+|\^|\{|\}|_/.test(value);
  const previewLatex = looksLikeLatex ? value : value.length < 90 && !/[a-zA-Z]{5,}/.test(value) ? expressionToLatex(value) : '';

  return (
    <div className="rounded-xl border border-slate-200 dark:border-[#1F2737] bg-white dark:bg-[#10141D] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-slate-200 dark:border-[#1F2737] bg-slate-50/70 dark:bg-[#0D1119]">
        <div className="flex items-center gap-1">
          {SYMBOL_GROUPS.map((grp, idx) => (
            <button
              key={grp.name}
              type="button"
              onClick={() => setActiveGroup(idx)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activeGroup === idx
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {grp.name}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          {label && <span>{label}</span>}
          <button
            type="button"
            onClick={() => setShowPreview((s) => !s)}
            className="hover:text-slate-900 dark:hover:text-slate-200 transition-colors whitespace-nowrap shrink-0"
          >
            {showPreview ? 'Hide LaTeX Preview' : 'Show LaTeX Preview'}
          </button>
        </div>
      </div>

      {/* Symbol Palette */}
      <div className="flex flex-wrap gap-1 px-3 py-2 border-b border-slate-200/80 dark:border-[#1F2737]/80 bg-slate-50/40 dark:bg-[#0B0E15]">
        {SYMBOL_GROUPS[activeGroup].items.map((sym) => (
          <button
            key={sym.label}
            type="button"
            title={sym.title}
            onClick={() => insertToken(sym.insert)}
            className="px-2.5 py-1 text-xs font-mono rounded-md border border-slate-200 dark:border-[#242D40] bg-white dark:bg-[#141A26] text-slate-800 dark:text-slate-200 hover:border-indigo-500/60 hover:text-indigo-600 dark:hover:text-indigo-300 transition-colors whitespace-nowrap shrink-0"
          >
            {sym.label}
          </button>
        ))}
      </div>

      <textarea
        ref={textareaRef}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && onSubmit) {
            e.preventDefault();
            onSubmit();
          }
        }}
        placeholder={placeholder}
        className="w-full px-4 py-3 bg-transparent text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 font-mono text-sm focus:outline-none resize-y"
      />

      {showPreview && previewLatex && (
        <div className="px-4 py-2.5 border-t border-slate-200 dark:border-[#1F2737] bg-slate-50/60 dark:bg-[#0B0E15] flex items-center justify-between gap-4">
          <span className="text-xs text-slate-500 dark:text-slate-400 shrink-0">Rendered Notation</span>
          <div className="overflow-x-auto text-slate-900 dark:text-slate-100">
            <MathTex tex={previewLatex} />
          </div>
        </div>
      )}
    </div>
  );
};
