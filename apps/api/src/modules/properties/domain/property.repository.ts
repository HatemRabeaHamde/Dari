import type { Media, Property } from './property.js';

export abstract class PropertyRepository {
  abstract findById(id: string): Promise<Property | null>;
  abstract save(property: Property): Promise<void>;
  /** Adds a photo or video under a row lock, so parallel uploads can't overtake the limits or share a position. */
  abstract addMedia(id: string, media: Omit<Media, 'id'>): Promise<Media>;
  abstract removeMedia(id: string, mediaId: string): Promise<Media>;
  abstract delete(id: string): Promise<void>;
  /** Next public reference, e.g. DR-2047. */
  abstract nextRef(): Promise<string>;
}
