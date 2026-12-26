import { BadRequestException } from '@nestjs/common';
import { extname } from 'node:path';

export const ALLOWED_IMAGE_MIME_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'image/avif': '.avif',
};

const ALLOWED_EXTENSIONS_BY_MIME: Record<string, ReadonlySet<string>> = {
  'image/jpeg': new Set(['.jpg', '.jpeg']),
  'image/jpg': new Set(['.jpg', '.jpeg']),
  'image/png': new Set(['.png']),
  'image/webp': new Set(['.webp']),
  'image/gif': new Set(['.gif']),
  'image/avif': new Set(['.avif']),
};

const AVIF_BRANDS = new Set(['avif', 'avis', 'mif1', 'msf1']);

export function getCanonicalImageExtension(mimetype: string): string | null {
  const normalized = mimetype.trim().toLowerCase();
  return Object.hasOwn(ALLOWED_IMAGE_MIME_TYPES, normalized)
    ? ALLOWED_IMAGE_MIME_TYPES[normalized]
    : null;
}

export function isAllowedImageExtensionForMime(
  originalName: string,
  mimetype: string,
): boolean {
  const normalizedMime = mimetype.trim().toLowerCase();
  const allowedSet = Object.hasOwn(ALLOWED_EXTENSIONS_BY_MIME, normalizedMime)
    ? ALLOWED_EXTENSIONS_BY_MIME[normalizedMime]
    : null;
  if (!allowedSet) {
    return false;
  }

  const ext = extname(originalName || '').toLowerCase();
  // Reject explicit disallowed extensions (e.g. .html, .svg, .js, .php)
  if (ext && !allowedSet.has(ext)) {
    return false;
  }
  return true;
}

export function matchesImageMagicBytes(
  buffer: Buffer,
  mimetype: string,
): boolean {
  if (!buffer || buffer.length < 12) {
    return false;
  }

  const normalizedMime = mimetype.trim().toLowerCase();

  switch (normalizedMime) {
    case 'image/jpeg':
    case 'image/jpg':
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;

    case 'image/png':
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a
      );

    case 'image/gif': {
      const header = buffer.subarray(0, 6).toString('ascii');
      return header === 'GIF87a' || header === 'GIF89a';
    }

    case 'image/webp': {
      const riff = buffer.subarray(0, 4).toString('ascii');
      const webp = buffer.subarray(8, 12).toString('ascii');
      return riff === 'RIFF' && webp === 'WEBP';
    }

    case 'image/avif': {
      const ftyp = buffer.subarray(4, 8).toString('ascii');
      const brand = buffer.subarray(8, 12).toString('ascii');
      return ftyp === 'ftyp' && AVIF_BRANDS.has(brand);
    }

    default:
      return false;
  }
}

export function validateUploadedImageFile(file: {
  originalname: string;
  mimetype: string;
  buffer?: Buffer;
}): string {
  const canonicalExt = getCanonicalImageExtension(file.mimetype);
  if (!canonicalExt) {
    throw new BadRequestException(
      'Only image files (jpeg, jpg, png, webp, gif, avif) are allowed',
    );
  }

  if (!isAllowedImageExtensionForMime(file.originalname, file.mimetype)) {
    throw new BadRequestException(
      'File extension does not match an allowed image type',
    );
  }

  if (!file.buffer || !matchesImageMagicBytes(file.buffer, file.mimetype)) {
    throw new BadRequestException(
      'File content does not match the declared image type',
    );
  }

  return canonicalExt;
}
