import { Module } from '@nestjs/common';
import { LocalDisk, S3Disk, StorageModule } from '@nestjs/storage';
import { env } from '../../config/env.js';

export const PHOTOS_DISK = 'photos';

/**
 * One disk, "photos": Cloudflare R2 when configured, a local folder otherwise.
 * Photos are public listing images, so they are served straight from PHOTOS_PUBLIC_URL.
 */
function photosDisk() {
  if (env.R2_BUCKET) {
    return new S3Disk({
      endpoint: `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      region: 'auto',
      bucket: env.R2_BUCKET,
      credentials: { accessKeyId: env.R2_ACCESS_KEY_ID!, secretAccessKey: env.R2_SECRET_ACCESS_KEY! },
      publicUrl: env.PHOTOS_PUBLIC_URL,
    });
  }
  return new LocalDisk({ root: `${env.UPLOADS_DIR}/photos`, publicUrl: env.PHOTOS_PUBLIC_URL });
}

@Module({
  // A factory (not forRoot) so tests can replace the options with an in-memory disk.
  imports: [StorageModule.forRootAsync({ useFactory: () => ({ default: PHOTOS_DISK, disks: { [PHOTOS_DISK]: photosDisk() } }) })],
})
export class AppStorageModule {}
