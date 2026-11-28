import { Module } from '@nestjs/common';
import { PropertyPhotoUpload } from '../../infrastructure/storage/property-photo-upload.js';
import {
  AddPropertyMediaHandler,
  ChangePropertyStatusHandler,
  RemovePropertyMediaHandler,
  CreatePropertyHandler,
  DeletePropertyHandler,
  UpdatePropertyHandler,
} from './application/commands/property.handlers.js';
import { PropertyAuditHandler } from './application/events/property-audit.handler.js';
import { AdminGetPropertyHandler, AdminListPropertiesHandler } from './application/queries/admin-properties.handlers.js';
import { CountPropertyTypesHandler, SummarizePropertyTypesHandler } from './application/queries/count-property-types.js';
import { GetPropertyHandler } from './application/queries/get-property.handler.js';
import { SimilarPropertiesHandler } from './application/queries/similar-properties.js';
import { ListCitiesHandler } from './application/queries/list-cities.handler.js';
import { ListPropertiesHandler } from './application/queries/list-properties.handler.js';
import { PropertyRepository } from './domain/property.repository.js';
import { PrismaPropertyRepository } from './infrastructure/prisma-property.repository.js';
import { AdminPropertiesController } from './presentation/admin-properties.controller.js';
import { PropertiesController } from './presentation/properties.controller.js';

@Module({
  controllers: [PropertiesController, AdminPropertiesController],
  providers: [
    // read side
    ListPropertiesHandler,
    CountPropertyTypesHandler,
    SummarizePropertyTypesHandler,
    GetPropertyHandler,
    SimilarPropertiesHandler,
    ListCitiesHandler,
    AdminListPropertiesHandler,
    AdminGetPropertyHandler,
    // write side
    CreatePropertyHandler,
    UpdatePropertyHandler,
    ChangePropertyStatusHandler,
    DeletePropertyHandler,
    AddPropertyMediaHandler,
    PropertyPhotoUpload,
    RemovePropertyMediaHandler,
    PropertyAuditHandler,
    { provide: PropertyRepository, useClass: PrismaPropertyRepository },
  ],
})
export class PropertiesModule {}
