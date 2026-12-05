import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { QCoinWalletChanged } from '@quizslayer/domain/daily-practice/errors';
import type { UserId } from '@quizslayer/domain/daily-practice/ids';
import type { LocalDate } from '@quizslayer/domain/daily-practice/local-date';
import type { QCoinWallet } from '@quizslayer/domain/daily-practice/qcoin-wallet';
import type { QCoinWalletRepository } from '@quizslayer/domain/daily-practice/repositories';
import { PrismaService } from '../../prisma/prisma.service';
import { toDbDate } from './mappers';
import { toLedgerRow, toQCoinWallet, toUnfrozenDayRows } from './qcoin.mapper';

const isUniqueViolation = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002';

/**
 * ADR-020: the wallet row, its recent ledger lines and the unfrozen days. The balance and
 * the new lines are written together; the unique indexes back up the once-a-day rules, and
 * a hit maps to QCoinWalletChanged like a moved version.
 */
@Injectable()
export class PrismaQCoinWalletRepository implements QCoinWalletRepository {
  constructor(private readonly prisma: PrismaService) {}

  async find(userId: UserId, sinceDay: LocalDate): Promise<QCoinWallet | null> {
    const row = await this.prisma.db.qCoinWallet.findUnique({
      where: { userId },
    });
    if (!row) return null;
    const entries = await this.prisma.db.qCoinLedgerEntry.findMany({
      where: { userId, day: { gte: toDbDate(sinceDay) } },
      orderBy: { createdAt: 'asc' },
    });
    return toQCoinWallet(row, entries);
  }

  async add(wallet: QCoinWallet): Promise<void> {
    try {
      await this.prisma.db.qCoinWallet.create({
        data: { userId: wallet.userId, balance: wallet.balance, version: 0 },
      });
      await this.appendEntries(wallet);
    } catch (e) {
      if (isUniqueViolation(e)) throw new QCoinWalletChanged();
      throw e;
    }
  }

  async save(wallet: QCoinWallet): Promise<void> {
    const { count } = await this.prisma.db.qCoinWallet.updateMany({
      where: { userId: wallet.userId, version: wallet.version },
      data: { balance: wallet.balance, version: { increment: 1 } },
    });
    if (count === 0) throw new QCoinWalletChanged();
    try {
      await this.appendEntries(wallet);
    } catch (e) {
      if (isUniqueViolation(e)) throw new QCoinWalletChanged();
      throw e;
    }
  }

  private async appendEntries(wallet: QCoinWallet): Promise<void> {
    const entries = wallet.newEntries;
    if (entries.length === 0) return;
    await this.prisma.db.qCoinLedgerEntry.createMany({
      data: entries.map((e) => toLedgerRow(randomUUID(), wallet.userId, e)),
    });
    const unfrozen = entries.flatMap((e) =>
      toUnfrozenDayRows(wallet.userId, e),
    );
    if (unfrozen.length > 0)
      await this.prisma.db.unfrozenDay.createMany({
        data: unfrozen,
        skipDuplicates: true,
      });
  }
}
