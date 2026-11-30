// App lock: PIN (PBKDF2 hash, never stored in clear) + optional Face ID / Touch ID via a local passkey.
// Honest limit: this protects the app UI; the data itself is protected by the device lock and encrypted backups.
import { getSetting, setSetting } from './db';

export interface LockConfig { enabled: boolean; salt: string; hash: string; credId?: string; failed?: number; until?: number }

const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function hashPin(pin: string, salt: Uint8Array) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt as BufferSource, iterations: 210_000, hash: 'SHA-256' }, key, 256);
  return b64(new Uint8Array(bits));
}

export const getLock = () => getSetting<LockConfig | null>('lock', null);

export async function setPin(pin: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const prev = await getLock();
  await setSetting('lock', { enabled: true, salt: b64(salt), hash: await hashPin(pin, salt), credId: prev?.credId } satisfies LockConfig);
}

export async function checkPin(pin: string): Promise<'ok' | 'wrong' | 'wait'> {
  const l = await getLock();
  if (!l?.enabled) return 'ok';
  if (l.until && Date.now() < l.until) return 'wait';
  const ok = (await hashPin(pin, unb64(l.salt))) === l.hash;
  const failed = ok ? 0 : (l.failed ?? 0) + 1;
  await setSetting('lock', { ...l, failed, until: failed >= 5 ? Date.now() + 30_000 * (failed - 4) : undefined });
  return ok ? 'ok' : 'wrong';
}

export async function disableLock() {
  await setSetting('lock', null);
}

export const biometricsAvailable = async () => {
  try { return !!(window.PublicKeyCredential && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable())); } catch { return false; }
};

export async function enrollBiometrics(): Promise<boolean> {
  const l = await getLock();
  if (!l) return false;
  const cred = (await navigator.credentials.create({
    publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: 'ATELIER', id: location.hostname },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'atelier', displayName: 'ATELIER' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
      timeout: 60000,
    },
  })) as PublicKeyCredential | null;
  if (!cred) return false;
  await setSetting('lock', { ...l, credId: b64(new Uint8Array(cred.rawId)) });
  return true;
}

export async function unlockBiometric(): Promise<boolean> {
  const l = await getLock();
  if (!l?.credId) return false;
  try {
    const r = await navigator.credentials.get({
      publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: 'public-key', id: unb64(l.credId) as BufferSource }], userVerification: 'required', timeout: 60000 },
    });
    return !!r;
  } catch {
    return false;
  }
}
