import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  BookOpen,
  Folder as FolderIcon,
  Layers,
  Map as MapIcon,
  Menu,
  Plus,
  X,
} from 'lucide-react';
import { BrainMapCanvas } from './components/BrainMapCanvas';
import { NotecardEditorModal } from './components/NotecardEditorModal';
import { NotebookWorkspace } from './components/NotebookWorkspace';
import { buildPaperBackgroundStyle } from './components/PaperSurface';
import { FolderSelection, Sidebar } from './components/Sidebar';
import {
  createId,
  DEFAULT_CARD_PAPER,
  DEFAULT_NOTEBOOK_PAPER,
  workspaceRepository,
} from './storage/repository';
import {
  DesignationPrefix,
  Folder,
  Notecard,
  Notebook,
  NotebookPage,
  NotebookSize,
  PaperStyle,
  WorkspaceData,
} from './types/workspace';
import { compareDesignations, formatDesignation } from './utils/designation';

type WorkspaceView = 'desk' | 'map' | 'cards' | 'notebooks';
type SortMode = 'designation' | 'updated' | 'title';

const NOTEBOOK_COVERS = [
  { name: 'Cobalt', hex: '#234B82' },
  { name: 'Pine', hex: '#2B5443' },
  { name: 'Oxblood', hex: '#6E3535' },
  { name: 'Charcoal', hex: '#2E2D2A' },
  { name: 'Ochre', hex: '#7A6032' },
];

