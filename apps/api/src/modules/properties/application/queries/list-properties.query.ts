import { Query } from '@nestjs/cqrs';
import type { ListPropertiesQuery as Filters } from '@dari/shared';
import type { Page } from '../../../../shared/pagination.js';
import type { PropertyView } from './property.view.js';

export class ListPropertiesQuery extends Query<Page<PropertyView>> {
  constructor(readonly filters: Filters) {
    super();
  }
}
