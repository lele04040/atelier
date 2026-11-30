import 'fake-indexeddb/auto';
import { describe, it, expect } from 'vitest';
import { db, saveImage, setSetting, getSetting } from '../src/lib/db';
import { loadDemo } from '../src/lib/demo';
import { createBackup, restoreBackup, isEncrypted, readBackup } from '../src/lib/backup';

describe('Backup and restore', () => {
  it('round-trips data and images, encrypted, and survives a wiped database', async () => {
    await db.items.clear();
    await loadDemo();
    const img = await saveImage(new Blob([new Uint8Array([1, 2, 3, 4])], { type: 'image/png' }), 'cutout');
    const first = (await db.items.toArray())[0];
    await db.items.update(first.id, { cutoutId: img });
    await setSetting('profile', { styles: ['quiet_luxury'] });
    const count = await db.items.count();

    const b = await createBackup({ passphrase: 'geheim-123' });
    expect(isEncrypted(b.bytes)).toBe(true);
    await expect(readBackup(b.bytes)).rejects.toThrow('PASSWORD_REQUIRED');
    await expect(restoreBackup(b.bytes, { passphrase: 'falsch', mode: 'replace' })).rejects.toThrow(/Passwort/);

    await db.items.clear(); await db.images.clear(); await db.settings.clear();
    const meta = await restoreBackup(b.bytes, { passphrase: 'geheim-123', mode: 'replace' });
    expect(meta.counts.items).toBe(count);
    expect(await db.items.count()).toBe(count);
    const back = await db.images.get(img);
    expect(back).toBeTruthy();
    expect(new Uint8Array(await back!.blob.arrayBuffer())).toEqual(new Uint8Array([1, 2, 3, 4]));
    expect((await getSetting<any>('profile', null)).styles).toEqual(['quiet_luxury']);
  });

  it('merges without duplicating', async () => {
    const b = await createBackup();
    const before = await db.items.count();
    await restoreBackup(b.bytes, { mode: 'merge' });
    expect(await db.items.count()).toBe(before);
  });

  it('rejects files that are not ATELIER backups', async () => {
    await expect(readBackup(new Uint8Array([80, 75, 3, 4, 0, 0]))).rejects.toThrow();
  });
});