export default function App() {
  const [data, setData] = useState<WorkspaceData>(() =>
    workspaceRepository.load()
  );

  const [view, setView] = useState<WorkspaceView>('desk');
  const [sortMode, setSortMode] = useState<SortMode>('designation');
  const [selectedFolder, setSelectedFolder] = useState<FolderSelection>('all');
  const [selectedPrefix, setSelectedPrefix] = useState<
    DesignationPrefix | 'all'
  >('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [activeNotebookId, setActiveNotebookId] = useState<string | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [showNewNotebookModal, setShowNewNotebookModal] = useState(false);
  const [newNbTitle, setNewNbTitle] = useState('');
  const [newNbSize, setNewNbSize] = useState<NotebookSize>('8x10');
  const [newNbStyle, setNewNbStyle] = useState<PaperStyle>('lined');
  const [newNbColor, setNewNbColor] = useState(NOTEBOOK_COVERS[0].hex);

  const [notice, setNotice] = useState<string | null>(null);

  // Persist every change automatically to localStorage
  useEffect(() => {
    workspaceRepository.save(data);
  }, [data]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 3200);
    return () => clearTimeout(t);
  }, [notice]);

  // Derived tag list across cards & notebooks
  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const c of data.notecards) {
      c.tags.forEach((t) => set.add(t));
    }
    for (const n of data.notebooks) {
      n.tags.forEach((t) => set.add(t));
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [data.notecards, data.notebooks]);

  // Folder counts
  const { itemCountsByFolder, unfiledCount, totalItemsCount } = useMemo(() => {
    const counts: Record<string, number> = {};
    let unfiled = 0;

    for (const c of data.notecards) {
      if (c.folderId) {
        counts[c.folderId] = (counts[c.folderId] ?? 0) + 1;
      } else {
        unfiled += 1;
      }
    }
    for (const n of data.notebooks) {
      if (n.folderId) {
        counts[n.folderId] = (counts[n.folderId] ?? 0) + 1;
      } else {
        unfiled += 1;
      }
    }

    return {
      itemCountsByFolder: counts,
      unfiledCount: unfiled,
      totalItemsCount: data.notecards.length + data.notebooks.length,
    };
  }, [data.notecards, data.notebooks]);

  // Collect descendant folder IDs when filtering by a parent folder
  const activeFolderIds = useMemo(() => {
    if (selectedFolder === 'all' || selectedFolder === 'unfiled') return null;
    const ids = new Set<string>([selectedFolder]);
    let added = true;
    while (added) {
      added = false;
      for (const f of data.folders) {
        if (f.parentId && ids.has(f.parentId) && !ids.has(f.id)) {
          ids.add(f.id);
          added = true;
        }
      }
    }
    return ids;
  }, [selectedFolder, data.folders]);

  const matchesFilters = (item: {
    title: string;
    folderId: string | null;
    designation: Notecard['designation'];
    tags: string[];
    extraText?: string;
  }) => {
    if (selectedFolder === 'unfiled' && item.folderId !== null) return false;
    if (
      activeFolderIds &&
      (!item.folderId || !activeFolderIds.has(item.folderId))
    ) {
      return false;
    }

    if (
      selectedPrefix !== 'all' &&
      item.designation?.prefix !== selectedPrefix
    ) {
      return false;
    }

    if (selectedTag && !item.tags.includes(selectedTag)) {
      return false;
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const desig = formatDesignation(item.designation).toLowerCase();
      const haystack = [
        item.title,
        item.extraText ?? '',
        desig,
        ...item.tags,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }

    return true;
  };

  const filteredCards = useMemo(() => {
    const list = data.notecards.filter((c) =>
      matchesFilters({
        title: c.title,
        folderId: c.folderId,
        designation: c.designation,
        tags: c.tags,
        extraText: c.content,
      })
    );
    return [...list].sort((a, b) => {
      if (sortMode === 'designation') {
        const cmp = compareDesignations(a.designation, b.designation);
        if (cmp !== 0) return cmp;
      }
      if (sortMode === 'title') {
        return a.title.localeCompare(b.title);
      }
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [
    data.notecards,
    selectedFolder,
    activeFolderIds,
    selectedPrefix,
    selectedTag,
    searchQuery,
    sortMode,
  ]);

  const filteredNotebooks = useMemo(() => {
    const list = data.notebooks.filter((n) => {
      const pagesText = data.pages
        .filter((p) => p.notebookId === n.id)
        .map((p) => `${p.title} ${p.content}`)
        .join(' ');
      return matchesFilters({
        title: n.title,
        folderId: n.folderId,
        designation: n.designation,
        tags: n.tags,
        extraText: pagesText,
      });
    });

    return [...list].sort((a, b) => {
      if (sortMode === 'designation') {
        const cmp = compareDesignations(a.designation, b.designation);
        if (cmp !== 0) return cmp;
      }
      if (sortMode === 'title') {
        return a.title.localeCompare(b.title);
      }
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [
    data.notebooks,
    data.pages,
    selectedFolder,
    activeFolderIds,
    selectedPrefix,
    selectedTag,
    searchQuery,
    sortMode,
  ]);

  // Folder Actions
  const handleCreateFolder = (name: string, parentId: string | null) => {
    const now = new Date().toISOString();
    const newFolder: Folder = {
      id: createId('fld'),
      name,
      parentId,
      sortOrder: data.folders.length,
      createdAt: now,
      updatedAt: now,
    };
    setData((prev) => ({
      ...prev,
      folders: [...prev.folders, newFolder],
    }));
    setSelectedFolder(newFolder.id);
  };

  const handleRenameFolder = (id: string, name: string) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      folders: prev.folders.map((f) =>
        f.id === id ? { ...f, name, updatedAt: now } : f
      ),
    }));
  };

  const handleDeleteFolder = (id: string) => {
    setData((prev) => ({
      ...prev,
      folders: prev.folders
        .filter((f) => f.id !== id)
        .map((f) => (f.parentId === id ? { ...f, parentId: null } : f)),
      notecards: prev.notecards.map((c) =>
        c.folderId === id ? { ...c, folderId: null } : c
      ),
      notebooks: prev.notebooks.map((n) =>
        n.folderId === id ? { ...n, folderId: null } : n
      ),
    }));
    if (selectedFolder === id) setSelectedFolder('all');
  };

  // Notecard Actions
  const createNotecard = (position?: { x: number; y: number }) => {
    const now = new Date().toISOString();
    const folderId =
      selectedFolder !== 'all' && selectedFolder !== 'unfiled'
        ? selectedFolder
        : null;

    const indexInFolder = data.notecards.filter(
      (c) => c.folderId === folderId
    ).length;

    const defaultPos = position ?? {
      x: 80 + (indexInFolder % 4) * 300,
      y: 80 + Math.floor(indexInFolder / 4) * 200,
    };

    const card: Notecard = {
      id: createId('crd'),
      title: '',
      content: '',
      folderId,
      designation:
        selectedPrefix !== 'all'
          ? { prefix: selectedPrefix, tag: '', order: null }
          : null,
      tags: selectedTag ? [selectedTag] : [],
      paper: { ...DEFAULT_CARD_PAPER },
      mapPosition: defaultPos,
      createdAt: now,
      updatedAt: now,
    };

    setData((prev) => ({
      ...prev,
      notecards: [card, ...prev.notecards],
    }));
    setActiveCardId(card.id);
  };

  const updateNotecard = (updated: Notecard) => {
    setData((prev) => ({
      ...prev,
      notecards: prev.notecards.map((c) => (c.id === updated.id ? updated : c)),
    }));
  };

  const deleteNotecard = (id: string) => {
    setData((prev) => ({
      ...prev,
      notecards: prev.notecards.filter((c) => c.id !== id),
      connections: prev.connections.filter(
        (conn) => conn.fromCardId !== id && conn.toCardId !== id
      ),
    }));
    if (activeCardId === id) setActiveCardId(null);
  };

  // Notebook Actions
  const handleCreateNotebook = (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const folderId =
      selectedFolder !== 'all' && selectedFolder !== 'unfiled'
        ? selectedFolder
        : null;

    const notebookId = createId('nbk');
    const paper = { ...DEFAULT_NOTEBOOK_PAPER, style: newNbStyle };

    const notebook: Notebook = {
      id: notebookId,
      title: newNbTitle.trim() || 'Untitled Notebook',
      size: newNbSize,
      coverColor: newNbColor,
      folderId,
      designation:
        selectedPrefix !== 'all'
          ? { prefix: selectedPrefix, tag: '', order: null }
          : null,
      tags: selectedTag ? [selectedTag] : [],
      defaultPaper: paper,
      createdAt: now,
      updatedAt: now,
    };

    const firstPage: NotebookPage = {
      id: createId('pg'),
      notebookId,
      pageNumber: 1,
      title: '',
      content: '',
      paper: { ...paper },
      createdAt: now,
      updatedAt: now,
    };

    setData((prev) => ({
      ...prev,
      notebooks: [notebook, ...prev.notebooks],
      pages: [...prev.pages, firstPage],
    }));

    setShowNewNotebookModal(false);
    setNewNbTitle('');
    setActiveNotebookId(notebookId);
  };

  const updateNotebook = (updated: Notebook) => {
    setData((prev) => ({
      ...prev,
      notebooks: prev.notebooks.map((n) => (n.id === updated.id ? updated : n)),
    }));
  };

  const deleteNotebook = (id: string) => {
    setData((prev) => ({
      ...prev,
      notebooks: prev.notebooks.filter((n) => n.id !== id),
      pages: prev.pages.filter((p) => p.notebookId !== id),
    }));
    if (activeNotebookId === id) setActiveNotebookId(null);
  };

  const addNotebookPage = (notebookId: string): NotebookPage => {
    const now = new Date().toISOString();
    const nb = data.notebooks.find((n) => n.id === notebookId);
    const existing = data.pages.filter((p) => p.notebookId === notebookId);
    const lastPage = existing.sort((a, b) => a.pageNumber - b.pageNumber).at(-1);
    const nextNum = lastPage ? lastPage.pageNumber + 1 : 1;

    const page: NotebookPage = {
      id: createId('pg'),
      notebookId,
      pageNumber: nextNum,
      title: '',
      content: '',
      paper: lastPage
        ? { ...lastPage.paper }
        : { ...(nb?.defaultPaper ?? DEFAULT_NOTEBOOK_PAPER) },
      createdAt: now,
      updatedAt: now,
    };

    setData((prev) => ({
      ...prev,
      pages: [...prev.pages, page],
    }));
    return page;
  };

  const updateNotebookPage = (updated: NotebookPage) => {
    setData((prev) => ({
      ...prev,
      pages: prev.pages.map((p) => (p.id === updated.id ? updated : p)),
    }));
  };

  const deleteNotebookPage = (pageId: string) => {
    setData((prev) => ({
      ...prev,
      pages: prev.pages.filter((p) => p.id !== pageId),
    }));
  };

  const applyPaperToAllPages = (
    notebookId: string,
    paper: NotebookPage['paper']
  ) => {
    const now = new Date().toISOString();
    setData((prev) => ({
      ...prev,
      notebooks: prev.notebooks.map((n) =>
        n.id === notebookId
          ? { ...n, defaultPaper: { ...paper }, updatedAt: now }
          : n
      ),
      pages: prev.pages.map((p) =>
        p.notebookId === notebookId
          ? { ...p, paper: { ...paper }, updatedAt: now }
          : p
      ),
    }));
    setNotice('Applied paper style to every page in this notebook.');
  };

  // Brain Map Actions
  const handleMoveCard = (cardId: string, pos: { x: number; y: number }) => {
    setData((prev) => ({
      ...prev,
      notecards: prev.notecards.map((c) =>
        c.id === cardId ? { ...c, mapPosition: pos } : c
      ),
    }));
  };

  const handleBatchMoveCards = (
    updates: Array<{ id: string; x: number; y: number }>
  ) => {
    const map = new Map(updates.map((u) => [u.id, { x: u.x, y: u.y }]));
    setData((prev) => ({
      ...prev,
      notecards: prev.notecards.map((c) => {
        const nextPos = map.get(c.id);
        return nextPos ? { ...c, mapPosition: nextPos } : c;
      }),
    }));
  };

  const handleCreateConnection = (fromCardId: string, toCardId: string) => {
    const exists = data.connections.some(
      (c) =>
        (c.fromCardId === fromCardId && c.toCardId === toCardId) ||
        (c.fromCardId === toCardId && c.toCardId === fromCardId)
    );
    if (exists) return;

    const folderId =
      selectedFolder !== 'all' && selectedFolder !== 'unfiled'
        ? selectedFolder
        : null;

    setData((prev) => ({
      ...prev,
      connections: [
        ...prev.connections,
        {
          id: createId('con'),
          folderId,
          fromCardId,
          toCardId,
          createdAt: new Date().toISOString(),
        },
      ],
    }));
  };

  // Backup Export / Import
  const handleExportBackup = () => {
    const json = workspaceRepository.exportJson(data);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `folio-card-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice('Workspace JSON exported.');
  };

  const handleImportBackup = async (file: File) => {
    try {
      const text = await file.text();
      const imported = workspaceRepository.importJson(text);
      setData(imported);
      setActiveCardId(null);
      setActiveNotebookId(null);
      setNotice('Backup imported successfully.');
    } catch {
      setNotice('Could not import file — invalid workspace JSON.');
    }
  };

  const handleDropItemToFolder = (
    itemType: 'card' | 'notebook',
    itemId: string,
    folderId: string | null
  ) => {
    const now = new Date().toISOString();
    if (itemType === 'card') {
      setData((prev) => ({
        ...prev,
        notecards: prev.notecards.map((c) =>
          c.id === itemId ? { ...c, folderId, updatedAt: now } : c
        ),
      }));
    } else {
      setData((prev) => ({
        ...prev,
        notebooks: prev.notebooks.map((n) =>
          n.id === itemId ? { ...n, folderId, updatedAt: now } : n
        ),
      }));
    }
    const targetLabel = folderId
      ? folderNameById.get(folderId) ?? 'folder'
      : 'Unfiled';
    setNotice(`Moved to ${targetLabel}.`);
  };

  const activeCard =
    data.notecards.find((c) => c.id === activeCardId) ?? null;
  const activeNotebook =
    data.notebooks.find((n) => n.id === activeNotebookId) ?? null;

  const activeFolderLabel =
    selectedFolder === 'all'
      ? 'All Workspace'
      : selectedFolder === 'unfiled'
        ? 'Unfiled'
        : data.folders.find((f) => f.id === selectedFolder)?.name ?? 'Folder';

  const folderNameById = useMemo(
    () => new Map(data.folders.map((f) => [f.id, f.name])),
    [data.folders]
  );

  // Fullscreen Notebook Reader/Writer View
  if (activeNotebook) {
    const nbPages = data.pages.filter((p) => p.notebookId === activeNotebook.id);
    return (
      <div className="h-dvh w-screen overflow-hidden">
        <NotebookWorkspace
          notebook={activeNotebook}
          pages={nbPages}
          folders={data.folders}
          onUpdateNotebook={updateNotebook}
          onDeleteNotebook={deleteNotebook}
          onAddPage={addNotebookPage}
          onUpdatePage={updateNotebookPage}
          onDeletePage={deleteNotebookPage}
          onApplyPaperToAllPages={applyPaperToAllPages}
          onBack={() => setActiveNotebookId(null)}
        />
        {notice && (
          <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-md bg-[#1A1917] px-4 py-2 text-xs text-white shadow-lg">
            {notice}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-dvh w-screen flex-col overflow-hidden bg-[#F4F3EF] text-[#1A1917]">
      {/* Clean 3-Zone Top Bar */}
      <header className="flex h-[52px] shrink-0 items-center justify-between gap-4 sm:gap-8 border-b border-[#E2DFD7] bg-[#FCFBF8] px-3 sm:px-6">
        {/* Zone 1: Brand Wordmark + Mobile Sidebar Drawer Trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            aria-label="Open folders and tags"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md text-[#3A3833] hover:bg-[#EAE8E1] lg:hidden cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>
          <span className="font-display text-lg font-semibold tracking-tight text-[#1A1917] whitespace-nowrap shrink-0">
            Folio &amp; Card
          </span>
        </div>

        {/* Zone 2: Single-line View Navigation */}
        <nav
          aria-label="Workspace views"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#57544D]"
        >
          {(
            [
              { id: 'desk', label: 'Desk' },
              { id: 'map', label: 'Brain Map' },
              { id: 'cards', label: 'Notecards' },
              { id: 'notebooks', label: 'Notebooks' },
            ] as const
          ).map((tab) => {
            const active = view === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setView(tab.id)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'text-[#1A1917] underline decoration-[#234B82] decoration-2 underline-offset-6'
                    : 'hover:text-[#1A1917]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => createNotecard()}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md bg-[#234B82] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1C3D6B] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New 5×3 Card</span>
          </button>
        </div>
      </header>

      {/* Main Split Layout */}
      <div className="flex flex-1 min-h-0 overflow-hidden">
        {/* Desktop Sidebar */}
        <div className="hidden lg:block w-[272px] shrink-0 h-full">
          <Sidebar
            folders={data.folders}
            selectedFolder={selectedFolder}
            onSelectFolder={setSelectedFolder}
            selectedPrefix={selectedPrefix}
            onSelectPrefix={setSelectedPrefix}
            selectedTag={selectedTag}
            onSelectTag={setSelectedTag}
            allTags={allTags}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            itemCountsByFolder={itemCountsByFolder}
            totalItemsCount={totalItemsCount}
            unfiledCount={unfiledCount}
            onCreateFolder={handleCreateFolder}
            onRenameFolder={handleRenameFolder}
            onDeleteFolder={handleDeleteFolder}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onDropItemToFolder={handleDropItemToFolder}
          />
        </div>

        {/* Mobile Drawer Sidebar */}
        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-[#1A1917]/40 backdrop-blur-xs"
              onClick={() => setMobileSidebarOpen(false)}
            />
            <div className="relative z-10 h-full w-[82vw] max-w-[320px] shadow-xl">
              <Sidebar
                folders={data.folders}
                selectedFolder={selectedFolder}
                onSelectFolder={setSelectedFolder}
                selectedPrefix={selectedPrefix}
                onSelectPrefix={setSelectedPrefix}
                selectedTag={selectedTag}
                onSelectTag={setSelectedTag}
                allTags={allTags}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                itemCountsByFolder={itemCountsByFolder}
                totalItemsCount={totalItemsCount}
                unfiledCount={unfiledCount}
                onCreateFolder={handleCreateFolder}
                onRenameFolder={handleRenameFolder}
                onDeleteFolder={handleDeleteFolder}
                onExportBackup={handleExportBackup}
                onImportBackup={handleImportBackup}
                onCloseMobile={() => setMobileSidebarOpen(false)}
              />
            </div>
          </div>
        )}

        {/* Workspace Content */}
        <main className="flex-1 min-w-0 flex flex-col overflow-hidden pb-[60px] md:pb-0">
          {view === 'map' ? (
            <BrainMapCanvas
              cards={filteredCards}
              connections={data.connections}
              folderName={activeFolderLabel}
              onMoveCard={handleMoveCard}
              onBatchMoveCards={handleBatchMoveCards}
              onOpenCard={(id) => setActiveCardId(id)}
              onCreateCardAt={(pos) => createNotecard(pos)}
              onCreateConnection={handleCreateConnection}
              onUpdateConnectionLabel={(connId, label) => {
                setData((prev) => ({
                  ...prev,
                  connections: prev.connections.map((c) =>
                    c.id === connId ? { ...c, label } : c
                  ),
                }));
              }}
              onDeleteConnection={(connId) => {
                setData((prev) => ({
                  ...prev,
                  connections: prev.connections.filter((c) => c.id !== connId),
                }));
              }}
            />
          ) : (
            <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-8 sm:py-6">
              <div className="mx-auto max-w-[1160px] space-y-8">
                {/* Workspace Sub-header & Actions */}
                <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2DFD7] pb-4">
                  <div className="min-w-0">
                    <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#1A1917] tracking-tight truncate">
                      {activeFolderLabel}
                    </h1>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#6B675E]">
                      <span className="font-mono tabular-nums">
                        {filteredCards.length}{' '}
                        {filteredCards.length === 1 ? 'notecard' : 'notecards'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {filteredNotebooks.length}{' '}
                        {filteredNotebooks.length === 1
                          ? 'notebook'
                          : 'notebooks'}
                      </span>
                      {selectedPrefix !== 'all' && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-[#234B82]">
                            Prefix {selectedPrefix}.
                          </span>
                        </>
                      )}
                      {selectedTag && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#234B82]">#{selectedTag}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="inline-flex items-center gap-1.5 rounded-md border border-[#DCD9D0] bg-[#FCFBF8] px-2.5 py-1.5">
                      <ArrowUpDown className="h-3.5 w-3.5 text-[#6B675E]" />
                      <select
                        value={sortMode}
                        onChange={(e) => setSortMode(e.target.value as SortMode)}
                        aria-label="Sort items"
                        className="bg-transparent text-xs font-medium text-[#1A1917] focus:outline-none cursor-pointer"
                      >
                        <option value="designation">Order by Designation</option>
                        <option value="updated">Recently Edited</option>
                        <option value="title">Alphabetical</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => setView('map')}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#DCD9D0] bg-[#FCFBF8] px-3 text-xs font-medium text-[#1A1917] hover:bg-[#EAE8E1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <MapIcon className="h-3.5 w-3.5 text-[#234B82]" />
                      <span>Open Brain Map</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowNewNotebookModal(true)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-md border border-[#DCD9D0] bg-[#FCFBF8] px-3 text-xs font-medium text-[#1A1917] hover:bg-[#EAE8E1] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <BookOpen className="h-3.5 w-3.5 text-[#234B82]" />
                      <span>New Notebook</span>
                    </button>
                  </div>
                </div>

                {/* Notebooks Section */}
                {(view === 'desk' || view === 'notebooks') && (
                  <section className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-semibold text-[#3A3833]">
                        Notebooks
                      </h2>
                      <button
                        type="button"
                        onClick={() => setShowNewNotebookModal(true)}
                        className="text-xs font-medium text-[#234B82] hover:underline cursor-pointer"
                      >
                        + Create 8×10 or 5×7
                      </button>
                    </div>

                    {filteredNotebooks.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-[#D6D2C8] bg-[#FCFBF8]/60 p-6 text-center text-xs text-[#7D7970]">
                        No notebooks match this view yet. Create an 8×10 or 5×7
                        notebook to start writing pages.
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                        {filteredNotebooks.map((nb) => {
                          const pageCount = data.pages.filter(
                            (p) => p.notebookId === nb.id
                          ).length;
                          const desig = formatDesignation(nb.designation);
                          const folderName = nb.folderId
                            ? folderNameById.get(nb.folderId)
                            : null;

                          return (
                            <button
                              key={nb.id}
                              type="button"
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData(
                                  'application/x-folio-type',
                                  'notebook'
                                );
                                e.dataTransfer.setData(
                                  'application/x-folio-id',
                                  nb.id
                                );
                              }}
                              onClick={() => setActiveNotebookId(nb.id)}
                              className="paper-sheet paper-sheet-hover group flex items-stretch overflow-hidden rounded-lg border border-[#E2DFD7] text-left cursor-pointer"
                            >
                              {/* Spine accent */}
                              <div
                                className="w-3.5 shrink-0"
                                style={{ backgroundColor: nb.coverColor }}
                                aria-hidden="true"
                              />
                              <div className="flex flex-1 min-w-0 flex-col justify-between gap-3 p-4">
                                <div>
                                  <div className="flex items-center justify-between gap-2 text-xs text-[#6B675E]">
                                    <span className="font-mono font-medium">
                                      {nb.size}
                                    </span>
                                    {desig && (
                                      <span className="font-mono text-[#234B82] tabular-nums truncate">
                                        {desig}
                                      </span>
                                    )}
                                  </div>
                                  <h3 className="mt-1.5 font-display text-lg font-semibold text-[#1A1917] group-hover:text-[#234B82] transition-colors truncate">
                                    {nb.title}
                                  </h3>
                                </div>

                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#6B675E]">
                                  <span className="font-mono tabular-nums">
                                    {pageCount}{' '}
                                    {pageCount === 1 ? 'page' : 'pages'}
                                  </span>
                                  {folderName && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="truncate max-w-[140px]">
                                        {folderName}
                                      </span>
                                    </>
                                  )}
                                  {nb.tags.slice(0, 2).map((t) => (
                                    <React.Fragment key={t}>
                                      <span aria-hidden="true">·</span>
                                      <span>#{t}</span>
                                    </React.Fragment>
                                  ))}
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </section>
                )}

                {/* 5x3 Notecards Section */}
                {(view === 'desk' || view === 'cards') && (
                  <section className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="text-sm font-semibold text-[#3A3833]">
                        5×3 Notecards
                      </h2>
                      <button
                        type="button"
                        onClick={() => createNotecard()}
                        className="text-xs font-medium text-[#234B82] hover:underline cursor-pointer"
                      >
                        + New 5×3 Card
                      </button>
                    </div>

                    {filteredCards.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-[#D6D2C8] bg-[#FCFBF8]/60 p-8 text-center">
                        <p className="text-sm font-medium text-[#3A3833]">
                          No notecards in this view
                        </p>
                        <p className="mt-1 text-xs text-[#7D7970]">
                          Create a 5×3 landscape card with lined or graph paper.
                        </p>
                        <button
                          type="button"
                          onClick={() => createNotecard()}
                          className="mt-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-md bg-[#234B82] px-4 text-xs font-medium text-white hover:bg-[#1C3D6B] cursor-pointer"
                        >
                          <Plus className="h-4 w-4" />
                          <span>Write a 5×3 Notecard</span>
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                        {filteredCards.map((card) => {
                          const desig = formatDesignation(card.designation);
                          const folderName = card.folderId
                            ? folderNameById.get(card.folderId)
                            : null;
                          const previewPattern = buildPaperBackgroundStyle({
                            ...card.paper,
                            lineSpacing: Math.max(
                              18,
                              Math.round(card.paper.lineSpacing * 0.8)
                            ),
                            gridSpacing: Math.max(
                              12,
                              Math.round(card.paper.gridSpacing * 0.85)
                            ),
                          });

                          return (
                            <button
                              key={card.id}
                              type="button"
                              draggable
                              onDragStart={(e) => {
                                e.dataTransfer.setData(
                                  'application/x-folio-type',
                                  'card'
                                );
                                e.dataTransfer.setData(
                                  'application/x-folio-id',
                                  card.id
                                );
                              }}
                              onClick={() => setActiveCardId(card.id)}
                              className="paper-sheet paper-sheet-hover group flex aspect-[5/3] flex-col overflow-hidden rounded-lg border border-[#E2DFD7] text-left cursor-pointer"
                            >
                              {/* Red index rule */}
                              <div
                                className="flex shrink-0 items-center justify-between gap-2 px-4 py-2.5"
                                style={{
                                  borderBottom:
                                    '1.5px solid rgba(188, 63, 63, 0.28)',
                                }}
                              >
                                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-[#1A1917] group-hover:text-[#234B82] transition-colors">
                                  {card.title || 'Untitled Card'}
                                </span>
                                {desig && (
                                  <span className="shrink-0 font-mono text-xs font-medium text-[#234B82] tabular-nums">
                                    {desig}
                                  </span>
                                )}
                              </div>

                              {/* Lined or Graph Body Preview */}
                              <div
                                className="flex-1 overflow-hidden px-4 py-2 text-xs leading-[1.6] text-[#3A3833] whitespace-pre-wrap"
                                style={previewPattern}
                              >
                                {card.content || (
                                  <span className="italic text-[#A5A197]">
                                    Tap to write freely...
                                  </span>
                                )}
                              </div>

                              {/* Clean Unboxed Footer Metadata */}
                              {(folderName || card.tags.length > 0) && (
                                <div className="flex shrink-0 items-center gap-2 border-t border-[#EAE8E1] bg-[#FCFBF8] px-4 py-1.5 text-[11px] text-[#7D7970] truncate">
                                  {folderName && (
                                    <span className="truncate">
                                      {folderName}
                                    </span>
                                  )}
                                  {card.tags.map((t, idx) => (
                                    <React.Fragment key={t}>
                                      {(folderName || idx > 0) && (
                                        <span aria-hidden="true">·</span>
                                      )}
                                      <span>#{t}</span>
                                    </React.Fragment>
                                  ))}
                                </div>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </section>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Mobile Bottom Thumb-Zone Navigation (<= 56px) */}
      <nav
        aria-label="Mobile workspace navigation"
        className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-4 items-center border-t border-[#E2DFD7] bg-[#FCFBF8]/95 backdrop-blur-md pb-safe md:hidden"
      >
        <button
          type="button"
          onClick={() => setView('desk')}
          className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer ${
            view === 'desk' ? 'text-[#234B82]' : 'text-[#6B675E]'
          }`}
        >
          <Layers className="h-5 w-5" />
          <span>Desk</span>
        </button>

        <button
          type="button"
          onClick={() => setView('map')}
          className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer ${
            view === 'map' ? 'text-[#234B82]' : 'text-[#6B675E]'
          }`}
        >
          <MapIcon className="h-5 w-5" />
          <span>Brain Map</span>
        </button>

        <button
          type="button"
          onClick={() => setView('notebooks')}
          className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer ${
            view === 'notebooks' ? 'text-[#234B82]' : 'text-[#6B675E]'
          }`}
        >
          <BookOpen className="h-5 w-5" />
          <span>Notebooks</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileSidebarOpen(true)}
          className="flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-[#6B675E] cursor-pointer"
        >
          <FolderIcon className="h-5 w-5" />
          <span>Folders</span>
        </button>
      </nav>

      {/* Focused 5x3 Notecard Modal */}
      {activeCard && (
        <NotecardEditorModal
          card={activeCard}
          folders={data.folders}
          onChange={updateNotecard}
          onDelete={deleteNotecard}
          onClose={() => setActiveCardId(null)}
        />
      )}

      {/* New Notebook Creation Modal */}
      {showNewNotebookModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1A1917]/45 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Create new notebook"
        >
          <form
            onSubmit={handleCreateNotebook}
            className="w-full max-w-md rounded-xl border border-[#DCD9D0] bg-[#FCFBF8] p-6 shadow-xl space-y-5"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#1A1917]">
                New Notebook
              </h2>
              <button
                type="button"
                onClick={() => setShowNewNotebookModal(false)}
                aria-label="Close"
                className="flex h-9 w-9 items-center justify-center rounded-md text-[#6B675E] hover:bg-[#EAE8E1] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-medium text-[#57544D]">
                Notebook Title
              </label>
              <input
                type="text"
                value={newNbTitle}
                onChange={(e) => setNewNbTitle(e.target.value)}
                placeholder="e.g. Chapter Drafts, Field Journal"
                autoFocus
                className="min-h-[42px] rounded-md border border-[#DCD9D0] bg-[#F4F3EF] px-3 text-sm text-[#1A1917] focus:border-[#234B82] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#57544D]">
                  Dimensions
                </span>
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#EAE8E1] p-1">
                  {(['8x10', '5x7'] as NotebookSize[]).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setNewNbSize(sz)}
                      className={`min-h-[38px] rounded-md font-mono text-xs font-medium cursor-pointer ${
                        newNbSize === sz
                          ? 'bg-[#FCFBF8] text-[#1A1917] shadow-sm'
                          : 'text-[#6B675E]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-[#57544D]">
                  Default Paper
                </span>
                <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#EAE8E1] p-1">
                  {(['lined', 'graph'] as PaperStyle[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setNewNbStyle(st)}
                      className={`min-h-[38px] rounded-md text-xs font-medium capitalize cursor-pointer ${
                        newNbStyle === st
                          ? 'bg-[#FCFBF8] text-[#1A1917] shadow-sm'
                          : 'text-[#6B675E]'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-medium text-[#57544D]">
                Spine Cloth
              </span>
              <div className="flex items-center gap-3">
                {NOTEBOOK_COVERS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setNewNbColor(c.hex)}
                    aria-label={c.name}
                    className={`h-8 w-8 rounded-full border-2 transition-transform cursor-pointer ${
                      newNbColor === c.hex
                        ? 'scale-110 border-[#1A1917]'
                        : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewNotebookModal(false)}
                className="min-h-[42px] rounded-md border border-[#DCD9D0] px-4 text-xs font-medium text-[#57544D] hover:bg-[#EAE8E1] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[42px] rounded-md bg-[#234B82] px-5 text-xs font-medium text-white hover:bg-[#1C3D6B] cursor-pointer"
              >
                Create Notebook
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Subtle status notice */}
      {notice && (
        <div className="fixed bottom-16 md:bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-md bg-[#1A1917] px-4 py-2 text-xs text-white shadow-lg">
          {notice}
        </div>
      )}
    </div>
  );
}
