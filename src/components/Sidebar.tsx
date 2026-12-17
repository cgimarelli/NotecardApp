import React, { useState } from 'react';
import {
  Download,
  Folder as FolderIcon,
  FolderPlus,
  Layers,
  Pencil,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  DesignationPrefix,
  DESIGNATION_PREFIXES,
  Folder,
} from '../types/workspace';

export type FolderSelection = 'all' | 'unfiled' | string;

interface SidebarProps {
  folders: Folder[];
  selectedFolder: FolderSelection;
  onSelectFolder: (id: FolderSelection) => void;
  selectedPrefix: DesignationPrefix | 'all';
  onSelectPrefix: (p: DesignationPrefix | 'all') => void;
  selectedTag: string | null;
  onSelectTag: (tag: string | null) => void;
  allTags: string[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  itemCountsByFolder: Record<string, number>;
  totalItemsCount: number;
  unfiledCount: number;
  onCreateFolder: (name: string, parentId: string | null) => void;
  onRenameFolder: (id: string, name: string) => void;
  onDeleteFolder: (id: string) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onDropItemToFolder?: (
    itemType: 'card' | 'notebook',
    itemId: string,
    folderId: string | null
  ) => void;
  onCloseMobile?: () => void;
}

const PREFIX_LIST: DesignationPrefix[] = ['i', 'n', 'b', 'e', 'c', 'r'];

export const Sidebar: React.FC<SidebarProps> = ({
  folders,
  selectedFolder,
  onSelectFolder,
  selectedPrefix,
  onSelectPrefix,
  selectedTag,
  onSelectTag,
  allTags,
  searchQuery,
  onSearchChange,
  itemCountsByFolder,
  totalItemsCount,
  unfiledCount,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  onExportBackup,
  onImportBackup,
  onDropItemToFolder,
  onCloseMobile,
}) => {
  const [newFolderName, setNewFolderName] = useState('');
  const [addingFolder, setAddingFolder] = useState(false);
  const [addingSubfolderFor, setAddingSubfolderFor] = useState<string | null>(null);
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [dragOverTarget, setDragOverTarget] = useState<string | null>(null);

  const handleDropOnTarget = (e: React.DragEvent, folderId: string | null) => {
    e.preventDefault();
    setDragOverTarget(null);
    if (!onDropItemToFolder) return;
    const itemType = e.dataTransfer.getData('application/x-folio-type') as
      | 'card'
      | 'notebook'
      | '';
    const itemId = e.dataTransfer.getData('application/x-folio-id');
    if ((itemType === 'card' || itemType === 'notebook') && itemId) {
      onDropItemToFolder(itemType, itemId, folderId);
    }
  };

  const handleCreateSubmit = (e: React.FormEvent, parentId: string | null) => {
    e.preventDefault();
    const clean = newFolderName.trim();
    if (!clean) return;
    onCreateFolder(clean, parentId);
    setNewFolderName('');
    setAddingFolder(false);
    setAddingSubfolderFor(null);
  };

  const handleRenameSubmit = (e: React.FormEvent, id: string) => {
    e.preventDefault();
    const clean = editingName.trim();
    if (clean) {
      onRenameFolder(id, clean);
    }
    setEditingFolderId(null);
  };

  const renderFolderTree = (parentId: string | null, depth = 0) => {
    const children = folders
      .filter((f) => f.parentId === parentId)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));

