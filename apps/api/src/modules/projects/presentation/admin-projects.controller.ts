import { Body, Controller, Get, HttpCode, Param, Patch, Post, Put } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { Can } from '@nestjs/authorization';
import {
  addUnitSchema,
  createProjectSchema,
  paymentPlanSchema,
  recordProgressSchema,
  updateProjectSchema,
  updateUnitSchema,
  type AddUnitInput,
  type CreateProjectInput,
  type PaymentPlanInput,
  type RecordProgressInput,
  type UpdateProjectInput,
  type UpdateUnitInput,
} from '@dari/shared';
import { ZodPipe } from '../../../shared/presentation/zod.pipe.js';
import { StaffPolicy } from '../../identity/application/policies/staff.policy.js';
import {
  AddUnitCommand,
  ChangeProjectStatusCommand,
  CreateProjectCommand,
  RecordProgressCommand,
  SetPaymentPlanCommand,
  UpdateProjectCommand,
  UpdateUnitCommand,
} from '../application/commands/project.commands.js';
import { AdminGetProjectQuery, AdminListProjectsQuery } from '../application/queries/project.queries.js';

/** Team space 6.8 "Off-plan projects": edit project, update progress, edit units. */
@Controller('admin/projects')
@Can(StaffPolicy, 'manage')
export class AdminProjectsController {
  constructor(
    private readonly commands: CommandBus,
    private readonly queries: QueryBus,
  ) {}

  @Get()
  list() {
    return this.queries.execute(new AdminListProjectsQuery());
  }

  @Get(':id')
  one(@Param('id') id: string) {
    return this.queries.execute(new AdminGetProjectQuery(id));
  }

  @Post()
  create(@Body(new ZodPipe(createProjectSchema)) body: CreateProjectInput) {
    return this.commands.execute(new CreateProjectCommand(body));
  }

  @Patch(':id')
  @HttpCode(204)
  update(@Param('id') id: string, @Body(new ZodPipe(updateProjectSchema)) body: UpdateProjectInput) {
    return this.commands.execute(new UpdateProjectCommand(id, body));
  }

  @Post(':id/progress')
  @HttpCode(200)
  progress(@Param('id') id: string, @Body(new ZodPipe(recordProgressSchema)) body: RecordProgressInput) {
    return this.commands.execute(new RecordProgressCommand(id, body));
  }

  @Put(':id/payment-plan')
  @HttpCode(204)
  plan(@Param('id') id: string, @Body(new ZodPipe(paymentPlanSchema)) body: PaymentPlanInput) {
    return this.commands.execute(new SetPaymentPlanCommand(id, body));
  }

  @Post(':id/units')
  @HttpCode(204)
  addUnit(@Param('id') id: string, @Body(new ZodPipe(addUnitSchema)) body: AddUnitInput) {
    return this.commands.execute(new AddUnitCommand(id, body));
  }

  @Patch(':id/units/:code')
  @HttpCode(200)
  updateUnit(@Param('id') id: string, @Param('code') code: string, @Body(new ZodPipe(updateUnitSchema)) body: UpdateUnitInput) {
    return this.commands.execute(new UpdateUnitCommand(id, code, body));
  }

  @Post(':id/start-selling')
  @HttpCode(200)
  startSelling(@Param('id') id: string) {
    return this.commands.execute(new ChangeProjectStatusCommand(id, 'start_selling'));
  }

  @Post(':id/pause')
  @HttpCode(200)
  pause(@Param('id') id: string) {
    return this.commands.execute(new ChangeProjectStatusCommand(id, 'pause'));
  }
}
