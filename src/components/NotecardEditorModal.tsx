import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Folder as FolderIcon,
  SlidersHorizontal,
  Tag,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Folder, Notecard } from '../types/workspace';
import { formatDesignation } from '../utils/designation';
import { DesignationEditor } from './DesignationEditor';
import { PaperControls } from './PaperControls';
import { PaperSurface } from './PaperSurface';

interface NotecardEditorModalProps {
  card: Notecard;
  folders: Folder[];
  onChange: (updated: Notecard) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export const NotecardEditorModal: React.FC<NotecardEditorModalProps> = ({
  card,
  folders,
  onChange,
  onDelete,
  onClose,
}) => {
  const [activeDrawer, setActiveDrawer] = useState<'none' | 'paper' | 'org'>(
    'none'
  );
  const [zoom, setZoom] = useState(1);
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(1);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const designationText = formatDesignation(card.designation);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#1A1917]/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={`Edit notecard ${card.title || 'Untitled'}`}
    >
      {/* Top Action Bar */}
      <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E2DFD7] bg-[#FCFBF8] px-3 py-2 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 text-xs text-[#6B675E]">
          <span className="font-mono font-medium text-[#1A1917] whitespace-nowrap">
            5×3 Card
          </span>
          {designationText && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[#234B82] truncate">
                {designationText}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Zoom controls */}
          <div className="hidden sm:flex items-center gap-1 rounded-md border border-[#DCD9D0] bg-[#F4F3EF] px-1 py-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.1).toFixed(2))))}
              aria-label="Zoom out card"
              className="flex h-8 w-8 items-center justify-center rounded text-[#57544D] hover:bg-[#EAE8E1] cursor-pointer"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono text-[11px] tabular-nums text-[#57544D] px-1">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.1).toFixed(2))))}
              aria-label="Zoom in card"
              className="flex h-8 w-8 items-center justify-center rounded text-[#57544D] hover:bg-[#EAE8E1] cursor-pointer"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              setActiveDrawer((d) => (d === 'paper' ? 'none' : 'paper'))
            }
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeDrawer === 'paper'
                ? 'bg-[#234B82] text-white'
                : 'border border-[#DCD9D0] bg-[#FCFBF8] text-[#1A1917] hover:bg-[#EAE8E1]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Paper</span>
          </button>

          <button
            type="button"
            onClick={() =>
              setActiveDrawer((d) => (d === 'org' ? 'none' : 'org'))
            }
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeDrawer === 'org'
                ? 'bg-[#234B82] text-white'
                : 'border border-[#DCD9D0] bg-[#FCFBF8] text-[#1A1917] hover:bg-[#EAE8E1]'
            }`}
          >
            <Tag className="h-3.5 w-3.5" />
            <span>Folder &amp; Tag</span>
          </button>

          <button
            type="button"
            onClick={() => onDelete(card.id)}
            aria-label="Delete notecard"
            title="Delete notecard"
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-md border border-[#DCD9D0] bg-[#FCFBF8] text-[#B53D3D] hover:bg-[#B53D3D]/10 transition-colors cursor-pointer"
          >
            <Trash2 className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Done editing"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[#1A1917] px-3.5 text-xs font-medium text-white hover:bg-[#33312D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Check className="h-3.5 w-3.5" />
            <span>Done</span>
          </button>
        </div>
      </div>

      {/* Main Editor Stage + Optional Side/Bottom Inspector */}
      <div className="relative flex flex-1 min-h-0 flex-col lg:flex-row overflow-hidden">
        {/* Card Desk Canvas */}
        <div
          className="flex-1 overflow-auto p-4 sm:p-8 flex items-center justify-center"
          onTouchStart={(e) => {
            if (e.touches.length === 2) {
              const dx = e.touches[0].clientX - e.touches[1].clientX;
              const dy = e.touches[0].clientY - e.touches[1].clientY;
              pinchStartDistRef.current = Math.hypot(dx, dy);
              pinchStartZoomRef.current = zoom;
            }
          }}
          onTouchMove={(e) => {
            if (e.touches.length === 2 && pinchStartDistRef.current) {
              const dx = e.touches[0].clientX - e.touches[1].clientX;
              const dy = e.touches[0].clientY - e.touches[1].clientY;
              const dist = Math.hypot(dx, dy);
              const next = Math.max(
                0.7,
                Math.min(1.6, pinchStartZoomRef.current * (dist / pinchStartDistRef.current))
              );
              setZoom(Number(next.toFixed(2)));
            }
          }}
          onTouchEnd={() => {
            pinchStartDistRef.current = null;
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <div
            className="w-full max-w-[740px] transition-transform duration-150 ease-out origin-center"
            style={{ transform: `scale(${zoom})` }}
          >
            <PaperSurface
              paper={card.paper}
              variant="card-5x3"
              title={card.title}
              content={card.content}
              placeholderTitle="Card title..."
              placeholderContent="Write freely on this 5×3 card..."
              onTitleChange={(title) =>
                onChange({
                  ...card,
                  title,
                  updatedAt: new Date().toISOString(),
                })
              }
              onContentChange={(content) =>
                onChange({
                  ...card,
                  content,
                  updatedAt: new Date().toISOString(),
                })
              }
              headerMeta={
                designationText ? (
                  <span className="font-mono text-xs text-[#234B82] tabular-nums">
                    {designationText}
                  </span>
                ) : undefined
              }
            />
          </div>
        </div>

        {/* Contextual Inspector Panel (Desktop right drawer / Mobile bottom sheet) */}
        {activeDrawer !== 'none' && (
          <div className="shrink-0 w-full lg:w-[360px] max-h-[55vh] lg:max-h-none overflow-y-auto border-t lg:border-t-0 lg:border-l border-[#E2DFD7] bg-[#F4F3EF] p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#1A1917]">
                {activeDrawer === 'paper'
                  ? 'Card Paper Settings'
                  : 'Folder, Designation & Tags'}
              </h3>
              <button
                type="button"
                onClick={() => setActiveDrawer('none')}
                aria-label="Close panel"
                className="flex h-8 w-8 items-center justify-center rounded-md text-[#6B675E] hover:bg-[#EAE8E1] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {activeDrawer === 'paper' ? (
              <PaperControls
                paper={card.paper}
                onChange={(paper) =>
                  onChange({
                    ...card,
                    paper,
                    updatedAt: new Date().toISOString(),
                  })
                }
              />
            ) : (
              <div className="flex flex-col gap-5">
                <div className="flex flex-col gap-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-[#57544D]">
                    <FolderIcon className="h-3.5 w-3.5" />
                    <span>Folder</span>
                  </label>
                  <select
                    value={card.folderId ?? ''}
                    onChange={(e) =>
                      onChange({
                        ...card,
                        folderId: e.target.value || null,
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className="min-h-[42px] w-full rounded-md border border-[#DCD9D0] bg-[#FCFBF8] px-3 py-2 text-xs text-[#1A1917] focus:border-[#234B82] focus:outline-none"
                  >
                    <option value="">Unfiled</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                </div>

                <DesignationEditor
                  designation={card.designation}
                  tags={card.tags}
                  onChangeDesignation={(designation) =>
                    onChange({
                      ...card,
                      designation,
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  onChangeTags={(tags) =>
                    onChange({
                      ...card,
                      tags,
                      updatedAt: new Date().toISOString(),
                    })
                  }
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
