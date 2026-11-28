import { Controller, Get, NotFoundException, Param, Req, Res } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { SkipThrottle } from '@nestjs/throttler';
import { InjectDisk, LocalDisk, serveFile, type StorageDisk } from '@nestjs/storage';
import type { Request, Response } from 'express';
import { PHOTOS_DISK } from './storage.module.js';

/**
 * Serves photos from the local disk in development. With R2, PHOTOS_PUBLIC_URL points at the
 * bucket's public domain and this route answers 404.
 */
@Public()
@SkipThrottle()
@Controller('files/photos')
export class FilesController {
  constructor(@InjectDisk(PHOTOS_DISK) private readonly disk: StorageDisk) {}

  @Get(':key')
  photo(@Param('key') key: string, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    if (!(this.disk instanceof LocalDisk)) throw new NotFoundException();
    return serveFile(this.disk, key, { req, res, disposition: 'inline', cacheControl: 'public, max-age=31536000, immutable' });
  }
}
