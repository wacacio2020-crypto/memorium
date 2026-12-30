import { Config } from '../lib/config';

interface GisTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GisTokenClient {
  requestAccessToken: (opts?: { prompt?: string }) => void;
}

interface GoogleAccounts {
  oauth2: {
    initTokenClient: (config: {
      client_id: string;
      scope: string;
      callback: (resp: GisTokenResponse) => void;
      error_callback?: (err: { type?: string; message?: string }) => void;
    }) => GisTokenClient;
    revoke: (token: string, done?: () => void) => void;
  };
}

declare global {
  interface Window {
    google?: {
      accounts?: GoogleAccounts;
    };
  }
}

function loadGisScript(): Promise<void> {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', () =>
        reject(new Error('Não foi possível carregar o Google Identity Services.'))
      );
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () =>
      reject(new Error('Não foi possível carregar o Google Identity Services.'));
    document.head.appendChild(script);
  });
}

export class GoogleSession {
  private token: string | null = null;

  async restore(): Promise<string | null> {
    return null;
  }

  async signIn(): Promise<string> {
    if (!Config.webClientId) {
      throw new Error('VITE_GOOGLE_WEB_CLIENT_ID não configurado.');
    }
    await loadGisScript();
    const oauth2 = window.google?.accounts?.oauth2;
    if (!oauth2) {
      throw new Error('Google Identity Services indisponível.');
    }

    return new Promise<string>((resolve, reject) => {
      const client = oauth2.initTokenClient({
        client_id: Config.webClientId,
        scope: Config.scopes.join(' '),
        callback: (resp) => {
          if (resp.error || !resp.access_token) {
            reject(
              new Error(
                resp.error_description || resp.error || 'Autenticação Google cancelada.'
              )
            );
            return;
          }
          this.token = resp.access_token;
          resolve(resp.access_token);
        },
        error_callback: (err) => {
          reject(new Error(err.message || err.type || 'Erro ao autenticar com o Google.'));
        },
      });
      client.requestAccessToken({ prompt: 'consent' });
    });
  }

  async signOut(): Promise<void> {
    if (this.token && window.google?.accounts?.oauth2) {
      const t = this.token;
      await new Promise<void>((resolve) => {
        window.google!.accounts!.oauth2.revoke(t, () => resolve());
      });
    }
    this.token = null;
  }
}
