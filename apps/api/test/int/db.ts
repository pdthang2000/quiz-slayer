import { PrismaService } from '../../src/prisma/prisma.service';

/** One client per test file. */
export function connectTestDb(): PrismaService {
  return new PrismaService();
}

/** Empties every Card Library table. Test setup only. */
export async function resetDb(prisma: PrismaService): Promise<void> {
  await prisma.db.$executeRaw`TRUNCATE card_tag, card, tag`;
}

/** Empties every Question Bank and Daily Practice table. Test setup only. */
export async function resetPracticeDb(prisma: PrismaService): Promise<void> {
  await prisma.db
    .$executeRaw`TRUNCATE outbox_event, question_note, quiz_progress, daily_session, track, quiz_tag, question, quiz, quiz_set`;
}

/** Empties the Identity tables. Test setup only. */
export async function resetIdentityDb(prisma: PrismaService): Promise<void> {
  await prisma.db.$executeRaw`TRUNCATE app_user, invitation`;
}

/** Empties the Social tables. Test setup only. */
export async function resetSocialDb(prisma: PrismaService): Promise<void> {
  await prisma.db.$executeRaw`TRUNCATE profile`;
}

export async function resetQCoinDb(prisma: PrismaService): Promise<void> {
  await prisma.db
    .$executeRaw`TRUNCATE outbox_event, qcoin_wallet, qcoin_ledger_entry, unfrozen_day`;
}
