import { Role, User } from '@prisma/client';
import { prisma } from '../../db/prisma';

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}

export interface AuthRepository {
  findByEmail(email: string): Promise<User | null>;
  create(data: CreateUserData): Promise<User>;
}

export const prismaAuthRepository: AuthRepository = {
  findByEmail(email) {
    return prisma.user.findUnique({ where: { email } });
  },
  create(data) {
    return prisma.user.create({ data });
  },
};
