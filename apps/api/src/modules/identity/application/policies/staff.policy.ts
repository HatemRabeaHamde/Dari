import { Policy } from '@nestjs/authorization';
import type { AuthUser } from '../../domain/auth-user.js';

/** Who may use the team space (/api/admin/*). */
@Policy()
export class StaffPolicy {
  manage(user: AuthUser | null) {
    return user?.role === 'staff';
  }
}
