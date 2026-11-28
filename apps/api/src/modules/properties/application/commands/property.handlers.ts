import { Logger, NotFoundException } from '@nestjs/common';
import { InjectDisk, type StorageDisk } from '@nestjs/storage';
import { PHOTOS_DISK } from '../../../../infrastructure/storage/storage.module.js';
import { CommandHandler, EventPublisher, ICommandHandler } from '@nestjs/cqrs';
import { DomainError } from '../../../../shared/domain/domain-error.js';
import { Price } from '../../../../shared/domain/price.js';
import { Property, type PropertyDetails } from '../../domain/property.js';
import { CityLookup } from '../../../../shared/domain/city-lookup.js';
import { PropertyRepository } from '../../domain/property.repository.js';
import {
  AddPropertyMediaCommand,
  ChangePropertyStatusCommand,
  RemovePropertyMediaCommand,
  CreatePropertyCommand,
  DeletePropertyCommand,
  UpdatePropertyCommand,
} from './property.commands.js';

async function cityId(cities: CityLookup, slug: string) {
  const id = await cities.idForSlug(slug);
  if (!id) throw new DomainError('property.unknown_city', `Unknown city "${slug}".`);
  return id;
}

async function load(properties: PropertyRepository, id: string) {
  const property = await properties.findById(id);
  if (!property) throw new NotFoundException('Property not found');
  return property;
}

const isUniqueViolation = (e: unknown) => (e as { code?: string })?.code === 'P2002';

@CommandHandler(CreatePropertyCommand)
export class CreatePropertyHandler implements ICommandHandler<CreatePropertyCommand> {
  constructor(
    private readonly properties: PropertyRepository,
    private readonly cities: CityLookup,
    private readonly publisher: EventPublisher,
  ) {}

  async execute({ input }: CreatePropertyCommand) {
    const { citySlug, priceEur, ...rest } = input;
    const details: PropertyDetails = { ...rest, cityId: await cityId(this.cities, citySlug) };
    const price = Price.eur(priceEur);

    // Two staff creating at the same moment can draw the same ref; the unique index catches it, so draw again once.
    for (let attempt = 0; ; attempt++) {
      const property = this.publisher.mergeObjectContext(Property.create(await this.properties.nextRef(), details, price));
      try {
        await this.properties.save(property);
        property.commit();
        return { id: property.id, ref: property.ref };
      } catch (e) {
        if (!isUniqueViolation(e) || attempt > 0) throw e;
      }
    }
  }
}

@CommandHandler(UpdatePropertyCommand)
export class UpdatePropertyHandler implements ICommandHandler<UpdatePropertyCommand> {
  constructor(
    private readonly properties: PropertyRepository,
    private readonly cities: CityLookup,
    private readonly publisher: EventPublisher,
  ) {}

  async execute({ id, changes }: UpdatePropertyCommand) {
    const property = this.publisher.mergeObjectContext(await load(this.properties, id));
    const { citySlug, priceEur, ...rest } = changes;
    const details: Partial<PropertyDetails> = { ...rest, ...(citySlug && { cityId: await cityId(this.cities, citySlug) }) };
    property.update(details, priceEur === undefined ? undefined : Price.eur(priceEur));
    await this.properties.save(property);
    property.commit();
  }
}

@CommandHandler(ChangePropertyStatusCommand)
export class ChangePropertyStatusHandler implements ICommandHandler<ChangePropertyStatusCommand> {
  constructor(
    private readonly properties: PropertyRepository,
    private readonly publisher: EventPublisher,
  ) {}

  async execute({ id, action }: ChangePropertyStatusCommand) {
    const property = this.publisher.mergeObjectContext(await load(this.properties, id));
    if (action === 'publish') property.putOnline();
    else if (action === 'pause') property.pause();
    else property.markSold();
    await this.properties.save(property);
    property.commit();
    return { status: property.status };
  }
}

@CommandHandler(DeletePropertyCommand)
export class DeletePropertyHandler implements ICommandHandler<DeletePropertyCommand> {
  private readonly logger = new Logger('Properties');

  constructor(
    private readonly properties: PropertyRepository,
    @InjectDisk(PHOTOS_DISK) private readonly disk: StorageDisk,
  ) {}

  async execute({ id }: DeletePropertyCommand) {
    const property = await load(this.properties, id);
    property.assertDeletable();
    await this.properties.delete(id);
    // Then the stored photos and videos, so a deleted listing leaves no files behind.
    const keys = property.toSnapshot().media.flatMap((m) => (m.key ? [m.key] : []));
    if (keys.length) await this.disk.delete(keys).catch((e) => this.logger.warn(`Could not delete files of ${id}: ${e}`));
  }
}

@CommandHandler(AddPropertyMediaCommand)
export class AddPropertyMediaHandler implements ICommandHandler<AddPropertyMediaCommand> {
  constructor(
    private readonly properties: PropertyRepository,
    @InjectDisk(PHOTOS_DISK) private readonly disk: StorageDisk,
  ) {}

  async execute({ propertyId, media }: AddPropertyMediaCommand) {
    const url = media.key ? this.disk.url(media.key) : media.url!;
    try {
      const added = await this.properties.addMedia(propertyId, { kind: media.kind, url, key: media.key });
      return { id: added.id, kind: added.kind, url: added.url };
    } catch (e) {
      if (media.key) await this.disk.delete(media.key); // stored before we knew the listing would accept it
      throw e;
    }
  }
}

@CommandHandler(RemovePropertyMediaCommand)
export class RemovePropertyMediaHandler implements ICommandHandler<RemovePropertyMediaCommand> {
  private readonly logger = new Logger('Properties');

  constructor(
    private readonly properties: PropertyRepository,
    @InjectDisk(PHOTOS_DISK) private readonly disk: StorageDisk,
  ) {}

  async execute({ propertyId, mediaId }: RemovePropertyMediaCommand) {
    const media = await this.properties.removeMedia(propertyId, mediaId);
    // After the save: if deleting the file fails, the listing is still right and only an orphan file is left.
    if (media.key) await this.disk.delete(media.key).catch((e) => this.logger.warn(`Could not delete ${media.key}: ${e}`));
  }
}
