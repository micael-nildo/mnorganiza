import React, { useState } from 'react';
import { Check, Cloud, Copy, ExternalLink, Figma, FileText, FolderOpen, Github, HardDrive } from 'lucide-react';
import { detectFolderProvider } from '../utils/mnLogic';

interface FolderLinkButtonProps {
  url?: string;
  compact?: boolean;
  showCopy?: boolean;
  label?: string;
}

export const FolderLinkButton: React.FC<FolderLinkButtonProps> = ({
  url,
  compact = false,
  showCopy = false,
  label,
}) => {
  const [copied, setCopied] = useState(false);
  if (!url || !url.trim()) return null;

  const info = detectFolderProvider(url);

  const renderIcon = () => {
    const cls = 'w-3.5 h-3.5 shrink-0';
    switch (info.provider) {
      case 'google_drive':
      case 'onedrive':
      case 'dropbox':
        return <Cloud className={cls} />;
      case 'github':
        return <Github className={cls} />;
      case 'figma':
        return <Figma className={cls} />;
      case 'notion':
        return <FileText className={cls} />;
      case 'local':
        return <HardDrive className={cls} />;
      default:
        return <FolderOpen className={cls} />;
    }
  };

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <span className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
      <a
        href={url}
        target="_blank"
        rel="noreferrer"
        title={`Abrir pasta (${info.label}): ${url}`}
        className={`inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:border-indigo-400 text-slate-700 dark:text-slate-200 transition-colors ${
          compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs font-medium'
        }`}
      >
        <span style={{ color: info.color }}>{renderIcon()}</span>
        {!compact && <span>{label || 'Abrir Pasta'}</span>}
        <ExternalLink className="w-2.5 h-2.5 opacity-60" />
      </a>
      {showCopy && (
        <button
          type="button"
          onClick={handleCopy}
          title="Copiar link da pasta"
          aria-label="Copiar link da pasta"
          className="p-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-900 dark:hover:text-white"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      )}
    </span>
  );
};
