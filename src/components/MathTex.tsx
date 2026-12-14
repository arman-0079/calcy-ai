import React, { useMemo } from 'react';
import katex from 'katex';

interface MathTexProps {
  tex: string;
  block?: boolean;
  className?: string;
}

export const MathTex: React.FC<MathTexProps> = ({ tex, block = false, className = '' }) => {
  const html = useMemo(() => {
    const clean = (tex || '').trim();
    if (!clean) return '';
    try {
      return katex.renderToString(clean, {
        displayMode: block,
        throwOnError: false,
        strict: false,
        trust: false, // Prevents raw HTML / JS injection
      });
    } catch {
      return '';
    }
  }, [tex, block]);

  if (!tex?.trim()) return null;

  if (!html) {
    return (
      <code className={`font-mono text-sm text-indigo-400 break-all ${className}`}>
        {tex}
      </code>
    );
  }

  return block ? (
    <div
      className={`overflow-x-auto max-w-full py-1 ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  ) : (
    <span
      className={`inline-block align-middle ${className}`}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
};
