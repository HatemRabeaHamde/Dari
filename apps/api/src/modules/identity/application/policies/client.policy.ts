import { Policy } from '@nestjs/authorization';
import type { AuthUser } from '../../domain/auth-user.js';

/** What a signed-in client (a buyer, not the team) may do with their own account. */
@Policy()
export class ClientPolicy {
  book(user: AuthUser | null) {
    return user?.role === 'client';
  }
}
