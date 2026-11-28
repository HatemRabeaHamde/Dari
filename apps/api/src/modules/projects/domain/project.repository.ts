import type { Project } from './project.js';

export abstract class ProjectRepository {
  abstract findById(id: string): Promise<Project | null>;
  abstract slugTaken(slug: string): Promise<boolean>;
  /** Saves the project, its units and plan, and appends any progress recorded since it was loaded. */
  abstract save(project: Project): Promise<void>;
}

/** Developers are their own records; a project refers to one by name. */
export abstract class DeveloperDirectory {
  abstract idForName(name: string): Promise<string>;
}
