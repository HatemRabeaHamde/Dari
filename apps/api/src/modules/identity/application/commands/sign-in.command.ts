import { Command } from '@nestjs/cqrs';
import type { AuthSessionDto, SignInInput } from '@dari/shared';

export class SignInCommand extends Command<AuthSessionDto> {
  constructor(readonly input: SignInInput) {
    super();
  }
}
