const K_HASH = 'memorium_pin_hash';
const K_SALT = 'memorium_pin_salt';
const K_BIO = 'memorium_bio';
const K_AFTER = 'memorium_lock_after';

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function deriveKey(pin: string, salt: Uint8Array): Promise<Uint8Array> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(pin),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations: 100000,
      hash: 'SHA-256',
    },
    baseKey,
    256
  );
  return new Uint8Array(bits);
}

export class LockService {
  enabled = false;
  biometricEnabled = false;
  biometricAvailable = false;
  lockAfterSeconds = 0;
  locked = false;

  private fails = 0;
  private blockedUntil: number | null = null;
  private listeners = new Set<() => void>();

  subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private notify(): void {
    for (const cb of this.listeners) cb();
  }

  load(): void {
    this.enabled = localStorage.getItem(K_HASH) !== null;
    this.biometricEnabled = localStorage.getItem(K_BIO) === '1';
    this.lockAfterSeconds = Number.parseInt(localStorage.getItem(K_AFTER) ?? '0', 10) || 0;
    // Mirrors Flutter web behavior (local_auth unavailable on web)
    this.biometricAvailable = false;
    this.locked = this.enabled;
    this.notify();
  }

  async setPin(pin: string): Promise<void> {
    const salt = new Uint8Array(16);
    crypto.getRandomValues(salt);
    const hash = await deriveKey(pin, salt);
    localStorage.setItem(K_SALT, bytesToBase64(salt));
    localStorage.setItem(K_HASH, bytesToBase64(hash));
    this.enabled = true;
    this.notify();
  }

  async checkPin(pin: string): Promise<boolean> {
    const salt = localStorage.getItem(K_SALT);
    const hash = localStorage.getItem(K_HASH);
    if (!salt || !hash) return false;
    const derived = await deriveKey(pin, base64ToBytes(salt));
    return constantTimeEqual(derived, base64ToBytes(hash));
  }

  async tryUnlock(pin: string): Promise<string | null> {
    const now = Date.now();
    if (this.blockedUntil !== null && now < this.blockedUntil) {
      const s = Math.floor((this.blockedUntil - now) / 1000) + 1;
      return `Muitas tentativas. Aguarde ${s}s.`;
    }
    if (await this.checkPin(pin)) {
      this.fails = 0;
      this.blockedUntil = null;
      this.locked = false;
      this.notify();
      return null;
    }
    this.fails += 1;
    if (this.fails >= 5) {
      this.blockedUntil = now + 30_000;
      this.fails = 0;
      return 'Muitas tentativas. Aguarde 30s.';
    }
    return 'PIN incorreto.';
  }

  setBiometric(v: boolean): void {
    this.biometricEnabled = v;
    localStorage.setItem(K_BIO, v ? '1' : '0');
    this.notify();
  }

  setLockAfter(seconds: number): void {
    this.lockAfterSeconds = seconds;
    localStorage.setItem(K_AFTER, String(seconds));
    this.notify();
  }

  disable(): void {
    localStorage.removeItem(K_HASH);
    localStorage.removeItem(K_SALT);
    localStorage.removeItem(K_BIO);
    this.enabled = false;
    this.biometricEnabled = false;
    this.locked = false;
    this.notify();
  }

  lockNow(): void {
    if (!this.enabled) return;
    this.locked = true;
    this.notify();
  }
}
