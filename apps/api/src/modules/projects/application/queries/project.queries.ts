import { Query } from '@nestjs/cqrs';
import type { ListProjectsQuery as Filters } from '@dari/shared';
import type { ProjectCard, ProjectDetailView } from './project.views.js';

/** Public list (2.1): every project that is not a draft, with its unit counts and starting price. */
export class ListProjectsQuery extends Query<ProjectCard[]> {
  constructor(readonly filters: Filters) { super(); }
}
/** Public page (2.2): units, payment plan and construction progress. */
export class GetProjectQuery extends Query<ProjectDetailView> {
  constructor(readonly slug: string) { super(); }
}
/** Team space 6.8: every project, drafts included, with the next progress update due. */
export class AdminListProjectsQuery extends Query<ProjectCard[]> {}
export class AdminGetProjectQuery extends Query<ProjectDetailView> {
  constructor(readonly id: string) { super(); }
}
