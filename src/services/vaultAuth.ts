const AUTH_KEY = 'vaultline_auth_v1';
const SETTINGS_KEY = 'vaultline_settings_v1';
const PBKDF2_ITERATIONS = 100000;

interface StoredAuthRecord {
  saltHex: string;
  hashHex: string;
  iterations: number;
  hint?: string;
  createdAt: number;
  updatedAt: number;
}

export interface VaultSettings {
  keepDownloadsInsideVault: boolean;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const len = Math.floor(hex.length / 2);
  const out = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function deriveHash(password: string, salt: Uint8Array, iterations: number): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveBits'],
  );
  const saltBuffer = new ArrayBuffer(salt.byteLength);
  new Uint8Array(saltBuffer).set(salt);
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBuffer,
      iterations,
      hash: 'SHA-256',
    },
    keyMaterial,
    256,
  );
  return bytesToHex(new Uint8Array(derivedBits));
}

function readAuthRecord(): StoredAuthRecord | null {
  try {
    const raw = localStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredAuthRecord>;
    if (
      typeof parsed.saltHex === 'string' &&
      typeof parsed.hashHex === 'string' &&
      typeof parsed.iterations === 'number'
    ) {
      return parsed as StoredAuthRecord;
    }
    return null;
  } catch {
    return null;
  }
}

export function hasVaultPassword(): boolean {
  return readAuthRecord() !== null;
}

export function getPasswordHint(): string {
  return readAuthRecord()?.hint ?? '';
}

export async function setVaultPassword(password: string, hint = ''): Promise<void> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const hashHex = await deriveHash(password, salt, PBKDF2_ITERATIONS);
  const now = Date.now();
  const existing = readAuthRecord();

  const record: StoredAuthRecord = {
    saltHex: bytesToHex(salt),
    hashHex,
    iterations: PBKDF2_ITERATIONS,
    hint: hint.trim().slice(0, 120) || undefined,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };

  localStorage.setItem(AUTH_KEY, JSON.stringify(record));
}

export async function verifyVaultPassword(password: string): Promise<boolean> {
  const record = readAuthRecord();
  if (!record) return false;
  try {
    const salt = hexToBytes(record.saltHex);
    const derived = await deriveHash(password, salt, record.iterations);
    return constantTimeEqual(derived, record.hashHex);
  } catch {
    return false;
  }
}

export function clearVaultPassword(): void {
  try {
    localStorage.removeItem(AUTH_KEY);
  } catch {
    // Ignore storage error
  }
}

export function loadVaultSettings(): VaultSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { keepDownloadsInsideVault: true };
    const parsed = JSON.parse(raw) as Partial<VaultSettings>;
    return {
      keepDownloadsInsideVault:
        typeof parsed.keepDownloadsInsideVault === 'boolean'
          ? parsed.keepDownloadsInsideVault
          : true,
    };
  } catch {
    return { keepDownloadsInsideVault: true };
  }
}

export function saveVaultSettings(settings: VaultSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage error
  }
}
