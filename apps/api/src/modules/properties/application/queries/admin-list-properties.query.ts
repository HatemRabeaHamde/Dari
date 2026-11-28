import { Query } from '@nestjs/cqrs';
import type { AdminListPropertiesQuery as Filters } from '@dari/shared';
import type { Page } from '../../../../shared/pagination.js';
import type { PropertyView } from './property.view.js';

/** Team-space listing: every status, searchable by ref, title or owner city. */
export class AdminListPropertiesQuery extends Query<Page<PropertyView>> {
  constructor(readonly filters: Filters) {
    super();
  }
}

export class AdminGetPropertyQuery extends Query<PropertyView> {
  constructor(readonly id: string) {
    super();
  }
}
