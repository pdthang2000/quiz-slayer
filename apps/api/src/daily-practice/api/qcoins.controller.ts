import { Controller, HttpCode, Post } from '@nestjs/common';
import { CheckIn } from '@quizslayer/application/daily-practice/qcoin-commands';
import { UserId } from '@quizslayer/domain/daily-practice/ids';
import { CurrentUser } from '../../shared/api/current-user.decorator';
import { TimeZone } from './time-zone.decorator';

/** QCoins (DP-72..DP-85, ADR-020). The balance itself is part of GET /practice/today. */
@Controller('qcoins')
export class QCoinsController {
  constructor(private readonly checkIn: CheckIn) {}

  /** DP-80: the app calls this when it opens; a repeat that day returns { earned: 0 }. */
  @Post('check-in')
  @HttpCode(200)
  checkInToday(@CurrentUser() user: string, @TimeZone() timeZone?: string) {
    return this.checkIn.execute({ userId: UserId(user), timeZone });
  }
}
