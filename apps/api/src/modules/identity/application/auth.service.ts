import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import type { AuthSessionDto, SignInInput } from '@dari/shared';
import { UserRepository } from '../domain/user.repository.js';

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async signInStaff({ email, password }: SignInInput): Promise<AuthSessionDto> {
    const found = await this.users.findCredentials(email);
    // Verify against the dummy hash even for an unknown account.
    const valid = await this.hasher.verify(password, found?.passwordHash);
    if (!valid || !found || found.user.role !== 'staff') {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (this.hasher.needsRehash(found.passwordHash)) {
      await this.users.updatePasswordHash(found.user.id, await this.hasher.hash(password));
    }
    const { accessToken, expiresIn } = await this.tokens.issue(found.user.id, { method: 'password' });
    return { accessToken, expiresIn };
  }
}
