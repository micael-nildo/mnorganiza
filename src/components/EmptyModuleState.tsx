import React from 'react';
import { Plus, Download } from 'lucide-react';

interface EmptyModuleStateProps {
  title: string;
  description: string;
  primaryLabel: string;
  onCreateFirst: () => void;
  onImportTemplate?: () => void;
  templateLabel?: string;
}

export const EmptyModuleState: React.FC<EmptyModuleStateProps> = ({
  title,
  description,
  primaryLabel,
  onCreateFirst,
  onImportTemplate,
  templateLabel = 'Importar modelo apenas deste módulo',
}) => {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/60 p-10 text-center max-w-2xl mx-auto my-8">
      <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-lg mx-auto">{description}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onCreateFirst}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-sm font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          {primaryLabel}
        </button>
        {onImportTemplate && (
          <button
            type="button"
            onClick={onImportTemplate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            {templateLabel}
          </button>
        )}
      </div>
    </div>
  );
};