    return children.map((folder) => {
      const isSelected = selectedFolder === folder.id;
      const isEditing = editingFolderId === folder.id;
      const count = itemCountsByFolder[folder.id] ?? 0;

      return (
        <div key={folder.id}>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverTarget(folder.id);
            }}
            onDragLeave={() => setDragOverTarget(null)}
            onDrop={(e) => handleDropOnTarget(e, folder.id)}
            className={`group flex items-center justify-between gap-1 rounded-md px-2 py-1.5 text-sm transition-colors ${
              dragOverTarget === folder.id
                ? 'bg-[#234B82]/20 ring-1 ring-[#234B82] text-[#234B82]'
                : isSelected
                  ? 'bg-[#234B82]/10 text-[#234B82] font-medium'
                  : 'text-[#3A3833] hover:bg-[#EAE8E1]/70'
            }`}
            style={{ paddingLeft: `${8 + depth * 14}px` }}
          >
            {isEditing ? (
              <form
                onSubmit={(e) => handleRenameSubmit(e, folder.id)}
                className="flex flex-1 items-center gap-1"
              >
                <input
                  type="text"
                  value={editingName}
                  onChange={(e) => setEditingName(e.target.value)}
                  autoFocus
                  onBlur={(e) => handleRenameSubmit(e, folder.id)}
                  className="min-h-[32px] w-full rounded border border-[#234B82] bg-[#FCFBF8] px-2 text-xs text-[#1A1917] focus:outline-none"
                />
              </form>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onSelectFolder(folder.id);
                    onCloseMobile?.();
                  }}
                  className="flex min-h-[36px] min-w-0 flex-1 items-center gap-2 text-left cursor-pointer"
                >
                  <FolderIcon className="h-4 w-4 shrink-0 opacity-75" />
                  <span className="truncate">{folder.name}</span>
                </button>
                <div className="flex shrink-0 items-center gap-1">
                  <span className="font-mono text-[11px] tabular-nums text-[#8E8A80] group-hover:hidden">
                    {count}
                  </span>
                  <div className="hidden group-hover:flex items-center gap-0.5">
                    <button
                      type="button"
                      title="New subfolder"
                      aria-label={`New subfolder in ${folder.name}`}
                      onClick={() => {
                        setAddingSubfolderFor(folder.id);
                        setAddingFolder(false);
                        setNewFolderName('');
                      }}
                      className="flex h-7 w-7 items-center justify-center rounded text-[#6B675E] hover:bg-[#DCD9D0] hover:text-[#1A1917] cursor-pointer"
                    >
                      <FolderPlus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Rename folder"
                      aria-label={`Rename ${folder.name}`}
                      onClick={() => {
                        setEditingFolderId(folder.id);
                        setEditingName(folder.name);
                      }}
                      className="flex h-7 w-7 items-center justify-center rounded text-[#6B675E] hover:bg-[#DCD9D0] hover:text-[#1A1917] cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Delete folder"
                      aria-label={`Delete ${folder.name}`}
                      onClick={() => onDeleteFolder(folder.id)}
                      className="flex h-7 w-7 items-center justify-center rounded text-[#6B675E] hover:bg-[#DCD9D0] hover:text-[#B53D3D] cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          {addingSubfolderFor === folder.id && (
            <form
              onSubmit={(e) => handleCreateSubmit(e, folder.id)}
              className="my-1 flex items-center gap-1 pr-2"
              style={{ paddingLeft: `${22 + depth * 14}px` }}
            >
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Subfolder name..."
                autoFocus
                className="min-h-[34px] flex-1 rounded border border-[#234B82] bg-[#FCFBF8] px-2 text-xs text-[#1A1917] focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[34px] rounded bg-[#234B82] px-2.5 text-xs font-medium text-white cursor-pointer"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => setAddingSubfolderFor(null)}
                className="flex h-8 w-8 items-center justify-center rounded text-[#6B675E] hover:bg-[#EAE8E1] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </form>
          )}

          {renderFolderTree(folder.id, depth + 1)}
        </div>
      );
    });
  };

  return (
    <aside className="flex h-full flex-col bg-[#F4F3EF] border-r border-[#E2DFD7]">
      {/* Mobile Header inside drawer */}
      {onCloseMobile && (
        <div className="flex items-center justify-between border-b border-[#E2DFD7] px-4 py-3 lg:hidden">
          <span className="font-display text-lg font-semibold text-[#1A1917]">
            Folio &amp; Card
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-[#57544D] hover:bg-[#EAE8E1]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      )}

      {/* Search */}
      <div className="p-3 border-b border-[#E6E3DC]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8E8A80]" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search cards, notebooks, tags..."
            aria-label="Search workspace"
            className="min-h-[40px] w-full rounded-md border border-[#DCD9D0] bg-[#FCFBF8] pl-8 pr-3 text-xs text-[#1A1917] placeholder:text-[#9A968D] focus:border-[#234B82] focus:outline-none"
          />
        </div>
      </div>

      {/* Scrollable organization tree */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {/* Folders */}
        <section>
          <div className="mb-2 flex items-center justify-between px-2">
            <h2 className="text-xs font-semibold text-[#57544D]">Folders</h2>
            <button
              type="button"
              onClick={() => {
                setAddingFolder((v) => !v);
                setAddingSubfolderFor(null);
                setNewFolderName('');
              }}
              className="inline-flex min-h-[32px] items-center gap-1 rounded px-2 text-xs font-medium text-[#234B82] hover:bg-[#234B82]/10 transition-colors cursor-pointer"
            >
              <FolderPlus className="h-3.5 w-3.5" />
              <span>New</span>
            </button>
          </div>

          {addingFolder && (
            <form
              onSubmit={(e) => handleCreateSubmit(e, null)}
              className="mb-2 flex items-center gap-1 px-1"
            >
              <input
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="Folder name..."
                autoFocus
                className="min-h-[36px] flex-1 rounded border border-[#234B82] bg-[#FCFBF8] px-2.5 text-xs text-[#1A1917] focus:outline-none"
              />
              <button
                type="submit"
                className="min-h-[36px] rounded bg-[#234B82] px-3 text-xs font-medium text-white cursor-pointer"
              >
                Add
              </button>
            </form>
          )}

          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => {
                onSelectFolder('all');
                onCloseMobile?.();
              }}
              className={`flex min-h-[38px] w-full items-center justify-between rounded-md px-2 py-1.5 text-sm transition-colors cursor-pointer ${
                selectedFolder === 'all'
                  ? 'bg-[#234B82]/10 text-[#234B82] font-medium'
                  : 'text-[#3A3833] hover:bg-[#EAE8E1]/70'
              }`}
            >
              <span className="flex items-center gap-2">
                <Layers className="h-4 w-4 opacity-75" />
                <span>All Workspace</span>
              </span>
              <span className="font-mono text-[11px] tabular-nums text-[#8E8A80]">
                {totalItemsCount}
              </span>
            </button>

            <button
              type="button"
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverTarget('unfiled');
              }}
              onDragLeave={() => setDragOverTarget(null)}
              onDrop={(e) => handleDropOnTarget(e, null)}
              onClick={() => {
                onSelectFolder('unfiled');
                onCloseMobile?.();
              }}
              className={`flex min-h-[38px] w-full items-center justify-between rounded-md px-2 py-1.5 text-sm transition-colors cursor-pointer ${
                dragOverTarget === 'unfiled'
                  ? 'bg-[#234B82]/20 ring-1 ring-[#234B82] text-[#234B82]'
                  : selectedFolder === 'unfiled'
                    ? 'bg-[#234B82]/10 text-[#234B82] font-medium'
                    : 'text-[#3A3833] hover:bg-[#EAE8E1]/70'
              }`}
            >
              <span className="flex items-center gap-2">
                <FolderIcon className="h-4 w-4 opacity-60" />
                <span>Unfiled</span>
              </span>
              <span className="font-mono text-[11px] tabular-nums text-[#8E8A80]">
                {unfiledCount}
              </span>
            </button>

            {renderFolderTree(null, 0)}
          </div>
        </section>

        {/* Designation Prefixes */}
        <section>
          <div className="mb-2 flex items-center justify-between px-2">
            <h2 className="text-xs font-semibold text-[#57544D]">
              Designations
            </h2>
            {selectedPrefix !== 'all' && (
              <button
                type="button"
                onClick={() => onSelectPrefix('all')}
                className="text-xs text-[#234B82] hover:underline cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-1 px-1">
            {PREFIX_LIST.map((prefix) => {
              const meta = DESIGNATION_PREFIXES[prefix];
              const active = selectedPrefix === prefix;
              return (
                <button
                  key={prefix}
                  type="button"
                  onClick={() => {
                    onSelectPrefix(active ? 'all' : prefix);
                    onCloseMobile?.();
                  }}
                  className={`flex min-h-[36px] items-center gap-2 rounded-md px-2.5 py-1.5 text-xs transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#234B82] text-white font-medium'
                      : 'bg-[#EAE8E1]/60 text-[#3A3833] hover:bg-[#EAE8E1]'
                  }`}
                >
                  <span className="font-mono font-semibold">{prefix}.</span>
                  <span className="truncate">{meta.label}</span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Tags */}
        {allTags.length > 0 && (
          <section>
            <div className="mb-2 flex items-center justify-between px-2">
              <h2 className="text-xs font-semibold text-[#57544D]">Tags</h2>
              {selectedTag && (
                <button
                  type="button"
                  onClick={() => onSelectTag(null)}
                  className="text-xs text-[#234B82] hover:underline cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5 px-2">
              {allTags.map((tag) => {
                const active = selectedTag === tag;
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      onSelectTag(active ? null : tag);
                      onCloseMobile?.();
                    }}
                    className={`min-h-[32px] rounded px-2 py-1 text-xs transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#234B82] text-white font-medium'
                        : 'text-[#57544D] hover:bg-[#EAE8E1] hover:text-[#1A1917]'
                    }`}
                  >
                    #{tag}
                  </button>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* Footer Backup / Restore Actions */}
      <div className="border-t border-[#E2DFD7] p-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExportBackup}
          className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-md border border-[#DCD9D0] bg-[#FCFBF8] px-2.5 text-xs font-medium text-[#3A3833] hover:bg-[#EAE8E1] transition-colors whitespace-nowrap cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          <span>Export JSON</span>
        </button>
        <label className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-md border border-[#DCD9D0] bg-[#FCFBF8] px-2.5 text-xs font-medium text-[#3A3833] hover:bg-[#EAE8E1] transition-colors whitespace-nowrap cursor-pointer">
          <Upload className="h-3.5 w-3.5" />
          <span>Import</span>
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportBackup(file);
              e.target.value = '';
            }}
          />
        </label>
      </div>
    </aside>
  );
};
