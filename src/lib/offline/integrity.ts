import type { PackageResource } from './types';

export async function verifyBlob(
  blob: Blob | undefined,
  expected: Pick<PackageResource, 'bytes' | 'sha256'>,
): Promise<boolean> {
  if (!blob || blob.size !== expected.bytes) return false;
  const digest = await crypto.subtle.digest(
    'SHA-256',
    await blob.arrayBuffer(),
  );
  return (
    Array.from(new Uint8Array(digest), (byte) =>
      byte.toString(16).padStart(2, '0'),
    ).join('') === expected.sha256
  );
}
