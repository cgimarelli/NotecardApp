import React from 'react';
import { AlignJustify, Grid3X3 } from 'lucide-react';
import { PaperSettings, PaperStyle } from '../types/workspace';

interface PaperControlsProps {
  paper: PaperSettings;
  onChange: (next: PaperSettings) => void;
  onApplyToAllPages?: () => void;
  compact?: boolean;
}

export const PaperControls: React.FC<PaperControlsProps> = ({
  paper,
  onChange,
  onApplyToAllPages,
  compact = false,
}) => {
  const setStyle = (style: PaperStyle) => {
    onChange({ ...paper, style });
  };

  return (
    <div className={`flex flex-col ${compact ? 'gap-3' : 'gap-4'}`}>
      {/* Lined vs Graph Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-medium text-[#6B675E]">Paper Style</span>
        <div
          role="group"
          aria-label="Paper style"
          className="inline-flex items-center rounded-lg bg-[#EAE8E1] p-1"
        >
          <button
            type="button"
            onClick={() => setStyle('lined')}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              paper.style === 'lined'
                ? 'bg-[#FCFBF8] text-[#1A1917] shadow-sm'
                : 'text-[#6B675E] hover:text-[#1A1917]'
            }`}
          >
            <AlignJustify className="h-3.5 w-3.5" />
            <span>Lined</span>
          </button>
          <button
            type="button"
            onClick={() => setStyle('graph')}
            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              paper.style === 'graph'
                ? 'bg-[#FCFBF8] text-[#1A1917] shadow-sm'
                : 'text-[#6B675E] hover:text-[#1A1917]'
            }`}
          >
            <Grid3X3 className="h-3.5 w-3.5" />
            <span>Graph</span>
          </button>
        </div>
      </div>

      {/* Spacing & Opacity Sliders */}
      {paper.style === 'lined' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#57544D]">Line Spacing</span>
              <span className="font-mono tabular-nums text-[#1A1917]">
                {paper.lineSpacing}px
              </span>
            </div>
            <input
              type="range"
              min={18}
              max={48}
              step={1}
              value={paper.lineSpacing}
              onChange={(e) =>
                onChange({ ...paper, lineSpacing: Number(e.target.value) })
              }
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#E2DFD7] accent-[#234B82]"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#57544D]">Line Opacity</span>
              <span className="font-mono tabular-nums text-[#1A1917]">
                {Math.round(paper.lineOpacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.05}
              max={0.8}
              step={0.01}
              value={paper.lineOpacity}
              onChange={(e) =>
                onChange({ ...paper, lineOpacity: Number(e.target.value) })
              }
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#E2DFD7] accent-[#234B82]"
            />
          </label>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#57544D]">Grid Spacing</span>
              <span className="font-mono tabular-nums text-[#1A1917]">
                {paper.gridSpacing}px
              </span>
            </div>
            <input
              type="range"
              min={12}
              max={40}
              step={1}
              value={paper.gridSpacing}
              onChange={(e) =>
                onChange({ ...paper, gridSpacing: Number(e.target.value) })
              }
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#E2DFD7] accent-[#234B82]"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[#57544D]">Grid Opacity</span>
              <span className="font-mono tabular-nums text-[#1A1917]">
                {Math.round(paper.gridOpacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0.05}
              max={0.8}
              step={0.01}
              value={paper.gridOpacity}
              onChange={(e) =>
                onChange({ ...paper, gridOpacity: Number(e.target.value) })
              }
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#E2DFD7] accent-[#234B82]"
            />
          </label>
        </div>
      )}

      {onApplyToAllPages && (
        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onApplyToAllPages}
            className="min-h-[36px] rounded-md border border-[#DCD9D0] bg-[#FCFBF8] px-3 py-1.5 text-xs font-medium text-[#234B82] hover:bg-[#F4F3EF] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Apply style to all pages
          </button>
        </div>
      )}
    </div>
  );
};
