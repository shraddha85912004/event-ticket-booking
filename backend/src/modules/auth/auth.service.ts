import { User } from '@prisma/client';
import { ConflictError } from '../../errors/AppError';
import { hashPassword } from '../../utils/password';
import { signToken } from '../../utils/token';
import { AuthRepository, prismaAuthRepository } from './auth.repository';
import { RegisterInput } from './auth.schema';

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: 'USER' | 'ADMIN';
  createdAt: Date;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}

function toPublicUser(user: User): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

export class AuthService {
  constructor(private readonly repo: AuthRepository = prismaAuthRepository) {}

  /** Registers a standard USER account and issues a signed JWT. */
  async register(input: RegisterInput): Promise<AuthResult> {
    const existing = await this.repo.findByEmail(input.email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await hashPassword(input.password);
    // Role is always forced to USER on public registration to prevent privilege escalation.
    const user = await this.repo.create({
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'USER',
    });

    const token = signToken({ sub: user.id, email: user.email, role: user.role });
    return { user: toPublicUser(user), token };
  }
}

export const authService = new AuthService();
