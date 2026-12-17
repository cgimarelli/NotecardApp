export type PaperStyle = 'lined' | 'graph';

export type NotebookSize = '8x10' | '5x7';

export type DesignationPrefix = 'i' | 'n' | 'b' | 'e' | 'c' | 'r';

export interface DesignationMeta {
  prefix: DesignationPrefix;
  label: string;
  description: string;
}

export const DESIGNATION_PREFIXES: Record<DesignationPrefix, DesignationMeta> = {
  i: { prefix: 'i', label: 'Ideas', description: 'Story sparks, plot turns, concepts' },
  n: { prefix: 'n', label: 'Note', description: 'General notes, observations, research' },
  b: { prefix: 'b', label: 'Book', description: 'Manuscript chapters, scenes, outlines' },
  e: { prefix: 'e', label: 'Edits', description: 'Revisions, cuts, structural fixes' },
  c: { prefix: 'c', label: 'Character', description: 'Profiles, arcs, voice, relationships' },
  r: { prefix: 'r', label: 'Random', description: 'Fragments, quotes, stray thoughts' },
};

export interface Designation {
  prefix: DesignationPrefix;
  tag: string;
  /** Manual numeric value (integers or decimals, e.g. 50 or 25.5) for custom ordering */
  order: number | null;
}

export interface PaperSettings {
  style: PaperStyle;
  /** Line spacing in px (used when style === 'lined') */
  lineSpacing: number;
  /** Grid spacing in px (used when style === 'graph') */
  gridSpacing: number;
  /** Line opacity from 0.05 to 0.9 */
  lineOpacity: number;
  /** Grid opacity from 0.05 to 0.9 */
  gridOpacity: number;
}

export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface BrainMapPosition {
  x: number;
  y: number;
}

export interface Notecard {
  id: string;
  title: string;
  content: string;
  folderId: string | null;
  designation: Designation | null;
  tags: string[];
  paper: PaperSettings;
  /** Position on the folder's Brain Map canvas */
  mapPosition: BrainMapPosition;
  createdAt: string;
  updatedAt: string;
}

export interface Notebook {
  id: string;
  title: string;
  size: NotebookSize;
  coverColor: string;
  folderId: string | null;
  designation: Designation | null;
  tags: string[];
  defaultPaper: PaperSettings;
  createdAt: string;
  updatedAt: string;
}

export interface NotebookPage {
  id: string;
  notebookId: string;
  pageNumber: number;
  title: string;
  content: string;
  paper: PaperSettings;
  createdAt: string;
  updatedAt: string;
}

export interface BrainMapConnection {
  id: string;
  folderId: string | null; // null represents Unfiled / All Cards canvas if needed, or folder-scoped
  fromCardId: string;
  toCardId: string;
  label?: string;
  createdAt: string;
}

/**
 * Clean normalized workspace schema mirroring future relational/Supabase tables:
 * folders, notecards, notebooks, notebook_pages, brain_map_connections
 */
export interface WorkspaceData {
  schemaVersion: number;
  folders: Folder[];
  notecards: Notecard[];
  notebooks: Notebook[];
  pages: NotebookPage[];
  connections: BrainMapConnection[];
}
