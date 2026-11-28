import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { CqrsModule } from '@nestjs/cqrs';
import { AuthenticationModule, type Duration } from '@nestjs/authentication';
import { AuthorizationModule } from '@nestjs/authorization';
import { env } from './config/env.js';
import { IdentityModule } from './modules/identity/identity.module.js';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppMailModule } from './infrastructure/mail/mail.module.js';
import { PrismaModule } from './infrastructure/prisma/prisma.module.js';
import { FilesController } from './infrastructure/storage/files.controller.js';
import { AppStorageModule } from './infrastructure/storage/storage.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { LeadsModule } from './modules/leads/leads.module.js';
import { MeetingsModule } from './modules/meetings/meetings.module.js';
import { ProjectsModule } from './modules/projects/projects.module.js';
import { PropertiesModule } from './modules/properties/properties.module.js';
import { ReservationsModule } from './modules/reservations/reservations.module.js';
import { ViewingsModule } from './modules/viewings/viewings.module.js';
import { ClientThrottlerGuard } from './shared/presentation/client-throttler.guard.js';
import { DomainErrorFilter } from './shared/presentation/domain-error.filter.js';

@Module({
  imports: [
    // Order matters: authentication's guard sets the user that authorization reads.
    // Every route needs a signed-in user unless it is marked @Public().
    AuthenticationModule.forRoot({ accessToken: { key: env.JWT_SECRET, ttl: env.JWT_TTL as Duration }, refreshToken: false }),
    // Deny by default: a route with no @Can()/@Can.Anyone()/@Public() answers 403.
    AuthorizationModule.forRoot(),
    CqrsModule.forRoot(),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    PrismaModule,
    AppStorageModule,
    AppMailModule,
    IdentityModule,
    HealthModule,
    PropertiesModule,
    ProjectsModule,
    MeetingsModule,
    LeadsModule,
    ViewingsModule,
    ReservationsModule,
  ],
  controllers: [FilesController],
  providers: [
    { provide: APP_GUARD, useClass: ClientThrottlerGuard },
    { provide: APP_FILTER, useClass: DomainErrorFilter },
  ],
})
export class AppModule {}
