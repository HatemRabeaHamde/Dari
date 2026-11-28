import { BadRequestException, Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { MAX_PHOTO_BYTES, PropertyPhotoUpload } from '../../../infrastructure/storage/property-photo-upload.js';
import { MAX_VIDEO_BYTES, toVideoEmbed, videoUploadEngine } from '../../../infrastructure/storage/property-video.js';
import type { StoredUpload } from '@nestjs/storage';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { Can } from '@nestjs/authorization';
import {
  adminListPropertiesQuerySchema,
  createPropertySchema,
  updatePropertySchema,
  videoLinkSchema,
  type AdminListPropertiesQuery as Filters,
  type CreatePropertyInput,
  type UpdatePropertyInput,
  type VideoLinkInput,
} from '@dari/shared';
import { ZodPipe } from '../../../shared/presentation/zod.pipe.js';
import { StaffPolicy } from '../../identity/application/policies/staff.policy.js';
import {
  AddPropertyMediaCommand,
  ChangePropertyStatusCommand,
  CreatePropertyCommand,
  DeletePropertyCommand,
  RemovePropertyMediaCommand,
  UpdatePropertyCommand,
} from '../application/commands/property.commands.js';

import { AdminGetPropertyQuery, AdminListPropertiesQuery } from '../application/queries/admin-list-properties.query.js';

/** Team space: 6.6 "Admin · properties" and 6.7 "Add or edit a property". */
@Controller('admin/properties')
@Can(StaffPolicy, 'manage')
export class AdminPropertiesController {
  constructor(
    private readonly commands: CommandBus,
    private readonly queries: QueryBus,
    private readonly photoUpload: PropertyPhotoUpload,
  ) {}

  @Get()
  list(@Query(new ZodPipe(adminListPropertiesQuerySchema)) filters: Filters) {
    return this.queries.execute(new AdminListPropertiesQuery(filters));
  }

  @Get(':id')
  one(@Param('id') id: string) {
    return this.queries.execute(new AdminGetPropertyQuery(id));
  }

  @Post()
  create(@Body(new ZodPipe(createPropertySchema)) body: CreatePropertyInput) {
    return this.commands.execute(new CreatePropertyCommand(body));
  }

  @Patch(':id')
  @HttpCode(204)
  update(@Param('id') id: string, @Body(new ZodPipe(updatePropertySchema)) body: UpdatePropertyInput) {
    return this.commands.execute(new UpdatePropertyCommand(id, body));
  }

  @Post(':id/publish')
  @HttpCode(200)
  publish(@Param('id') id: string) {
    return this.commands.execute(new ChangePropertyStatusCommand(id, 'publish'));
  }

  @Post(':id/pause')
  @HttpCode(200)
  pause(@Param('id') id: string) {
    return this.commands.execute(new ChangePropertyStatusCommand(id, 'pause'));
  }

  @Post(':id/mark-sold')
  @HttpCode(200)
  markSold(@Param('id') id: string) {
    return this.commands.execute(new ChangePropertyStatusCommand(id, 'mark_sold'));
  }

  @Delete(':id')
  @HttpCode(204)
  remove(@Param('id') id: string) {
    return this.commands.execute(new DeletePropertyCommand(id));
  }

  @Post(':id/photos')
  @UseInterceptors(FileInterceptor('photo', {
    limits: { fileSize: MAX_PHOTO_BYTES, files: 1, fields: 0 },
  }))
  async addPhoto(@Param('id') id: string, @UploadedFile() file: { buffer: Buffer } | undefined) {
    if (!file?.buffer.length) throw new BadRequestException('Send the image in a "photo" form field.');
    const { key } = await this.photoUpload.store(file.buffer);
    return this.commands.execute(new AddPropertyMediaCommand(id, { kind: 'image', key }));
  }

  /** multipart/form-data with one `video` field: MP4, MOV or WebM, up to 300 MB. Streamed to storage, not kept in memory. */
  @Post(':id/videos')
  @UseInterceptors(FileInterceptor('video', { storage: videoUploadEngine(), limits: { fileSize: MAX_VIDEO_BYTES, files: 1 } }))
  addVideo(@Param('id') id: string, @UploadedFile() file: StoredUpload | undefined) {
    if (!file) throw new BadRequestException('Send the video in a "video" form field.');
    return this.commands.execute(new AddPropertyMediaCommand(id, { kind: 'video', key: file.key }));
  }

  /** A YouTube or Vimeo link instead of a file. */
  @Post(':id/videos/link')
  addVideoLink(@Param('id') id: string, @Body(new ZodPipe(videoLinkSchema)) body: VideoLinkInput) {
    return this.commands.execute(new AddPropertyMediaCommand(id, { kind: 'video', url: toVideoEmbed(body.url) }));
  }

  /** Removes a photo or a video. */
  @Delete(':id/media/:mediaId')
  @HttpCode(204)
  removeMedia(@Param('id') id: string, @Param('mediaId') mediaId: string) {
    return this.commands.execute(new RemovePropertyMediaCommand(id, mediaId));
  }

  /** Kept for existing callers; same as DELETE …/media/:mediaId. */
  @Delete(':id/photos/:photoId')
  @HttpCode(204)
  removePhoto(@Param('id') id: string, @Param('photoId') photoId: string) {
    return this.commands.execute(new RemovePropertyMediaCommand(id, photoId));
  }
}
