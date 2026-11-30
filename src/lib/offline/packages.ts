import catalog from '@/content/offline/packages.json';
import { audioRepository } from '../storage/audioRepository';
import { openDatabase } from '../storage/database';
import { commitTransaction } from '../storage/transaction';
import {
  isGuest,
  localOperation,
  storageGeneration,
} from '../storage/storageSession';
import { verifyBlob } from './integrity';
import type { ContentPackage, PackageResource } from './types';

export const contentPackages: ContentPackage[] = catalog;
export const packageKey = (item: PackageResource) =>
  `asset:${item.src}:${item.sha256}`;
const receiptKey = (pack: ContentPackage) =>
  `offline-package:${pack.id}:${pack.version}`;
const currentKey = (pack: ContentPackage) => `offline-current:${pack.id}`;
const pending = new Set<string>();
export interface PackageProgress {
  completed: number;
  total: number;
  bytes: number;
  totalBytes: number;
}

async function read(item: PackageResource) {
  return audioRepository.read({
    ...item,
    id: item.id,
    title: '',
    transcript: '',
  });
}

/** Rehash actual bytes on every audit. A receipt is never evidence of availability. */
export async function inspectPackage(pack: ContentPackage) {
  let completed = 0;
  let bytes = 0;
  for (const item of pack.resources) {
    if (await verifyBlob(await read(item), item)) {
      completed++;
      bytes += item.bytes;
    }
  }
  const db = await openDatabase();
  try {
    const saved = await db.get('preferences', receiptKey(pack));
    const current = await db.get('preferences', currentKey(pack));
    const version =
      saved && typeof saved === 'object' && 'version' in saved
        ? saved.version
        : undefined;
    return {
      completed,
      bytes,
      ready:
        !isGuest() &&
        pack.resources.length > 0 &&
        completed === pack.resources.length &&
        version === pack.version,
      previousVersion: typeof current === 'string' && current !== pack.version,
    };
  } finally {
    db.close();
  }
}

/** Stage immutable files; commit the receipt only after every mandatory file verifies. */
export async function downloadPackage(
  pack: ContentPackage,
  signal: AbortSignal,
  onProgress: (progress: PackageProgress) => void,
) {
  if (isGuest()) throw new Error('Chế độ khách không lưu gói ngoại tuyến.');
  if (!pack.resources.length)
    throw new Error('Gói không có tài nguyên bắt buộc.');
  if (pending.has(pack.id)) throw new Error('Gói đang được tải.');
  pending.add(pack.id);
  const generation = storageGeneration();
  const check = () => {
    signal.throwIfAborted();
    if (isGuest() || storageGeneration() !== generation)
      throw new Error('Phiên lưu trữ đã thay đổi.');
  };
  try {
    const state = await inspectPackage(pack);
    check();
    const estimate = await navigator.storage?.estimate?.();
    const remaining = pack.bytes - state.bytes;
    if (
      estimate?.quota !== undefined &&
      estimate.usage !== undefined &&
      estimate.quota - estimate.usage < remaining * 1.1
    )
      throw new DOMException(
        'Không đủ dung lượng cho gói mới; bản cũ được giữ nguyên.',
        'QuotaExceededError',
      );
    let completed = 0;
    let bytes = 0;
    onProgress({
      completed,
      bytes,
      total: pack.resources.length,
      totalBytes: pack.bytes,
    });
    for (const item of pack.resources) {
      check();
      if (!(await verifyBlob(await read(item), item))) {
        // Include checksum: even publishers reusing a URL cannot overwrite a prior version.
        await audioRepository.download(
          { ...item, id: packageKey(item), title: '', transcript: '' },
          signal,
          item,
        );
      }
      check();
      bytes += item.bytes;
      onProgress({
        completed: ++completed,
        bytes,
        total: pack.resources.length,
        totalBytes: pack.bytes,
      });
    }
    const verified = await inspectPackage(pack);
    check();
    if (verified.completed !== pack.resources.length)
      throw new Error('Bản lưu chưa đầy đủ hoặc đã bị thu hồi.');
    const saved = await localOperation(
      async () => {
        check();
        const db = await openDatabase();
        try {
          const tx = db.transaction('preferences', 'readwrite');
          await commitTransaction(tx, async () => {
            await tx.store.put({ version: pack.version }, receiptKey(pack));
            await tx.store.put(pack.version, currentKey(pack));
          });
        } finally {
          db.close();
        }
        return true;
      },
      false,
      generation,
    );
    if (!saved) throw new Error('Phiên lưu trữ đã thay đổi.');
    check();
  } finally {
    pending.delete(pack.id);
  }
}

export function downloadError(error: unknown) {
  if (
    error &&
    typeof error === 'object' &&
    'name' in error &&
    error.name === 'QuotaExceededError'
  )
    return 'Không đủ dung lượng. Hãy giải phóng bộ nhớ hoặc chọn gói nhỏ hơn rồi thử lại. Bản cũ và các tệp tải xong được giữ lại.';
  return 'Chưa tải đủ gói. Kiểm tra kết nối và quyền lưu trữ rồi thử lại. Các tệp tải xong được giữ lại.';
}
