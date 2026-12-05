import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { Email } from '@quizslayer/domain/identity/email';
import { UserExists } from '@quizslayer/domain/identity/errors';
import { ProviderUserId, UserId } from '@quizslayer/domain/identity/ids';
import type { Invitation } from '@quizslayer/domain/identity/invitation';
import type {
  InvitationRepository,
  UserRepository,
} from '@quizslayer/domain/identity/repositories';
import { User } from '@quizslayer/domain/identity/user';

const isUniqueViolation = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';

@Injectable()
export class PrismaUserRepository implements UserRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByProviderUserId(id: ProviderUserId): Promise<User | null> {
    const row = await this.prisma.db.appUser.findUnique({
      where: { providerUserId: id },
    });
    return row
      ? User.reconstitute({
          id: UserId(row.id),
          providerUserId: ProviderUserId(row.providerUserId),
          email: Email.create(row.email),
        })
      : null;
  }

  async exists(id: UserId): Promise<boolean> {
    return (await this.prisma.db.appUser.count({ where: { id } })) > 0;
  }

  async add(user: User): Promise<void> {
    try {
      await this.prisma.db.appUser.create({
        data: {
          id: user.id,
          providerUserId: user.providerUserId,
          email: user.email.value,
        },
      });
    } catch (e) {
      if (isUniqueViolation(e)) throw new UserExists();
      throw e;
    }
  }
}

@Injectable()
export class PrismaInvitationRepository implements InvitationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByEmail(email: Email): Promise<Invitation | null> {
    const row = await this.prisma.db.invitation.findUnique({
      where: { email: email.value },
    });
    return row
      ? {
          email: Email.create(row.email),
          presetUserId: row.presetUserId ? UserId(row.presetUserId) : null,
        }
      : null;
  }
}
