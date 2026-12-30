export interface Attachment {
  id: string;
  name: string;
  size: number;
  mime: string;
  link: string;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  updatedAt: string; // ISO-8601 UTC
  createdAt: string; // ISO-8601 UTC
  notebook: string;
  tags: string[];
  favorite: boolean;
  deleted: boolean;
  attachments: Attachment[];
}

export interface Notebook {
  name: string;
  color: number; // ARGB integer matching Flutter format (e.g. 0xFF2BA38A)
}

export interface AppSettings {
  notebooks: Notebook[];
  updatedAt: string; // ISO-8601 UTC
}

export interface Profile {
  name: string;
  email: string;
  picture?: string;
}

export interface StorageInfo {
  used: number;
  limit: number | null;
}

export enum SyncState {
  SignedOut = 'signedOut',
  Syncing = 'syncing',
  Synced = 'synced',
  NeedsLogin = 'needsLogin',
  Error = 'error',
}

export enum Section {
  All = 'all',
  Today = 'today',
  Favorites = 'favorites',
  Trash = 'trash',
}

export enum ListMode {
  Recent = 'recent',
  Alpha = 'alpha',
  Favorites = 'favorites',
}

export const NOTEBOOK_PALETTE: number[] = [
  0xff2f6bff,
  0xff2ba38a,
  0xffe5a23b,
  0xffd9645f,
  0xff8b6bd9,
  0xff6b7a90,
];

export function defaultSettings(): AppSettings {
  return {
    notebooks: [
      { name: 'Ideias', color: 0xff2ba38a },
      { name: 'Projetos', color: 0xff2f6bff },
      { name: 'Estudos', color: 0xffe5a23b },
      { name: 'Pessoal', color: 0xffd9645f },
    ],
    updatedAt: new Date(0).toISOString(),
  };
}

export function findNotebook(settings: AppSettings, name: string): Notebook | undefined {
  return settings.notebooks.find((n) => n.name === name);
}

export function normalizeAttachment(raw: Record<string, unknown>): Attachment {
  return {
    id: String(raw.id ?? ''),
    name: typeof raw.name === 'string' ? raw.name : 'arquivo',
    size: typeof raw.size === 'number' ? raw.size : Number(raw.size) || 0,
    mime: typeof raw.mime === 'string' ? raw.mime : 'application/octet-stream',
    link: typeof raw.link === 'string' ? raw.link : '',
  };
}

export function normalizeNote(raw: Record<string, unknown>): Note {
  const updated =
    typeof raw.updatedAt === 'string' && !Number.isNaN(Date.parse(raw.updatedAt))
      ? new Date(raw.updatedAt).toISOString()
      : new Date().toISOString();
  const created =
    typeof raw.createdAt === 'string' && !Number.isNaN(Date.parse(raw.createdAt))
      ? new Date(raw.createdAt).toISOString()
      : updated;
  const tags = Array.isArray(raw.tags)
    ? raw.tags.filter((t): t is string => typeof t === 'string')
    : [];
  const attachments = Array.isArray(raw.attachments)
    ? raw.attachments
        .filter((a): a is Record<string, unknown> => typeof a === 'object' && a !== null)
        .map(normalizeAttachment)
    : [];

  return {
    id: String(raw.id ?? ''),
    title: typeof raw.title === 'string' ? raw.title : '',
    content: typeof raw.content === 'string' ? raw.content : '',
    updatedAt: updated,
    createdAt: created,
    notebook: typeof raw.notebook === 'string' ? raw.notebook : 'Ideias',
    tags,
    favorite: Boolean(raw.favorite),
    deleted: Boolean(raw.deleted),
    attachments,
  };
}

export function normalizeSettings(raw: Record<string, unknown>): AppSettings {
  const notebooks = Array.isArray(raw.notebooks)
    ? raw.notebooks
        .filter((n): n is Record<string, unknown> => typeof n === 'object' && n !== null)
        .map((n) => ({
          name: String(n.name ?? ''),
          color: typeof n.color === 'number' ? n.color : Number(n.color) || 0xff2f6bff,
        }))
        .filter((n) => n.name.length > 0)
    : [];
  const updatedAt =
    typeof raw.updatedAt === 'string' && !Number.isNaN(Date.parse(raw.updatedAt))
      ? new Date(raw.updatedAt).toISOString()
      : new Date(0).toISOString();
  return { notebooks, updatedAt };
}

export function patchNote(note: Note, patch: Partial<Omit<Note, 'id' | 'createdAt'>>): Note {
  return {
    ...note,
    ...patch,
    updatedAt: new Date().toISOString(),
  };
}
