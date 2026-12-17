import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Folder as FolderIcon,
  Plus,
  SlidersHorizontal,
  Tag,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  Folder,
  Notebook,
  NotebookPage,
  NotebookSize,
} from '../types/workspace';
import { formatDesignation } from '../utils/designation';
import { DesignationEditor } from './DesignationEditor';
import { PaperControls } from './PaperControls';
import { PaperSurface } from './PaperSurface';

interface NotebookWorkspaceProps {
  notebook: Notebook;
  pages: NotebookPage[];
  folders: Folder[];
  onUpdateNotebook: (updated: Notebook) => void;
  onDeleteNotebook: (id: string) => void;
  onAddPage: (notebookId: string) => NotebookPage;
  onUpdatePage: (updated: NotebookPage) => void;
  onDeletePage: (pageId: string) => void;
  onApplyPaperToAllPages: (notebookId: string, paper: NotebookPage['paper']) => void;
  onBack: () => void;
}

export const NotebookWorkspace: React.FC<NotebookWorkspaceProps> = ({
  notebook,
  pages,
  folders,
  onUpdateNotebook,
  onDeleteNotebook,
  onAddPage,
  onUpdatePage,
  onDeletePage,
  onApplyPaperToAllPages,
  onBack,
}) => {
  const sortedPages = useMemo(
    () => [...pages].sort((a, b) => a.pageNumber - b.pageNumber),
    [pages]
  );

  const [activePageId, setActivePageId] = useState<string>(
    sortedPages[0]?.id ?? ''
  );
  const [drawer, setDrawer] = useState<'none' | 'paper' | 'org'>('none');
  const [zoom, setZoom] = useState(1);

  // Pinch-to-zoom state on the notebook desk surface
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(1);

  const currentPage =
    sortedPages.find((p) => p.id === activePageId) ?? sortedPages[0] ?? null;

  const currentIndex = currentPage
    ? sortedPages.findIndex((p) => p.id === currentPage.id)
    : -1;

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDistRef.current = Math.hypot(dx, dy);
      pinchStartZoomRef.current = zoom;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStartDistRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const scale = dist / pinchStartDistRef.current;
      const next = Math.max(0.65, Math.min(1.75, pinchStartZoomRef.current * scale));
      setZoom(Number(next.toFixed(2)));
    }
  };

  const handleTouchEnd = () => {
    pinchStartDistRef.current = null;
  };

  const handleAddNewPage = () => {
    const created = onAddPage(notebook.id);
    setActivePageId(created.id);
  };

  const handleDeleteCurrentPage = () => {
    if (!currentPage || sortedPages.length <= 1) return;
    const nextTarget =
      sortedPages[currentIndex + 1] ?? sortedPages[currentIndex - 1];
    onDeletePage(currentPage.id);
    if (nextTarget) setActivePageId(nextTarget.id);
  };

  const handleSizeSwitch = (size: NotebookSize) => {
    onUpdateNotebook({
      ...notebook,
      size,
      updatedAt: new Date().toISOString(),
    });
  };

  const designationText = formatDesignation(notebook.designation);

  return (
    <div className="flex h-full flex-col bg-[#EFECE5]">
      {/* Top Notebook Header */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[#E2DFD7] bg-[#FCFBF8] px-3 py-2 sm:px-6">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-md px-2.5 text-xs font-medium text-[#3A3833] hover:bg-[#EAE8E1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>

          <div
            className="h-6 w-2 rounded-xs shrink-0"
            style={{ backgroundColor: notebook.coverColor || '#234B82' }}
            aria-hidden="true"
          />

          <input
            type="text"
            value={notebook.title}
            onChange={(e) =>
              onUpdateNotebook({
                ...notebook,
                title: e.target.value,
                updatedAt: new Date().toISOString(),
              })
            }
            aria-label="Notebook title"
            placeholder="Notebook title..."
            className="min-w-0 max-w-[190px] sm:max-w-[320px] bg-transparent font-display text-base sm:text-lg font-semibold text-[#1A1917] focus:outline-none truncate"
          />

          <span className="hidden md:inline font-mono text-xs text-[#6B675E] whitespace-nowrap">
            {notebook.size}
          </span>
          {designationText && (
            <span className="hidden md:inline font-mono text-xs text-[#234B82] whitespace-nowrap">
              {designationText}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Zoom controls */}
          <div className="hidden sm:flex items-center gap-1 rounded-md border border-[#DCD9D0] bg-[#F4F3EF] px-1 py-0.5">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.1).toFixed(2))))}
              aria-label="Zoom out page"
              className="flex h-8 w-8 items-center justify-center rounded text-[#57544D] hover:bg-[#EAE8E1] cursor-pointer"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="font-mono text-[11px] tabular-nums text-[#57544D] px-1">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.75, Number((z + 0.1).toFixed(2))))}
              aria-label="Zoom in page"
              className="flex h-8 w-8 items-center justify-center rounded text-[#57544D] hover:bg-[#EAE8E1] cursor-pointer"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setDrawer((d) => (d === 'paper' ? 'none' : 'paper'))}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              drawer === 'paper'
                ? 'bg-[#234B82] text-white'
                : 'border border-[#DCD9D0] bg-[#FCFBF8] text-[#1A1917] hover:bg-[#EAE8E1]'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Page Style</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawer((d) => (d === 'org' ? 'none' : 'org'))}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-md px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              drawer === 'org'
                ? 'bg-[#234B82] text-white'
                : 'border border-[#DCD9D0] bg-[#FCFBF8] text-[#1A1917] hover:bg-[#EAE8E1]'
            }`}
          >
            <Tag className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Notebook Details</span>
            <span className="sm:hidden">Details</span>
          </button>
        </div>
      </div>

      {/* Page Navigation Bar */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E2DFD7] bg-[#F4F3EF] px-3 py-1.5 sm:px-6 overflow-x-auto">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={currentIndex <= 0}
            onClick={() => {
              if (currentIndex > 0) {
                setActivePageId(sortedPages[currentIndex - 1].id);
              }
            }}
            aria-label="Previous page"
            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded border border-[#DCD9D0] bg-[#FCFBF8] text-[#3A3833] disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <div className="flex items-center gap-1 overflow-x-auto max-w-[55vw] sm:max-w-[60vw]">
            {sortedPages.map((p, idx) => {
              const active = p.id === currentPage?.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setActivePageId(p.id)}
                  className={`min-h-[36px] rounded px-2.5 py-1 font-mono text-xs tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#234B82] text-white font-medium'
                      : 'bg-[#FCFBF8] border border-[#DCD9D0] text-[#57544D] hover:text-[#1A1917]'
                  }`}
                >
                  p.{idx + 1}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            disabled={currentIndex >= sortedPages.length - 1}
            onClick={() => {
              if (currentIndex < sortedPages.length - 1) {
                setActivePageId(sortedPages[currentIndex + 1].id);
              }
            }}
            aria-label="Next page"
            className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded border border-[#DCD9D0] bg-[#FCFBF8] text-[#3A3833] disabled:opacity-40 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleAddNewPage}
            className="inline-flex min-h-[36px] items-center gap-1 rounded bg-[#234B82] px-3 text-xs font-medium text-white hover:bg-[#1C3D6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Page</span>
          </button>
          {sortedPages.length > 1 && currentPage && (
            <button
              type="button"
              onClick={handleDeleteCurrentPage}
              title="Delete current page"
              aria-label="Delete current page"
              className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded border border-[#DCD9D0] bg-[#FCFBF8] text-[#B53D3D] hover:bg-[#B53D3D]/10 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Content + Inspector */}
      <div className="relative flex flex-1 min-h-0 flex-col lg:flex-row overflow-hidden">
        <div
          className="flex-1 overflow-auto p-4 sm:p-8 flex justify-center items-start"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {currentPage && (
            <div
              className={`w-full transition-transform duration-150 ease-out origin-top ${
                notebook.size === '8x10' ? 'max-w-[740px]' : 'max-w-[540px]'
              }`}
              style={{ transform: `scale(${zoom})` }}
            >
              <PaperSurface
                paper={currentPage.paper}
                variant={notebook.size === '8x10' ? 'notebook-8x10' : 'notebook-5x7'}
                title={currentPage.title}
                content={currentPage.content}
                placeholderTitle={`Page ${currentIndex + 1} heading...`}
                placeholderContent="Write freely on this page..."
                onTitleChange={(title) =>
                  onUpdatePage({
                    ...currentPage,
                    title,
                    updatedAt: new Date().toISOString(),
                  })
                }
                onContentChange={(content) =>
                  onUpdatePage({
                    ...currentPage,
                    content,
                    updatedAt: new Date().toISOString(),
                  })
                }
                headerMeta={
                  <span className="font-mono text-xs tabular-nums text-[#7D7970]">
                    {notebook.size} · Page {currentIndex + 1} of {sortedPages.length}
                  </span>
                }
              />
            </div>
          )}
        </div>

        {/* Side / Bottom Inspector */}
        {drawer !== 'none' && (
          <div className="shrink-0 w-full lg:w-[360px] max-h-[55vh] lg:max-h-none overflow-y-auto border-t lg:border-t-0 lg:border-l border-[#E2DFD7] bg-[#F4F3EF] p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#1A1917]">
                {drawer === 'paper'
                  ? `Page ${currentIndex + 1} Paper Controls`
                  : 'Notebook Settings & Organization'}
              </h3>
              <button
                type="button"
                onClick={() => setDrawer('none')}
                aria-label="Close inspector"
                className="flex h-8 w-8 items-center justify-center rounded-md text-[#6B675E] hover:bg-[#EAE8E1] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {drawer === 'paper' && currentPage ? (
              <PaperControls
                paper={currentPage.paper}
                onChange={(paper) =>
                  onUpdatePage({
                    ...currentPage,
                    paper,
                    updatedAt: new Date().toISOString(),
                  })
                }
                onApplyToAllPages={() =>
                  onApplyPaperToAllPages(notebook.id, currentPage.paper)
                }
              />
            ) : (
              <div className="flex flex-col gap-5">
                {/* Notebook Size Switch */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-[#57544D]">
                    Notebook Format
                  </span>
                  <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#EAE8E1] p-1">
                    {(['8x10', '5x7'] as NotebookSize[]).map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => handleSizeSwitch(sz)}
                        className={`min-h-[38px] rounded-md font-mono text-xs font-medium transition-colors cursor-pointer ${
                          notebook.size === sz
                            ? 'bg-[#FCFBF8] text-[#1A1917] shadow-sm'
                            : 'text-[#6B675E] hover:text-[#1A1917]'
                        }`}
                      >
                        {sz} inches
                      </button>
                    ))}
                  </div>
                </div>

                {/* Folder Assignment */}
                <div className="flex flex-col gap-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-[#57544D]">
                    <FolderIcon className="h-3.5 w-3.5" />
                    <span>Folder</span>
                  </label>
                  <select
                    value={notebook.folderId ?? ''}
                    onChange={(e) =>
                      onUpdateNotebook({
                        ...notebook,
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
                  designation={notebook.designation}
                  tags={notebook.tags}
                  onChangeDesignation={(designation) =>
                    onUpdateNotebook({
                      ...notebook,
                      designation,
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  onChangeTags={(tags) =>
                    onUpdateNotebook({
                      ...notebook,
                      tags,
                      updatedAt: new Date().toISOString(),
                    })
                  }
                />

                <div className="border-t border-[#E2DFD7] pt-4">
                  <button
                    type="button"
                    onClick={() => onDeleteNotebook(notebook.id)}
                    className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-md border border-[#B53D3D]/30 bg-[#FCFBF8] px-4 text-xs font-medium text-[#B53D3D] hover:bg-[#B53D3D]/10 transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete Notebook</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
