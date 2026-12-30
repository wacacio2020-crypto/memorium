import { AttachmentService } from '../services/attachmentService';
import { DriveHttpError, DriveSync, SyncEngine } from '../services/driveSync';
import { GoogleSession } from '../services/googleSession';
import { LockService } from '../services/lockService';
import { NotesRepository } from '../services/notesRepository';
import {
  type AppSettings,
  type Note,
  type Profile,
  type StorageInfo,
  SyncState,
  defaultSettings,
  findNotebook,
} from '../types/models';

export class AppController {
  readonly repo = new NotesRepository();
  readonly session = new GoogleSession();
  readonly lock = new LockService();

  ready = false;
  sync: SyncState = SyncState.SignedOut;
  syncError: string | null = null;
  lastSync: Date | null = null;
  profile: Profile | null = null;
  storage: StorageInfo | null = null;
  settings: AppSettings = defaultSettings();
  attachments: AttachmentService | null = null;

  private drive: DriveSync | null = null;
  private syncTimer: number | null = null;
  private debounceTimer: number | null = null;
  private busy = false;
  private initialized = false;
  private unsubLocal: (() => void) | null = null;
  private listeners = new Set<() => void>();

  subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private notify(): void {
    for (const cb of this.listeners) cb();
  }

  async init(): Promise<void> {
    if (this.initialized) return;
    this.initialized = true;
    await this.repo.init();
    this.settings = await this.repo.loadSettings();
    this.lastSync = await this.repo.lastSync();
    this.lock.load();
    this.ready = true;
    this.notify();

    this.unsubLocal = this.repo.onLocalChange(() => {
      if (this.debounceTimer !== null) window.clearTimeout(this.debounceTimer);
      this.debounceTimer = window.setTimeout(() => {
        void this.syncNow();
      }, 3000);
    });

    try {
      const token = await this.session.restore();
      if (token) await this.attach(token);
    } catch {
      // ignore restore failure
    }
  }

  private async attach(token: string): Promise<void> {
    this.drive = new DriveSync(token);
    this.attachments = new AttachmentService(token);
    try {
      const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const m = (await res.json()) as {
          name?: string;
          email?: string;
          picture?: string;
        };
        this.profile = {
          name: m.name || m.email || 'Você',
          email: m.email || '',
          picture: m.picture,
        };
      }
    } catch {
      // ignore userinfo failure
    }
    if (this.syncTimer !== null) window.clearInterval(this.syncTimer);
    this.syncTimer = window.setInterval(() => {
      void this.syncNow();
    }, 30_000);
    this.notify();
    await this.syncNow();
  }

  async signIn(): Promise<void> {
    const token = await this.session.signIn();
    await this.attach(token);
  }

  async signOut(): Promise<void> {
    if (this.syncTimer !== null) {
      window.clearInterval(this.syncTimer);
      this.syncTimer = null;
    }
    await this.session.signOut();
    this.drive = null;
    this.attachments = null;
    this.profile = null;
    this.storage = null;
    this.sync = SyncState.SignedOut;
    this.syncError = null;
    this.notify();
  }

  async syncNow(): Promise<void> {
    const d = this.drive;
    if (!d || this.busy) return;
    this.busy = true;
    this.sync = SyncState.Syncing;
    this.notify();
    try {
      await new SyncEngine(this.repo, d).run();
      this.settings = await this.repo.loadSettings();
      this.lastSync = new Date();
      this.sync = SyncState.Synced;
      this.syncError = null;
      try {
        this.storage = await d.quota();
      } catch {
        // ignore quota failure
      }
    } catch (e) {
      if (e instanceof DriveHttpError && e.status === 401) {
        this.sync = SyncState.NeedsLogin;
        this.drive = null;
        this.attachments = null;
        this.syncError = 'Sessão expirada. Entre novamente.';
      } else {
        this.sync = SyncState.Error;
        this.syncError = e instanceof Error ? e.message : String(e);
      }
    } finally {
      this.busy = false;
      this.notify();
    }
  }

  async saveSettings(s: AppSettings): Promise<void> {
    this.settings = {
      notebooks: s.notebooks,
      updatedAt: new Date().toISOString(),
    };
    await this.repo.saveSettings(this.settings);
    this.notify();
  }

  async addNotebook(name: string, color: number): Promise<void> {
    const trimmed = name.trim();
    if (!trimmed || findNotebook(this.settings, trimmed)) return;
    await this.saveSettings({
      notebooks: [...this.settings.notebooks, { name: trimmed, color }],
      updatedAt: this.settings.updatedAt,
    });
  }

  async createNote(notebook: string): Promise<Note> {
    return this.repo.create(notebook);
  }

  async deleteForever(noteId: string): Promise<void> {
    const d = this.drive;
    if (d) {
      try {
        await new SyncEngine(this.repo, d).deleteRemote(noteId);
      } catch {
        // ignore remote delete failure
      }
    }
    await this.repo.purge(noteId);
  }

  dispose(): void {
    if (this.syncTimer !== null) window.clearInterval(this.syncTimer);
    if (this.debounceTimer !== null) window.clearTimeout(this.debounceTimer);
    this.unsubLocal?.();
  }
}
