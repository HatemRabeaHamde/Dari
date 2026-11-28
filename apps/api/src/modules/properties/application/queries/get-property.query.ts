import { Query } from '@nestjs/cqrs';
import type { PropertyView } from './property.view.js';

export class GetPropertyQuery extends Query<PropertyView> {
  constructor(readonly ref: string) {
    super();
  }
}
