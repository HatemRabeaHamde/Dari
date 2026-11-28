import { Query } from '@nestjs/cqrs';
import type { City } from '../../../../generated/prisma/client.js';

export class ListCitiesQuery extends Query<City[]> {}
