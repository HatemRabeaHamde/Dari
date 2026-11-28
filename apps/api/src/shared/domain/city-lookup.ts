/** Cities are shared reference data: listings and projects only turn a slug into an id. */
export abstract class CityLookup {
  abstract idForSlug(slug: string): Promise<string | null>;
}
