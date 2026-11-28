import { Global, Module } from '@nestjs/common';
import { AdvisorPicker } from '../../shared/domain/advisor-picker.js';
import { CityLookup } from '../../shared/domain/city-lookup.js';
import { PrismaAdvisorPicker } from './prisma-advisor-picker.js';
import { PrismaCityLookup } from './prisma-city-lookup.js';
import { PrismaService } from './prisma.service.js';

@Global()
@Module({
  providers: [PrismaService, { provide: CityLookup, useClass: PrismaCityLookup }, { provide: AdvisorPicker, useClass: PrismaAdvisorPicker }],
  exports: [PrismaService, CityLookup, AdvisorPicker],
})
export class PrismaModule {}
