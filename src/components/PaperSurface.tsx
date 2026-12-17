import React from 'react';
import { PaperSettings } from '../types/workspace';

interface PaperSurfaceProps {
  paper: PaperSettings;
  variant: 'card-5x3' | 'notebook-8x10' | 'notebook-5x7';
  title: string;
  content: string;
  onTitleChange?: (val: string) => void;
  onContentChange?: (val: string) => void;
  readOnly?: boolean;
  placeholderTitle?: string;
  placeholderContent?: string;
  headerMeta?: React.ReactNode;
  className?: string;
}

export function buildPaperBackgroundStyle(paper: PaperSettings): React.CSSProperties {
  if (paper.style === 'lined') {
    const spacing = Math.max(16, Math.min(56, paper.lineSpacing));
    const opacity = Math.max(0.03, Math.min(0.95, paper.lineOpacity));
    return {
      backgroundImage: `repeating-linear-gradient(to bottom, transparent 0px, transparent ${spacing - 1}px, rgba(35, 75, 130, ${opacity}) ${spacing - 1}px, rgba(35, 75, 130, ${opacity}) ${spacing}px)`,
      backgroundSize: `100% ${spacing}px`,
      backgroundPosition: '0 0',
      backgroundAttachment: 'local',
    };
  }

  const grid = Math.max(10, Math.min(48, paper.gridSpacing));
  const opacity = Math.max(0.03, Math.min(0.95, paper.gridOpacity));
  const majorOpacity = Math.min(0.95, opacity * 1.55);
  const majorSize = grid * 5;

  return {
    backgroundImage: [
      `linear-gradient(to right, rgba(35, 75, 130, ${opacity}) 1px, transparent 1px)`,
      `linear-gradient(to bottom, rgba(35, 75, 130, ${opacity}) 1px, transparent 1px)`,
      `linear-gradient(to right, rgba(35, 75, 130, ${majorOpacity}) 1px, transparent 1px)`,
      `linear-gradient(to bottom, rgba(35, 75, 130, ${majorOpacity}) 1px, transparent 1px)`,
    ].join(', '),
    backgroundSize: `${grid}px ${grid}px, ${grid}px ${grid}px, ${majorSize}px ${majorSize}px, ${majorSize}px ${majorSize}px`,
    backgroundPosition: '0 0',
    backgroundAttachment: 'local',
  };
}

export const PaperSurface: React.FC<PaperSurfaceProps> = ({
  paper,
  variant,
  title,
  content,
  onTitleChange,
  onContentChange,
  readOnly = false,
  placeholderTitle = 'Untitled',
  placeholderContent = 'Write freely...',
  headerMeta,
  className = '',
}) => {
  const isCard = variant === 'card-5x3';
  const aspectClass =
    variant === 'card-5x3'
      ? 'aspect-[5/3]'
      : variant === 'notebook-8x10'
        ? 'aspect-[4/5]'
        : 'aspect-[5/7]';

  const lineHeightPx =
    paper.style === 'lined' ? Math.max(16, Math.min(56, paper.lineSpacing)) : undefined;

  const fontSizePx =
    paper.style === 'lined'
      ? Math.max(12, Math.min(16, Math.round(paper.lineSpacing * 0.56)))
      : 15;

  const headerRuleOpacity =
    paper.style === 'lined'
      ? Math.min(0.6, Math.max(0.12, paper.lineOpacity * 1.45))
      : Math.min(0.45, Math.max(0.1, paper.gridOpacity * 1.25));

  const paperPatternStyle = buildPaperBackgroundStyle(paper);

  return (
    <div
      className={`paper-sheet relative flex flex-col overflow-hidden rounded-lg border border-[#E2DFD7] ${aspectClass} ${className}`}
    >
      {/* Top index header strip */}
      <div
        className={`relative flex shrink-0 items-center justify-between gap-3 px-4 sm:px-6 ${
          isCard ? 'pt-3 pb-2' : 'pt-4 pb-2.5'
        }`}
        style={{
          borderBottom: isCard
            ? `1.5px solid rgba(188, 63, 63, ${headerRuleOpacity})`
            : `1px solid rgba(35, 75, 130, ${headerRuleOpacity * 0.75})`,
        }}
      >
        {readOnly ? (
          <div className="min-w-0 flex-1 truncate font-medium text-[#1A1917] text-sm sm:text-base">
            {title || placeholderTitle}
          </div>
        ) : (
          <input
            type="text"
            value={title}
            onChange={(e) => onTitleChange?.(e.target.value)}
            placeholder={placeholderTitle}
            aria-label="Title"
            className="min-w-0 flex-1 bg-transparent font-semibold text-[#1A1917] placeholder:text-[#9A968D] focus:outline-none text-base sm:text-lg"
          />
        )}
        {headerMeta && <div className="shrink-0">{headerMeta}</div>}
      </div>

      {/* Notebook subtle vertical margin rule (desktop & larger cards) */}
      {!isCard && paper.style === 'lined' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 left-8 sm:left-12 w-px"
          style={{
            backgroundColor: `rgba(188, 63, 63, ${Math.min(0.45, paper.lineOpacity * 1.25)})`,
          }}
        />
      )}

      {/* Ruled / Graph writing surface */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        {readOnly ? (
          <div
            className={`h-full w-full overflow-hidden whitespace-pre-wrap text-[#2A2825] ${
              isCard ? 'px-4 sm:px-6 py-2' : 'pl-10 sm:pl-14 pr-4 sm:pr-6 py-2'
            }`}
            style={{
              ...paperPatternStyle,
              fontSize: `${fontSizePx}px`,
              lineHeight: lineHeightPx ? `${lineHeightPx}px` : '1.6',
            }}
          >
            {content || (
              <span className="text-[#A5A197] italic">{placeholderContent}</span>
            )}
          </div>
        ) : (
          <textarea
            value={content}
            onChange={(e) => onContentChange?.(e.target.value)}
            placeholder={placeholderContent}
            aria-label="Writing surface"
            spellCheck
            className={`h-full w-full resize-none bg-transparent text-[#1A1917] placeholder:text-[#A5A197] focus:outline-none overflow-y-auto ${
              isCard ? 'px-4 sm:px-6' : 'pl-10 sm:pl-16 pr-4 sm:pr-6'
            }`}
            style={{
              ...paperPatternStyle,
              fontSize: `${fontSizePx}px`,
              lineHeight: lineHeightPx ? `${lineHeightPx}px` : '1.65',
              paddingTop: lineHeightPx ? `${Math.max(4, Math.round(lineHeightPx * 0.14))}px` : '12px',
              paddingBottom: '24px',
            }}
          />
        )}
      </div>
    </div>
  );
};
