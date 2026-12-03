import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  ProfileChanged,
  ProfileExists,
  UsernameTaken,
} from '@quizslayer/domain/social/errors';
import type { UserId } from '@quizslayer/domain/social/ids';
import type { Profile } from '@quizslayer/domain/social/profile';
import type { ProfileRepository } from '@quizslayer/domain/social/repositories';
import type { Username } from '@quizslayer/domain/social/username';
import { toProfile, toProfileData } from './mappers';

/** Which unique index a P2002 hit, if any. */
function uniqueViolation(e: unknown): string | null {
  if (
    !(e instanceof Prisma.PrismaClientKnownRequestError) ||
    e.code !== 'P2002'
  )
    return null;
  const target = (e.meta as { target?: unknown } | undefined)?.target;
  return Array.isArray(target) ? target.join(',') : String(target);
}

@Injectable()
export class PrismaProfileRepository implements ProfileRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByUserId(userId: UserId): Promise<Profile | null> {
    const row = await this.prisma.db.profile.findUnique({ where: { userId } });
    return row ? toProfile(row) : null;
  }

  async findByUsername(username: Username): Promise<Profile | null> {
    const row = await this.prisma.db.profile.findUnique({
      where: { username: username.value },
    });
    return row ? toProfile(row) : null;
  }

  async add(profile: Profile): Promise<void> {
    try {
      await this.prisma.db.profile.create({
        data: { userId: profile.userId, ...toProfileData(profile), version: 0 },
      });
    } catch (e) {
      // SOC-04: two people picking the same name at the same moment.
      const target = uniqueViolation(e);
      if (target?.includes('username'))
        throw new UsernameTaken(profile.username.value);
      if (target) throw new ProfileExists();
      throw e;
    }
  }

  async save(profile: Profile): Promise<void> {
    try {
      const { count } = await this.prisma.db.profile.updateMany({
        where: { userId: profile.userId, version: profile.version },
        data: { ...toProfileData(profile), version: { increment: 1 } },
      });
      if (count === 0) throw new ProfileChanged();
    } catch (e) {
      if (uniqueViolation(e)?.includes('username'))
        throw new UsernameTaken(profile.username.value);
      throw e;
    }
  }
}
