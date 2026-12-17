import { createHash, randomUUID } from 'node:crypto';
import { UnprocessableEntityException } from '@nestjs/common';
import type { KaryaImageKind } from './karya.dto.js';

export const MAX_KARYA_IMAGE_BYTES = 2_097_152;
export const KARYA_IMAGE_MIMES: ReadonlySet<string> = new Set([
  'image/jpeg',
  'image/png',
]);

function prefix(ownerId: string, kind: KaryaImageKind): string {
  const owner = createHash('sha256').update(ownerId).digest('hex');
  return (
    'karya/images/' +
    owner +
    '/' +
    (kind === 'PARTNER_LOGO' ? 'logo/' : 'cover/')
  );
}

export function validateKaryaImageUpload(
  mime: string,
  sizeBytes: number,
): 'jpg' | 'png' {
  if (
    !KARYA_IMAGE_MIMES.has(mime) ||
    !Number.isInteger(sizeBytes) ||
    sizeBytes < 1 ||
    sizeBytes > MAX_KARYA_IMAGE_BYTES
  ) {
    throw new UnprocessableEntityException();
  }
  return mime === 'image/png' ? 'png' : 'jpg';
}

export function buildKaryaImageKey(
  ownerId: string,
  kind: KaryaImageKind,
  extension: 'jpg' | 'png',
): string {
  return prefix(ownerId, kind) + randomUUID() + '.' + extension;
}

export function validateKaryaImageKey(
  key: string,
  ownerId: string,
  kind: KaryaImageKind,
): 'image/png' | 'image/jpeg' {
  const base = prefix(ownerId, kind);
  const file = key.slice(base.length);
  if (
    !key.startsWith(base) ||
    !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}\.(?:png|jpg)$/.test(file)
  ) {
    throw new UnprocessableEntityException();
  }
  return file.endsWith('.png') ? 'image/png' : 'image/jpeg';
}

const MAX_IMAGE_SIDE = 4096;

function hasImageDimensions(width: number, height: number): boolean {
  return (
    width > 0 &&
    height > 0 &&
    width <= MAX_IMAGE_SIDE &&
    height <= MAX_IMAGE_SIDE
  );
}

function looksLikePng(bytes: Buffer): boolean {
  const header = Buffer.from([
    137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82,
  ]);
  if (bytes.length < 45 || !bytes.subarray(0, header.length).equals(header))
    return false;
  if (!hasImageDimensions(bytes.readUInt32BE(16), bytes.readUInt32BE(20)))
    return false;

  let hasPixels = false;
  let offset = 33;
  while (offset + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const end = offset + length + 12;
    if (end > bytes.length) return false;
    const type = bytes.toString('ascii', offset + 4, offset + 8);
    if (type === 'IDAT' && length > 0) hasPixels = true;
    if (type === 'IEND')
      return hasPixels && length === 0 && end === bytes.length;
    offset = end;
  }
  return false;
}

function looksLikeJpeg(bytes: Buffer): boolean {
  if (
    bytes.length < 16 ||
    bytes.readUInt16BE(0) !== 0xffd8 ||
    bytes.readUInt16BE(bytes.length - 2) !== 0xffd9
  )
    return false;
  let offset = 2;
  let frameFound = false;
  while (offset + 4 <= bytes.length - 2) {
    if (bytes[offset++] !== 0xff) return false;
    while (bytes[offset] === 0xff) offset++;
    if (offset + 3 > bytes.length - 2) return false;
    const marker = bytes[offset++];
    const length = bytes.readUInt16BE(offset);
    if (length < 2 || offset + length > bytes.length - 2) return false;
    if (
      marker >= 0xc0 &&
      marker <= 0xcf &&
      ![0xc4, 0xc8, 0xcc].includes(marker)
    ) {
      if (length < 8) return false;
      frameFound = hasImageDimensions(
        bytes.readUInt16BE(offset + 5),
        bytes.readUInt16BE(offset + 3),
      );
    }
    if (marker === 0xda)
      return frameFound && offset + length < bytes.length - 2;
    offset += length;
  }
  return false;
}

export function karyaImageMatchesMime(
  bytes: Uint8Array,
  mime: string,
): boolean {
  const image = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (mime === 'image/png') return looksLikePng(image);
  return mime === 'image/jpeg' && looksLikeJpeg(image);
}
