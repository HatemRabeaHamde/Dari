import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service.js';
import { Lead, type LeadKind } from '../domain/lead.js';
import { LeadRepository } from '../domain/lead.repository.js';

@Injectable()
export class PrismaLeadRepository extends LeadRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async save(lead: Lead) {
    const s = lead.toSnapshot();
    const data = {
      kind: s.kind,
      name: s.name ?? null,
      phone: s.phone ?? null,
      email: s.email ?? null,
      message: s.message ?? null,
      payload: (s.payload ?? undefined) as Prisma.InputJsonValue | undefined,
      source: s.source ?? null,
      status: s.status,
      staffNote: s.staffNote ?? null,
    };
    await this.prisma.lead.upsert({ where: { id: s.id }, create: { id: s.id, createdAt: s.createdAt, ...data }, update: data });
  }

  async findById(id: string) {
    const row = await this.prisma.lead.findUnique({ where: { id } });
    if (!row) return null;
    return Lead.restore({
      id: row.id,
      kind: row.kind as LeadKind,
      name: row.name ?? undefined,
      phone: row.phone ?? undefined,
      email: row.email ?? undefined,
      message: row.message ?? undefined,
      payload: (row.payload as Record<string, unknown> | null) ?? undefined,
      source: row.source ?? undefined,
      status: row.status,
      staffNote: row.staffNote ?? undefined,
      createdAt: row.createdAt,
    });
  }
}
