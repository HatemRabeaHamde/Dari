import { Module } from '@nestjs/common';
import {
  AddUnitHandler,
  ChangeProjectStatusHandler,
  CreateProjectHandler,
  RecordProgressHandler,
  SetPaymentPlanHandler,
  UpdateProjectHandler,
  UpdateUnitHandler,
} from './application/commands/project.handlers.js';
import { ProjectAuditHandler } from './application/events/project-audit.handler.js';
import {
  AdminGetProjectHandler,
  AdminListProjectsHandler,
  GetProjectHandler,
  ListProjectsHandler,
} from './application/queries/project.query-handlers.js';
import { DeveloperDirectory, ProjectRepository } from './domain/project.repository.js';
import { PrismaDeveloperDirectory, PrismaProjectRepository } from './infrastructure/prisma-project.repository.js';
import { AdminProjectsController } from './presentation/admin-projects.controller.js';
import { ProjectsController } from './presentation/projects.controller.js';

/** Off-plan developments: projects, their units, payment plans and construction progress. */
@Module({
  controllers: [ProjectsController, AdminProjectsController],
  providers: [
    ListProjectsHandler,
    GetProjectHandler,
    AdminListProjectsHandler,
    AdminGetProjectHandler,
    CreateProjectHandler,
    UpdateProjectHandler,
    RecordProgressHandler,
    SetPaymentPlanHandler,
    AddUnitHandler,
    UpdateUnitHandler,
    ChangeProjectStatusHandler,
    ProjectAuditHandler,
    { provide: ProjectRepository, useClass: PrismaProjectRepository },
    { provide: DeveloperDirectory, useClass: PrismaDeveloperDirectory },
  ],
})
export class ProjectsModule {}
