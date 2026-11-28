import { randomUUID } from 'node:crypto';
import { AggregateRoot } from '@nestjs/cqrs';
import { DomainError } from '../../../shared/domain/domain-error.js';
import {
  PropertyCreatedEvent,
  PropertyPausedEvent,
  PropertyPriceChangedEvent,
  PropertyPublishedEvent,
  PropertySoldEvent,
} from './events/property.events.js';
import { Price } from '../../../shared/domain/price.js';

export type PropertyType = 'apartment' | 'villa' | 'riad' | 'house' | 'land';
export type PropertyStatus = 'draft' | 'online' | 'paused' | 'sold' | 'waiting_visit';
/** { en: '…', fr: '…', … } — English is always present. */
export type Localized = { en: string } & Record<string, string>;

export interface PropertyDetails {
  type: PropertyType;
  cityId: string;
  district?: string | null;
  title: Localized;
  description: Localized;
  beds?: number | null;
  baths?: number | null;
  areaM2?: number | null;
  plotM2?: number | null;
  features: string[];
  lat?: number | null;
  lng?: number | null;
  builtYear?: number | null;
  locationNote?: Localized | null;
}

export type MediaKind = 'image' | 'video';

/** A photo or a video of the home, in gallery order. */
export interface Media {
  id: string;
  kind: MediaKind;
  url: string;
  /** Storage key, so the file can be deleted. Absent for media added by URL (YouTube, Vimeo, seed). */
  key?: string;
  /** Still image shown before a video plays. */
  posterUrl?: string;
}

export const MAX_PHOTOS = 30;
export const MAX_VIDEOS = 3;

export interface PropertyProps extends PropertyDetails {
  id: string;
  ref: string;
  status: PropertyStatus;
  price: Price;
  /** In display order; the first photo is the cover. */
  media: Media[];
  createdAt: Date;
}

/**
 * A home or plot Dari lists. Status moves: draft → online ⇄ paused → sold.
 * A sold listing is final: it can't be edited, republished or deleted.
 */
export class Property extends AggregateRoot {
  private constructor(private props: PropertyProps) {
    super();
  }

  static create(ref: string, details: PropertyDetails, price: Price): Property {
    const property = new Property({ ...details, id: randomUUID(), ref, status: 'draft', price, media: [], createdAt: new Date() });
    property.apply(new PropertyCreatedEvent(property.id, ref));
    return property;
  }

  static restore(props: PropertyProps): Property {
    return new Property(props);
  }

  get id() { return this.props.id; }
  get ref() { return this.props.ref; }
  get status() { return this.props.status; }
  get price() { return this.props.price; }

  update(changes: Partial<PropertyDetails>, price?: Price) {
    this.assertNotSold();
    this.props = { ...this.props, ...changes };
    if (price && !price.equals(this.props.price)) {
      const from = this.props.price.eur;
      this.props.price = price;
      this.apply(new PropertyPriceChangedEvent(this.id, this.ref, from, price.eur));
    }
  }

  /** Named putOnline, not publish: AggregateRoot.publish() is how @nestjs/cqrs sends events. */
  putOnline() {
    this.assertNotSold();
    if (this.props.status === 'online') return;
    if (!this.props.media.some((m) => m.kind === 'image')) {
      throw new DomainError('property.no_photo', 'Add at least one photo before publishing.');
    }
    if (!this.props.title.en?.trim() || !this.props.description.en?.trim()) {
      throw new DomainError('property.incomplete', 'Add an English title and description before publishing.');
    }
    this.props.status = 'online';
    this.apply(new PropertyPublishedEvent(this.id, this.ref));
  }

  pause() {
    if (this.props.status !== 'online') {
      throw new DomainError('property.not_online', 'Only an online listing can be paused.');
    }
    this.props.status = 'paused';
    this.apply(new PropertyPausedEvent(this.id, this.ref));
  }

  markSold() {
    if (this.props.status !== 'online' && this.props.status !== 'paused') {
      throw new DomainError('property.not_sellable', 'Only an online or paused listing can be marked as sold.');
    }
    this.props.status = 'sold';
    this.apply(new PropertySoldEvent(this.id, this.ref));
  }

  /** Photos and videos have separate limits: a gallery needs room for photos even when there are videos. */
  addMedia(media: Omit<Media, 'id'>): Media {
    this.assertNotSold();
    const count = this.props.media.filter((m) => m.kind === media.kind).length;
    if (media.kind === 'image' && count >= MAX_PHOTOS) {
      throw new DomainError('property.too_many_photos', `A listing can have at most ${MAX_PHOTOS} photos.`);
    }
    if (media.kind === 'video' && count >= MAX_VIDEOS) {
      throw new DomainError('property.too_many_videos', `A listing can have at most ${MAX_VIDEOS} videos.`);
    }
    const added = { ...media, id: randomUUID() };
    this.props.media = [...this.props.media, added];
    return added;
  }

  /** Returns the removed item so its file can be deleted once the change is saved. */
  removeMedia(mediaId: string): Media {
    const media = this.props.media.find((m) => m.id === mediaId);
    if (!media) throw new DomainError('property.unknown_media', 'This photo or video is not on the listing.');
    this.props.media = this.props.media.filter((m) => m.id !== mediaId);
    return media;
  }

  /** Online listings are paused first, so a buyer never lands on a page that vanished mid-visit. */
  assertDeletable() {
    this.assertNotSold();
    if (this.props.status === 'online') {
      throw new DomainError('property.online', 'Pause the listing before deleting it.');
    }
  }

  toSnapshot(): Readonly<PropertyProps> {
    return { ...this.props, media: [...this.props.media] };
  }

  private assertNotSold() {
    if (this.props.status === 'sold') {
      throw new DomainError('property.sold', 'A sold listing can no longer be changed.');
    }
  }
}
