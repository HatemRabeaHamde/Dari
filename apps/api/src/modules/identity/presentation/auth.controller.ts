import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { CurrentUser, Public } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Throttle } from '@nestjs/throttler';
import { requestEmailCodeSchema, signInSchema, verifyEmailCodeSchema, type RequestEmailCodeDto, type SignInInput, type VerifyEmailCodeDto } from '@dari/shared';
import { ZodPipe } from '../../../shared/presentation/zod.pipe.js';
import { EmailSignInService } from '../application/email-sign-in.service.js';
import { SignInCommand } from '../application/commands/sign-in.command.js';
import type { AuthUser } from '../domain/auth-user.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly commands: CommandBus, private readonly emailSignIn: EmailSignInService) {}

  @Public()
  @Post('sign-in')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  signIn(@Body(new ZodPipe(signInSchema)) body: SignInInput) {
    return this.commands.execute(new SignInCommand(body));
  }

  @Public()
  @Post('email/request')
  @HttpCode(200)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  requestEmailCode(@Body(new ZodPipe(requestEmailCodeSchema)) body: RequestEmailCodeDto) {
    return this.emailSignIn.requestCode(body);
  }

  @Public()
  @Post('email/verify')
  @HttpCode(200)
  @Throttle({ default: { limit: 15, ttl: 60_000 } })
  verifyEmailCode(@Body(new ZodPipe(verifyEmailCodeSchema)) body: VerifyEmailCodeDto) {
    return this.emailSignIn.verifyCode(body);
  }

  @Get('me')
  @Can.Anyone()
  me(@CurrentUser() user: AuthUser) {
    return user;
  }
}
