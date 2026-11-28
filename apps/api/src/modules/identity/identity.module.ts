import { Module } from '@nestjs/common';
import { EmailSignInService } from './application/email-sign-in.service.js';
import { EmailSignInCodeMail } from './infrastructure/mail/email-sign-in-code.mail.js';
import { AuthService } from './application/auth.service.js';
import { SignInHandler } from './application/commands/sign-in.handler.js';
import { ClientPolicy } from './application/policies/client.policy.js';
import { StaffPolicy } from './application/policies/staff.policy.js';
import { UserRepository } from './domain/user.repository.js';
import { JwtAuth } from './infrastructure/jwt-auth.provider.js';
import { PrismaUserRepository } from './infrastructure/prisma-user.repository.js';
import { AuthController } from './presentation/auth.controller.js';

@Module({
  controllers: [AuthController],
  providers: [AuthService, EmailSignInService, EmailSignInCodeMail, SignInHandler, JwtAuth, StaffPolicy, ClientPolicy, { provide: UserRepository, useClass: PrismaUserRepository }],
  exports: [StaffPolicy, ClientPolicy],
})
export class IdentityModule {}
