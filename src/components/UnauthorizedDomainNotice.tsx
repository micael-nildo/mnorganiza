import React, { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';
import { firebaseProjectId } from '../lib/firebase';
import { buildFirebaseAuthorizedDomainsUrl } from '../utils/mnLogic';

interface UnauthorizedDomainNoticeProps {
  errorMessage: string;
  isUnauthorizedDomain: boolean;
}

export const UnauthorizedDomainNotice: React.FC<UnauthorizedDomainNoticeProps> = ({
  errorMessage,
  isUnauthorizedDomain,
}) => {
  const [copied, setCopied] = useState(false);
  const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';
  const firebaseConsoleUrl = buildFirebaseAuthorizedDomainsUrl(firebaseProjectId);

  const handleCopyDomain = async () => {
    if (!currentHost) return;
    try {
      await navigator.clipboard.writeText(currentHost);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard permission is blocked
    }
  };

  return (
    <div
      role="alert"
      className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 leading-relaxed space-y-2.5"
    >
      <p>{errorMessage}</p>
      {isUnauthorizedDomain && currentHost && (
        <div className="pt-2 border-t border-red-200/80 dark:border-red-900/70 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium text-red-800 dark:text-red-200">
              Domínio atual:
            </span>
            <code className="px-2 py-0.5 rounded bg-white/80 dark:bg-slate-900/80 border border-red-200 dark:border-red-800 font-mono text-[11px] text-slate-900 dark:text-slate-100">
              {currentHost}
            </code>
            <button
              type="button"
              onClick={handleCopyDomain}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-red-300 dark:border-red-700 bg-white dark:bg-slate-900 text-red-800 dark:text-red-200 hover:bg-red-100/60 dark:hover:bg-red-900/40 font-medium transition-colors"
            >
              {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              {copied ? 'Copiado' : 'Copiar domínio'}
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            <a
              href={firebaseConsoleUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold underline underline-offset-2 text-red-800 dark:text-red-200 hover:opacity-80"
            >
              Adicionar domínio no Firebase Console ({firebaseProjectId})
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
