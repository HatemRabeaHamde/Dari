import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructure/prisma/prisma.service.js';
import { UserRepository } from '../domain/user.repository.js';

const publicFields = { id: true, email: true, name: true, role: true } as const;

@Injectable()
export class PrismaUserRepository extends UserRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  findById(id: string) {
    return this.prisma.user.findUnique({ where: { id }, select: publicFields });
  }

  async findCredentials(email: string) {
    const row = await this.prisma.user.findUnique({ where: { email: email.toLowerCase() }, select: { ...publicFields, passwordHash: true } });
    if (!row?.passwordHash) return null;
    const { passwordHash, ...user } = row;
    return { user, passwordHash };
  }

  async updatePasswordHash(id: string, passwordHash: string) {
    await this.prisma.user.update({ where: { id }, data: { passwordHash } });
  }
}
