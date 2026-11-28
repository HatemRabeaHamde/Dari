import { NotFoundException } from '@nestjs/common';
import { CommandHandler, EventPublisher, ICommandHandler } from '@nestjs/cqrs';
import { CityLookup } from '../../../../shared/domain/city-lookup.js';
import { DomainError } from '../../../../shared/domain/domain-error.js';
import { Price } from '../../../../shared/domain/price.js';
import { Project, slugify } from '../../domain/project.js';
import { DeveloperDirectory, ProjectRepository } from '../../domain/project.repository.js';
import {
  AddUnitCommand,
  ChangeProjectStatusCommand,
  CreateProjectCommand,
  RecordProgressCommand,
  SetPaymentPlanCommand,
  UpdateProjectCommand,
  UpdateUnitCommand,
} from './project.commands.js';

async function cityId(cities: CityLookup, slug: string) {
  const id = await cities.idForSlug(slug);
  if (!id) throw new DomainError('project.unknown_city', `Unknown city "${slug}".`);
  return id;
}

/** Load, run one change on the aggregate, save, then publish its events. Shared by every handler below. */
abstract class ProjectChange {
  constructor(
    protected readonly projects: ProjectRepository,
    protected readonly publisher: EventPublisher,
  ) {}

  protected async change<T>(id: string, apply: (project: Project) => T | Promise<T>): Promise<T> {
    const found = await this.projects.findById(id);
    if (!found) throw new NotFoundException('Project not found');
    const project = this.publisher.mergeObjectContext(found);
    const result = await apply(project);
    await this.projects.save(project);
    project.commit();
    return result;
  }
}

@CommandHandler(CreateProjectCommand)
export class CreateProjectHandler implements ICommandHandler<CreateProjectCommand> {
  constructor(
    private readonly projects: ProjectRepository,
    private readonly developers: DeveloperDirectory,
    private readonly cities: CityLookup,
    private readonly publisher: EventPublisher,
  ) {}

  async execute({ input }: CreateProjectCommand) {
    const { citySlug, developerName, ...rest } = input;
    if (await this.projects.slugTaken(slugify(rest.name))) {
      throw new DomainError('project.duplicate_name', `A project called "${rest.name}" already exists.`);
    }
    const project = this.publisher.mergeObjectContext(
      Project.create(
        { ...rest, cityId: await cityId(this.cities, citySlug), district: rest.district ?? null, videoUrl: rest.videoUrl ?? null, coverUrl: rest.coverUrl ?? null },
        await this.developers.idForName(developerName),
      ),
    );
    await this.projects.save(project);
    project.commit();
    return { id: project.id, slug: project.slug };
  }
}

@CommandHandler(UpdateProjectCommand)
export class UpdateProjectHandler extends ProjectChange implements ICommandHandler<UpdateProjectCommand> {
  constructor(projects: ProjectRepository, publisher: EventPublisher, private readonly cities: CityLookup) {
    super(projects, publisher);
  }

  async execute({ id, changes }: UpdateProjectCommand) {
    const { citySlug, ...rest } = changes;
    const resolvedCity = citySlug ? await cityId(this.cities, citySlug) : undefined;
    await this.change(id, (p) => p.update({ ...rest, ...(resolvedCity && { cityId: resolvedCity }) }));
  }
}

@CommandHandler(RecordProgressCommand)
export class RecordProgressHandler extends ProjectChange implements ICommandHandler<RecordProgressCommand> {
  constructor(projects: ProjectRepository, publisher: EventPublisher) {
    super(projects, publisher);
  }

  execute({ id, input }: RecordProgressCommand) {
    return this.change(id, (p) => {
      p.recordProgress(input.pct, input.note);
      return { progressPct: p.progressPct };
    });
  }
}

@CommandHandler(SetPaymentPlanCommand)
export class SetPaymentPlanHandler extends ProjectChange implements ICommandHandler<SetPaymentPlanCommand> {
  constructor(projects: ProjectRepository, publisher: EventPublisher) {
    super(projects, publisher);
  }

  async execute({ id, input }: SetPaymentPlanCommand) {
    await this.change(id, (p) => p.setPaymentPlan(input.steps));
  }
}

@CommandHandler(AddUnitCommand)
export class AddUnitHandler extends ProjectChange implements ICommandHandler<AddUnitCommand> {
  constructor(projects: ProjectRepository, publisher: EventPublisher) {
    super(projects, publisher);
  }

  async execute({ id, input }: AddUnitCommand) {
    const { priceEur, view, ...unit } = input;
    await this.change(id, (p) => p.addUnit({ ...unit, view: view ?? null, price: Price.eur(priceEur) }));
  }
}

@CommandHandler(UpdateUnitCommand)
export class UpdateUnitHandler extends ProjectChange implements ICommandHandler<UpdateUnitCommand> {
  constructor(projects: ProjectRepository, publisher: EventPublisher) {
    super(projects, publisher);
  }

  execute({ id, code, input }: UpdateUnitCommand) {
    return this.change(id, (p) => {
      p.updateUnit(code, { status: input.status, view: input.view, price: input.priceEur === undefined ? undefined : Price.eur(input.priceEur) });
      return { projectStatus: p.status };
    });
  }
}

@CommandHandler(ChangeProjectStatusCommand)
export class ChangeProjectStatusHandler extends ProjectChange implements ICommandHandler<ChangeProjectStatusCommand> {
  constructor(projects: ProjectRepository, publisher: EventPublisher) {
    super(projects, publisher);
  }

  execute({ id, action }: ChangeProjectStatusCommand) {
    return this.change(id, (p) => {
      if (action === 'start_selling') p.startSelling();
      else p.pause();
      return { status: p.status };
    });
  }
}
