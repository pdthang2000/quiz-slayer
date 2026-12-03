import { Module } from '@nestjs/common';
import { CardLibraryModule } from './card-library/card-library.module';
import { DailyPracticeModule } from './daily-practice/daily-practice.module';
import { QuestionBankModule } from './question-bank/question-bank.module';
import { HealthController } from './health.controller';
import { IdentityModule } from './identity/identity.module';
import { PrismaModule } from './prisma/prisma.module';
import { SharedModule } from './shared/shared.module';
import { SocialModule } from './social/social.module';

@Module({
  imports: [
    PrismaModule,
    SharedModule,
    IdentityModule,
    CardLibraryModule,
    QuestionBankModule,
    DailyPracticeModule,
    SocialModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
