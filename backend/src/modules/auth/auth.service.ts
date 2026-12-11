import { User } from '@prisma/client';
import { ConflictError, UnauthorizedError } from '../../errors/AppError';
import { comparePassword, DUMMY_PASSWORD_HASH, hashPassword } from '../../utils/password';
import { signToken } from '../../utils/token';
import { AuthRepository, prismaAuthRepository } from './auth.repository';
import { LoginInput, RegisterInput } from './auth.schema';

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

    const token = signToken({ userId: user.id, role: user.role });
    return { user: toPublicUser(user), token };
  }

  /** Verifies credentials and issues a signed JWT without revealing whether an email exists. */
  async login(input: LoginInput): Promise<AuthResult> {
    const user = await this.repo.findByEmail(input.email);
    const hashToCheck = user?.passwordHash ?? DUMMY_PASSWORD_HASH;
    const passwordMatches = await comparePassword(input.password, hashToCheck);

    if (!user || !passwordMatches) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const token = signToken({ userId: user.id, role: user.role });
    return { user: toPublicUser(user), token };
  }
}

export const authService = new AuthService();
