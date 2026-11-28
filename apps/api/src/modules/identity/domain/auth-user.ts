import type { AuthUserDto } from '@dari/shared';

/** The signed-in user as every guard, policy and handler sees it. */
export type AuthUser = AuthUserDto;

declare module '@nestjs/authentication' {
  interface AuthenticationTypes {
    user: AuthUser;
    refreshTokens: false;
  }
}
