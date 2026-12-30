import {
  type AppSettings,
  type Note,
  defaultSettings,
  normalizeNote,
  normalizeSettings,
} from '../types/models';

const DB_NAME = 'memorium.db';
const DB_VERSION = 1;
const STORE_NOTES = 'notes';
const STORE_META = 'meta';

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    const v = ch === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NOTES)) {
        db.createObjectStore(STORE_NOTES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_META)) {
        db.createObjectStore(STORE_META);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function reqPromise<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export class NotesRepository {
  private db: IDBDatabase | null = null;
  private localListeners = new Set<() => void>();
  private notesListeners = new Set<(notes: Note[]) => void>();

  async init(): Promise<void> {
    if (!this.db) {
      this.db = await openDatabase();
    }
  }

  private ensureDb(): IDBDatabase {
    if (!this.db) throw new Error('Banco de dados local ainda não inicializado.');
    return this.db;
  }

  onLocalChange(cb: () => void): () => void {
    this.localListeners.add(cb);
    return () => this.localListeners.delete(cb);
  }

  onNotesChange(cb: (notes: Note[]) => void): () => void {
    this.notesListeners.add(cb);
    this.getAll().then(cb).catch(() => cb([]));
    return () => this.notesListeners.delete(cb);
  }

  private emitLocal(): void {
    for (const cb of this.localListeners) cb();
  }

  private async emitNotes(): Promise<void> {
    const notes = await this.getAll();
    for (const cb of this.notesListeners) cb(notes);
  }

  async getAll(): Promise<Note[]> {
    const db = this.ensureDb();
    const tx = db.transaction(STORE_NOTES, 'readonly');
    const store = tx.objectStore(STORE_NOTES);
    const rows = (await reqPromise(store.getAll())) as Record<string, unknown>[];
    return rows
      .map(normalizeNote)
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
  }

  async get(id: string): Promise<Note | null> {
    const db = this.ensureDb();
    const tx = db.transaction(STORE_NOTES, 'readonly');
    const row = (await reqPromise(tx.objectStore(STORE_NOTES).get(id))) as
      | Record<string, unknown>
      | undefined;
    return row ? normalizeNote(row) : null;
  }

  async create(notebook: string): Promise<Note> {
    const now = new Date().toISOString();
    const note: Note = {
      id: generateId(),
      title: '',
      content: '',
      updatedAt: now,
      createdAt: now,
      notebook,
      tags: [],
      favorite: false,
      deleted: false,
      attachments: [],
    };
    await this.putRaw(note);
    await this.emitNotes();
    this.emitLocal();
    return note;
  }

  async update(note: Note): Promise<void> {
    await this.putRaw(note);
    await this.emitNotes();
    this.emitLocal();
  }

  async putRemote(note: Note): Promise<void> {
    await this.putRaw(note);
    await this.emitNotes();
  }

  private async putRaw(note: Note): Promise<void> {
    const db = this.ensureDb();
    const tx = db.transaction(STORE_NOTES, 'readwrite');
    await reqPromise(tx.objectStore(STORE_NOTES).put(note));
  }

  async purge(id: string): Promise<void> {
    const db = this.ensureDb();
    const tx = db.transaction(STORE_NOTES, 'readwrite');
    await reqPromise(tx.objectStore(STORE_NOTES).delete(id));
    await this.emitNotes();
  }

  async changedSince(since: Date | null): Promise<Note[]> {
    const all = await this.getAll();
    if (!since) return all;
    const ms = since.getTime();
    return all.filter((n) => Date.parse(n.updatedAt) > ms);
  }

  private async getMeta<T>(key: string): Promise<T | undefined> {
    const db = this.ensureDb();
    const tx = db.transaction(STORE_META, 'readonly');
    return (await reqPromise(tx.objectStore(STORE_META).get(key))) as T | undefined;
  }

  private async setMeta<T>(key: string, value: T): Promise<void> {
    const db = this.ensureDb();
    const tx = db.transaction(STORE_META, 'readwrite');
    await reqPromise(tx.objectStore(STORE_META).put(value, key));
  }

  async lastSync(): Promise<Date | null> {
    const v = await this.getMeta<{ at?: string }>('sync');
    if (!v?.at) return null;
    const t = Date.parse(v.at);
    return Number.isNaN(t) ? null : new Date(t);
  }

  async setLastSync(date: Date): Promise<void> {
    await this.setMeta('sync', { at: date.toISOString() });
  }

  async driveIds(): Promise<Record<string, string>> {
    const v = await this.getMeta<Record<string, string>>('driveIds');
    return v ? { ...v } : {};
  }

  async rememberDriveId(key: string, id: string): Promise<void> {
    const ids = await this.driveIds();
    ids[key] = id;
    await this.setMeta('driveIds', ids);
  }

  async forgetDriveId(key: string): Promise<void> {
    const ids = await this.driveIds();
    delete ids[key];
    await this.setMeta('driveIds', ids);
  }

  async loadSettings(): Promise<AppSettings> {
    const v = await this.getMeta<Record<string, unknown>>('settings');
    return v ? normalizeSettings(v) : defaultSettings();
  }

  async saveSettings(settings: AppSettings, fromUser = true): Promise<void> {
    await this.setMeta('settings', settings);
    if (fromUser) this.emitLocal();
  }
}
