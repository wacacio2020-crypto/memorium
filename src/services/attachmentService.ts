import type { Attachment } from '../types/models';

const MIME_MAP: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  zip: 'application/zip',
  txt: 'text/plain',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

export function mimeForFile(name: string): string {
  const i = name.lastIndexOf('.');
  const ext = i < 0 ? '' : name.slice(i + 1).toLowerCase();
  return MIME_MAP[ext] ?? 'application/octet-stream';
}

export class AttachmentService {
  private folderId: string | null = null;

  constructor(private accessToken: string) {}

  private async ensureFolder(): Promise<string> {
    if (this.folderId) return this.folderId;
    const params = new URLSearchParams({
      q: "name='Memorium' and mimeType='application/vnd.google-apps.folder' and trashed=false",
      fields: 'files(id)',
      pageSize: '1',
    });
    const foundRes = await fetch(
      `https://www.googleapis.com/drive/v3/files?${params.toString()}`,
      { headers: { Authorization: `Bearer ${this.accessToken}` } }
    );
    if (!foundRes.ok) {
      throw new Error(`Falha ao localizar pasta Memorium (${foundRes.status}).`);
    }
    const found = (await foundRes.json()) as { files?: Array<{ id: string }> };
    if (found.files && found.files.length > 0) {
      this.folderId = found.files[0].id;
      return this.folderId;
    }
    const createRes = await fetch(
      'https://www.googleapis.com/drive/v3/files?fields=id',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: 'Memorium',
          mimeType: 'application/vnd.google-apps.folder',
        }),
      }
    );
    if (!createRes.ok) {
      throw new Error(`Falha ao criar pasta Memorium (${createRes.status}).`);
    }
    const created = (await createRes.json()) as { id: string };
    this.folderId = created.id;
    return this.folderId;
  }

  async upload(
    file: File,
    onProgress?: (progress: number) => void
  ): Promise<Attachment> {
    const parentId = await this.ensureFolder();
    const mime = file.type || mimeForFile(file.name);
    const meta = JSON.stringify({ name: file.name, parents: [parentId] });

    if (file.size > 5 * 1024 * 1024) {
      return this.resumableUpload(file, mime, meta, onProgress);
    }

    return new Promise<Attachment>((resolve, reject) => {
      const form = new FormData();
      form.append('metadata', new Blob([meta], { type: 'application/json' }));
      form.append('file', file);

      const xhr = new XMLHttpRequest();
      xhr.open(
        'POST',
        'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,size,mimeType,webViewLink'
      );
      xhr.setRequestHeader('Authorization', `Bearer ${this.accessToken}`);
      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable && ev.total > 0) {
          onProgress?.(ev.loaded / ev.total);
        }
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          const r = JSON.parse(xhr.responseText) as {
            id: string;
            name?: string;
            size?: string;
            mimeType?: string;
            webViewLink?: string;
          };
          resolve({
            id: r.id,
            name: r.name ?? file.name,
            size: Number.parseInt(r.size ?? '', 10) || file.size,
            mime: r.mimeType ?? mime,
            link: r.webViewLink ?? `https://drive.google.com/file/d/${r.id}/view`,
          });
        } else {
          reject(new Error(`Falha no envio (${xhr.status})`));
        }
      };
      xhr.onerror = () => reject(new Error('Erro de rede ao enviar arquivo.'));
      xhr.send(form);
    });
  }

  private async resumableUpload(
    file: File,
    mime: string,
    meta: string,
    onProgress?: (progress: number) => void
  ): Promise<Attachment> {
    const initRes = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,size,mimeType,webViewLink',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json; charset=UTF-8',
          'X-Upload-Content-Type': mime,
          'X-Upload-Content-Length': String(file.size),
        },
        body: meta,
      }
    );
    if (!initRes.ok) {
      throw new Error(`Falha ao iniciar upload resumível (${initRes.status}).`);
    }
    const uploadUrl = initRes.headers.get('Location');
    if (!uploadUrl) {
      throw new Error('Servidor não retornou URL de upload resumível.');
    }

    return new Promise<Attachment>((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PUT', uploadUrl);
      xhr.setRequestHeader('Content-Type', mime);
      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable && ev.total > 0) {
          onProgress?.(ev.loaded / ev.total);
        }
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          const r = JSON.parse(xhr.responseText) as {
            id: string;
            name?: string;
            size?: string;
            mimeType?: string;
            webViewLink?: string;
          };
          resolve({
            id: r.id,
            name: r.name ?? file.name,
            size: Number.parseInt(r.size ?? '', 10) || file.size,
            mime: r.mimeType ?? mime,
            link: r.webViewLink ?? `https://drive.google.com/file/d/${r.id}/view`,
          });
        } else {
          reject(new Error(`Falha no upload resumível (${xhr.status})`));
        }
      };
      xhr.onerror = () => reject(new Error('Erro de rede ao enviar arquivo.'));
      xhr.send(file);
    });
  }

  async delete(fileId: string): Promise<void> {
    try {
      await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${this.accessToken}` },
        }
      );
    } catch {
      // ignore remote deletion failure
    }
  }
}
