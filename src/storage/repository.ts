import {
  BrainMapConnection,
  Folder,
  Notecard,
  Notebook,
  NotebookPage,
  PaperSettings,
  WorkspaceData,
} from '../types/workspace';

const STORAGE_KEY = 'folio_card_workspace_v1';

export const DEFAULT_CARD_PAPER: PaperSettings = {
  style: 'lined',
  lineSpacing: 28,
  gridSpacing: 20,
  lineOpacity: 0.24,
  gridOpacity: 0.18,
};

export const DEFAULT_NOTEBOOK_PAPER: PaperSettings = {
  style: 'lined',
  lineSpacing: 30,
  gridSpacing: 22,
  lineOpacity: 0.22,
  gridOpacity: 0.18,
};

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function buildStarterWorkspace(): WorkspaceData {
  const now = new Date().toISOString();
  const storyFolderId = createId('fld');
  const researchFolderId = createId('fld');

  const card1Id = createId('crd');
  const card2Id = createId('crd');
  const card3Id = createId('crd');
  const notebook1Id = createId('nbk');

  const folders: Folder[] = [
    {
      id: storyFolderId,
      name: 'Novel Draft — Winter Harbour',
      parentId: null,
      sortOrder: 0,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: researchFolderId,
      name: 'Field Notes & Clippings',
      parentId: null,
      sortOrder: 1,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const notecards: Notecard[] = [
    {
      id: card1Id,
      title: 'The Lighthouse Keeper’s Ledger',
      content:
        'Midpoint turn: Mara discovers three missing weeks in the harbor logbook.\n\nInstead of reporting it to the port authority, she follows the tide marks to the old boathouse before dawn.',
      folderId: storyFolderId,
      designation: { prefix: 'i', tag: 'story', order: 50 },
      tags: ['midpoint', 'harbour'],
      paper: { ...DEFAULT_CARD_PAPER, style: 'lined', lineSpacing: 28, lineOpacity: 0.25 },
      mapPosition: { x: 120, y: 110 },
      createdAt: now,
      updatedAt: now,
    },
    {
      id: card2Id,
      title: 'Mara Vance — Voice & Habits',
      content:
        'Always carries a stubby cedar pencil in her coat pocket.\nSpeaks in short, practical sentences until she’s nervous — then starts listing exact dates and weather conditions.',
      folderId: storyFolderId,
      designation: { prefix: 'c', tag: 'mara', order: 10 },
      tags: ['protagonist', 'voice'],
      paper: { ...DEFAULT_CARD_PAPER, style: 'graph', gridSpacing: 20, gridOpacity: 0.2 },
      mapPosition: { x: 470, y: 80 },
      createdAt: now,
      updatedAt: now,
    },
    {
      id: card3Id,
      title: 'Cut Opening Weather Monologue',
      content:
        'Trim the two-page storm description at the top of Chapter 1. Start right when the bell buoy stops ringing.',
      folderId: storyFolderId,
      designation: { prefix: 'e', tag: 'ch1', order: 20 },
      tags: ['pacing'],
      paper: { ...DEFAULT_CARD_PAPER, style: 'lined', lineSpacing: 26, lineOpacity: 0.22 },
      mapPosition: { x: 295, y: 340 },
      createdAt: now,
      updatedAt: now,
    },
  ];

  const notebooks: Notebook[] = [
    {
      id: notebook1Id,
      title: 'Winter Harbour — Working Manuscript',
      size: '8x10',
      coverColor: '#234B82',
      folderId: storyFolderId,
      designation: { prefix: 'b', tag: 'draft', order: 1 },
      tags: ['manuscript'],
      defaultPaper: { ...DEFAULT_NOTEBOOK_PAPER },
      createdAt: now,
      updatedAt: now,
    },
  ];

  const pages: NotebookPage[] = [
    {
      id: createId('pg'),
      notebookId: notebook1Id,
      pageNumber: 1,
      title: 'Chapter 1: Low Tide',
      content:
        'The bell buoy off Breakwater Point went quiet at 4:15 a.m., right between two swells.\n\nMara noticed the silence before the foghorn even cleared the headland. She set her mug on the windowsill, pulled on her oilskin, and checked the brass barometer by the door.',
      paper: { ...DEFAULT_NOTEBOOK_PAPER, style: 'lined', lineSpacing: 32, lineOpacity: 0.22 },
      createdAt: now,
      updatedAt: now,
    },
    {
      id: createId('pg'),
      notebookId: notebook1Id,
      pageNumber: 2,
      title: 'Harbour Map & Tide Notes',
      content:
        'North Pier -> 140m to Breakwater -> Old Boathouse (locked from inside).\n\nHigh water at 06:42. Keep the timeline tight between page 1 and the boathouse arrival.',
      paper: { ...DEFAULT_NOTEBOOK_PAPER, style: 'graph', gridSpacing: 22, gridOpacity: 0.2 },
      createdAt: now,
      updatedAt: now,
    },
  ];

  const connections: BrainMapConnection[] = [
    {
      id: createId('con'),
      folderId: storyFolderId,
      fromCardId: card2Id,
      toCardId: card1Id,
      label: 'drives',
      createdAt: now,
    },
    {
      id: createId('con'),
      folderId: storyFolderId,
      fromCardId: card3Id,
      toCardId: card1Id,
      label: 'leads to',
      createdAt: now,
    },
  ];

  return {
    schemaVersion: 1,
    folders,
    notecards,
    notebooks,
    pages,
    connections,
  };
}

/**
 * Storage adapter interface.
 * Implement this interface with a Supabase client later without changing UI components.
 */
export interface WorkspaceRepository {
  load(): WorkspaceData;
  save(data: WorkspaceData): void;
  exportJson(data: WorkspaceData): string;
  importJson(raw: string): WorkspaceData;
}

class LocalStorageWorkspaceRepository implements WorkspaceRepository {
  load(): WorkspaceData {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        const starter = buildStarterWorkspace();
        this.save(starter);
        return starter;
      }
      const parsed = JSON.parse(raw) as Partial<WorkspaceData>;
      return {
        schemaVersion: parsed.schemaVersion ?? 1,
        folders: Array.isArray(parsed.folders) ? parsed.folders : [],
        notecards: Array.isArray(parsed.notecards) ? parsed.notecards : [],
        notebooks: Array.isArray(parsed.notebooks) ? parsed.notebooks : [],
        pages: Array.isArray(parsed.pages) ? parsed.pages : [],
        connections: Array.isArray(parsed.connections) ? parsed.connections : [],
      };
    } catch {
      const fallback = buildStarterWorkspace();
      return fallback;
    }
  }

  save(data: WorkspaceData): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      console.error('Failed to persist workspace to localStorage:', err);
    }
  }

  exportJson(data: WorkspaceData): string {
    return JSON.stringify(data, null, 2);
  }

  importJson(raw: string): WorkspaceData {
    const parsed = JSON.parse(raw) as Partial<WorkspaceData>;
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('Invalid workspace backup file.');
    }
    const normalized: WorkspaceData = {
      schemaVersion: parsed.schemaVersion ?? 1,
      folders: Array.isArray(parsed.folders) ? parsed.folders : [],
      notecards: Array.isArray(parsed.notecards) ? parsed.notecards : [],
      notebooks: Array.isArray(parsed.notebooks) ? parsed.notebooks : [],
      pages: Array.isArray(parsed.pages) ? parsed.pages : [],
      connections: Array.isArray(parsed.connections) ? parsed.connections : [],
    };
    this.save(normalized);
    return normalized;
  }
}

export const workspaceRepository: WorkspaceRepository = new LocalStorageWorkspaceRepository();
