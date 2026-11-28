import type { AuthUser } from './auth-user.js';

export interface Credentials {
  user: AuthUser;
  passwordHash: string;
}

/** Port for loading users. The hash leaves the repository only through findCredentials(). */
export abstract class UserRepository {
  abstract findById(id: string): Promise<AuthUser | null>;
  abstract findCredentials(email: string): Promise<Credentials | null>;
  abstract updatePasswordHash(id: string, passwordHash: string): Promise<void>;
}
