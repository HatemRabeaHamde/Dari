import { randomUUID } from 'node:crypto';
import { Injectable, ServiceUnavailableException, UnsupportedMediaTypeException } from '@nestjs/common';
import { detectContentType, InjectDisk, type StorageDisk } from '@nestjs/storage';
import sharp from 'sharp';
import { PHOTOS_DISK } from './storage.module.js';

const supportedTypes = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/heic']);
export const MAX_PHOTO_BYTES = 15 * 1024 * 1024;

@Injectable()
export class PropertyPhotoUpload {
  private activeConversions = 0;

  constructor(@InjectDisk(PHOTOS_DISK) private readonly disk: StorageDisk) {}

  async store(input: Buffer) {
    const type = detectContentType(input);
    if (!type || !supportedTypes.has(type)) {
      throw new UnsupportedMediaTypeException('Choose a JPEG, PNG, WebP, AVIF or HEIC photo.');
    }
    if (this.activeConversions >= 2) {
      throw new ServiceUnavailableException('Photo processing is busy. Please try again.');
    }

    let photo: Buffer;
    this.activeConversions += 1;
    try {
      photo = await sharp(input, { limitInputPixels: 50_000_000 })
        .autoOrient()
        .resize(2400, 2400, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82, effort: 4 })
        .toBuffer();
    } catch {
      throw new UnsupportedMediaTypeException(
        type === 'image/heic'
          ? 'This HEIC could not be decoded. Export it as JPEG or PNG and retry.'
          : 'This photo could not be decoded or exceeds 50 megapixels.',
      );
    } finally {
      this.activeConversions -= 1;
    }

    const key = `${randomUUID()}.webp`;
    return this.disk.put(key, photo, {
      contentType: 'image/webp',
      contentLength: photo.length,
      cacheControl: 'public, max-age=31536000, immutable',
    });
  }
}
