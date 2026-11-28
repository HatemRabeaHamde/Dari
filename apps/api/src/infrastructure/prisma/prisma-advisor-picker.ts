import { Injectable } from '@nestjs/common';
import { AdvisorPicker } from '../../shared/domain/advisor-picker.js';
import { PrismaService } from './prisma.service.js';

/**
 * Fewest open viewings plus active reservations wins; the longest-serving advisor wins a tie.
 * Only staff with a name: the client is told who will message them ("Samira will message you").
 */
@Injectable()
export class PrismaAdvisorPicker extends AdvisorPicker {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async pick() {
    const staff = await this.prisma.user.findMany({
      where: { role: 'staff', name: { not: null } },
      orderBy: { createdAt: 'asc' },
      select: {
        id: true,
        _count: {
          select: {
            advisedViewings: { where: { status: { in: ['requested', 'confirmed'] } } },
            advisedReservations: { where: { status: { in: ['pending_deposit', 'deposit_paid'] } } },
          },
        },
      },
    });
    const load = (s: (typeof staff)[number]) => s._count.advisedViewings + s._count.advisedReservations;
    staff.sort((a, b) => load(a) - load(b));
    return staff[0]?.id ?? null;
  }
}
