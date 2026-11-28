import { DomainError } from '../../../shared/domain/domain-error.js';
import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service.js';
import { Price } from '../../../shared/domain/price.js';
import { Project, type Localized } from '../domain/project.js';
import { DeveloperDirectory, ProjectRepository } from '../domain/project.repository.js';

@Injectable()
export class PrismaProjectRepository extends ProjectRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findById(id: string) {
    const row = await this.prisma.project.findUnique({
      where: { id },
      include: { units: { orderBy: { code: 'asc' } }, paymentSteps: { orderBy: { position: 'asc' } } },
    });
    if (!row) return null;
    return Project.restore({
      id: row.id,
      slug: row.slug,
      name: row.name,
      status: row.status,
      cityId: row.cityId,
      district: row.district,
      developerId: row.developerId,
      description: row.description as Localized,
      deliveryQuarter: row.deliveryQuarter,
      depositPct: row.depositPct,
      progressPct: row.progressPct,
      videoUrl: row.videoUrl,
      coverUrl: row.coverUrl,
      createdAt: row.createdAt,
      units: row.units.map((u) => ({ code: u.code, bedrooms: u.bedrooms, sizeM2: u.sizeM2, floor: u.floor, view: u.view, price: Price.eur(u.priceEur), status: u.status })),
      paymentSteps: row.paymentSteps.map(({ label, pct, due }) => ({ label, pct, due })),
    });
  }

  async slugTaken(slug: string) {
    return (await this.prisma.project.count({ where: { slug } })) > 0;
  }

  async save(project: Project) {
    const { id, units, paymentSteps, createdAt, ...p } = project.toSnapshot();
    const progress = project.takeRecordedProgress();
    const statusChanges = project.takeStatusChanges();
    const data = { ...p, description: p.description as Prisma.InputJsonValue };

    await this.prisma.$transaction(async (tx) => {
      await tx.project.upsert({ where: { id }, create: { id, createdAt, ...data }, update: data });
      for (const { price, status, ...u } of units) {
        // A unit's status is written on create, and afterwards only through statusChanges below.
        await tx.unit.upsert({
          where: { projectId_code: { projectId: id, code: u.code } },
          create: { ...u, status, projectId: id, priceEur: price.eur },
          update: { ...u, priceEur: price.eur },
        });
      }
      for (const change of statusChanges) {
        if (change.from === 'reserved') {
          const active = await tx.reservation.count({ where: { unit: { projectId: id, code: change.code }, status: { in: ['pending_deposit', 'deposit_paid'] } } });
          if (active && change.to !== 'sold') {
            throw new DomainError('project.unit_has_reservation', `Unit ${change.code} has an active reservation: cancel the reservation instead.`);
          }
        }
        const { count } = await tx.unit.updateMany({ where: { projectId: id, code: change.code, status: change.from }, data: { status: change.to } });
        if (!count) throw new DomainError('project.unit_changed', `Unit ${change.code} changed meanwhile (for example, a client reserved it). Reload and try again.`);
      }
      await tx.paymentStep.deleteMany({ where: { projectId: id } });
      await tx.paymentStep.createMany({ data: paymentSteps.map((s, i) => ({ ...s, projectId: id, position: i + 1 })) });
      await tx.progressUpdate.createMany({ data: progress.map((e) => ({ ...e, projectId: id })) });
    });
  }
}

@Injectable()
export class PrismaDeveloperDirectory extends DeveloperDirectory {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async idForName(name: string) {
    const dev = await this.prisma.developer.upsert({ where: { name }, create: { name }, update: {}, select: { id: true } });
    return dev.id;
  }
}
