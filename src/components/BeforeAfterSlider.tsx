import React, { useState } from 'react';
import { MoveHorizontal } from 'lucide-react';

interface BeforeAfterSliderProps {
  beforeUrl: string;
  afterUrl: string;
  labelBefore?: string;
  labelAfter?: string;
}

export const BeforeAfterSlider: React.FC<BeforeAfterSliderProps> = ({
  beforeUrl,
  afterUrl,
  labelBefore = 'Antes',
  labelAfter = 'Depois',
}) => {
  const [position, setPosition] = useState(50);

  return (
    <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 select-none bg-slate-900">
      <img
        src={afterUrl}
        alt={labelAfter}
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover"
      />
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
      >
        <img
          src={beforeUrl}
          alt={labelBefore}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
      </div>

      {/* Labels with subtle dark scrim for WCAG contrast */}
      <div className="absolute top-3 left-3 px-2.5 py-1 rounded bg-slate-950/75 text-white text-xs font-medium pointer-events-none">
        {labelBefore}
      </div>
      <div className="absolute top-3 right-3 px-2.5 py-1 rounded bg-slate-950/75 text-white text-xs font-medium pointer-events-none">
        {labelAfter}
      </div>

      {/* Divider line */}
      <div
        className="absolute top-0 bottom-0 w-0.5 bg-white shadow-md pointer-events-none"
        style={{ left: `${position}%` }}
      >
        <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-9 h-9 rounded-full bg-white text-slate-900 shadow-lg flex items-center justify-center border border-slate-200">
          <MoveHorizontal className="w-4 h-4" />
        </div>
      </div>

      {/* Accessible range control */}
      <input
        type="range"
        min={5}
        max={95}
        value={position}
        aria-label="Comparar antes e depois"
        onChange={(e) => setPosition(Number(e.target.value))}
        className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
      />
    </div>
  );
};
