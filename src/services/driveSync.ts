import {
  type AppSettings,
  type StorageInfo,
  normalizeNote,
  normalizeSettings,
} from '../types/models';
import type { NotesRepository } from './notesRepository';

interface DriveFile {
  id?: string;
  name?: string;
  modifiedTime?: string;
}

export class DriveHttpError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
    this.name = 'DriveHttpError';
  }
}

export class DriveSync {
  constructor(private accessToken: string) {}

  private async request(url: string, init?: RequestInit): Promise<Response> {
    const headers = new Headers(init?.headers);
    headers.set('Authorization', `Bearer ${this.accessToken}`);
    const res = await fetch(url, { ...init, headers });
    if (!res.ok) {
      const body = await res.text().catch(() => '');
      throw new DriveHttpError(res.status, body || `Erro HTTP ${res.status}`);
    }
    return res;
  }

  async listChanged(since: Date | null): Promise<DriveFile[]> {
    const out: DriveFile[] = [];
    let q = 'trashed=false';
    if (since) {
      q += ` and modifiedTime > '${since.toISOString()}'`;
    }
    let pageToken: string | undefined;
    do {
      const params = new URLSearchParams({
        spaces: 'appDataFolder',
        q,
        pageSize: '100',
        fields: 'nextPageToken,files(id,name,modifiedTime)',
      });
      if (pageToken) params.set('pageToken', pageToken);
      const res = await this.request(
        `https://www.googleapis.com/drive/v3/files?${params.toString()}`
      );
      const data = (await res.json()) as { files?: DriveFile[]; nextPageToken?: string };
      if (data.files) out.push(...data.files);
      pageToken = data.nextPageToken;
    } while (pageToken);
    return out;
  }

  async download(id: string): Promise<string> {
    const res = await this.request(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?alt=media`
    );
    return res.text();
  }

  async upsert(params: { driveId?: string; name: string; json: string }): Promise<string> {
    const boundary = `memorium_${Math.random().toString(36).slice(2)}`;
    const metadata = params.driveId
      ? {}
      : { name: params.name, parents: ['appDataFolder'] };
    const body =
      `--${boundary}\r\n` +
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
      `${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\n` +
      'Content-Type: application/json; charset=UTF-8\r\n\r\n' +
      `${params.json}\r\n` +
      `--${boundary}--`;

    const url = params.driveId
      ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(params.driveId)}?uploadType=multipart`
      : 'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart';
    const method = params.driveId ? 'PATCH' : 'POST';

    const res = await this.request(url, {
      method,
      headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
      body,
    });
    const data = (await res.json()) as { id?: string };
    return params.driveId ?? data.id ?? '';
  }

  async delete(id: string): Promise<void> {
    try {
      await this.request(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}`,
        { method: 'DELETE' }
      );
    } catch {
      // ignore missing/failed remote delete as in Flutter version
    }
  }

  async quota(): Promise<StorageInfo | null> {
    const res = await this.request(
      'https://www.googleapis.com/drive/v3/about?fields=storageQuota'
    );
    const data = (await res.json()) as {
      storageQuota?: { usage?: string; limit?: string };
    };
    const q = data.storageQuota;
    if (!q) return null;
    const used = Number.parseInt(q.usage ?? '0', 10) || 0;
    const limit = q.limit !== undefined ? Number.parseInt(q.limit, 10) : NaN;
    return { used, limit: Number.isNaN(limit) ? null : limit };
  }
}

export class SyncEngine {
  static readonly SETTINGS_FILE = 'settings.json';

  static noteFile(id: string): string {
    return `note_${id}.json`;
  }

  constructor(
    private repo: NotesRepository,
    private drive: DriveSync
  ) {}

  async run(): Promise<void> {
    const since = await this.repo.lastSync();
    const started = new Date();
    const ids = await this.repo.driveIds();

    const remoteSince = since ? new Date(since.getTime() - 10_000) : null;
    const remote = await this.drive.listChanged(remoteSince);

    for (const f of remote) {
      const name = f.name ?? '';
      const id = f.id;
      if (!id) continue;
      if (name.startsWith('note_') && name.endsWith('.json')) {
        const noteId = name.slice(5, -5);
        await this.repo.rememberDriveId(noteId, id);
        ids[noteId] = id;
        const raw = JSON.parse(await this.drive.download(id)) as Record<string, unknown>;
        const incoming = normalizeNote(raw);
        const local = await this.repo.get(incoming.id);
        if (!local || Date.parse(incoming.updatedAt) > Date.parse(local.updatedAt)) {
          await this.repo.putRemote(incoming);
        }
      } else if (name === SyncEngine.SETTINGS_FILE) {
        await this.repo.rememberDriveId('settings', id);
        ids.settings = id;
        const raw = JSON.parse(await this.drive.download(id)) as Record<string, unknown>;
        const incoming = normalizeSettings(raw);
        const local = await this.repo.loadSettings();
        if (Date.parse(incoming.updatedAt) > Date.parse(local.updatedAt)) {
          await this.repo.saveSettings(incoming, false);
        }
      }
    }

    const dirty = await this.repo.changedSince(since);
    for (const n of dirty) {
      const newId = await this.drive.upsert({
        driveId: ids[n.id],
        name: SyncEngine.noteFile(n.id),
        json: JSON.stringify(n),
      });
      if (newId && ids[n.id] !== newId) {
        await this.repo.rememberDriveId(n.id, newId);
      }
    }

    const settings: AppSettings = await this.repo.loadSettings();
    const settingsMs = Date.parse(settings.updatedAt);
    const settingsDirty =
      settingsMs > 0 && (!since || settingsMs > since.getTime());
    if (settingsDirty) {
      const newId = await this.drive.upsert({
        driveId: ids.settings,
        name: SyncEngine.SETTINGS_FILE,
        json: JSON.stringify(settings),
      });
      if (newId && ids.settings !== newId) {
        await this.repo.rememberDriveId('settings', newId);
      }
    }

    await this.repo.setLastSync(started);
  }

  async deleteRemote(noteId: string): Promise<void> {
    const ids = await this.repo.driveIds();
    const id = ids[noteId];
    if (id) {
      await this.drive.delete(id);
      await this.repo.forgetDriveId(noteId);
    }
  }
}
