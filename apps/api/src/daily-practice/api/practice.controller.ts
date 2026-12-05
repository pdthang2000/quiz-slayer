import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { CurrentUser } from '../../shared/api/current-user.decorator';
import { IfMatchVersion } from '../../shared/api/if-match-version.decorator';
import { AnswerQuiz } from '@quizslayer/application/daily-practice/answer-quiz';
import {
  GetDailySession,
  GetToday,
  GetTrackBestStreak,
  ListTrackHistory,
  ListTrackOptions,
  ListTracks,
} from '@quizslayer/application/daily-practice/queries';
import { Unfreeze } from '@quizslayer/application/daily-practice/qcoin-commands';
import { SaveQuestionAsCard } from '@quizslayer/application/daily-practice/save-question-as-card';
import { StartDailySession } from '@quizslayer/application/daily-practice/start-daily-session';
import { WriteQuestionNote } from '@quizslayer/application/daily-practice/write-question-note';
import {
  AddTrack,
  ChangeTrackSettings,
  RemoveTrack,
} from '@quizslayer/application/daily-practice/track-commands';
import {
  DailySessionId,
  QuestionId,
  QuizId,
  TrackId,
  UserId,
} from '@quizslayer/domain/daily-practice/ids';
import {
  AddTrackDto,
  AnswerDto,
  NoteDto,
  SaveAsCardDto,
  TrackSettingsDto,
  UnfreezeDto,
} from './dto';
import { TimeZone } from './time-zone.decorator';

/** Daily Practice (daily-practice.md, ADR-013). Day-dependent calls need X-Time-Zone (DP-05). */
@Controller('practice')
export class PracticeController {
  constructor(
    private readonly getToday: GetToday,
    private readonly startDailySession: StartDailySession,
    private readonly getDailySession: GetDailySession,
    private readonly answerQuiz: AnswerQuiz,
    private readonly saveQuestionAsCard: SaveQuestionAsCard,
    private readonly writeQuestionNote: WriteQuestionNote,
    private readonly listTrackHistory: ListTrackHistory,
    private readonly getTrackBestStreak: GetTrackBestStreak,
    private readonly listTracks: ListTracks,
    private readonly listTrackOptions: ListTrackOptions,
    private readonly addTrack: AddTrack,
    private readonly removeTrack: RemoveTrack,
    private readonly changeTrackSettings: ChangeTrackSettings,
    private readonly unfreezeStreaks: Unfreeze,
  ) {}

  /** G-5, DP-09, DP-19: tracks with today's progress and streaks. */
  @Get('today')
  today(@CurrentUser() user: string, @TimeZone() timeZone?: string) {
    return this.getToday.execute({ userId: UserId(user), timeZone });
  }

  /**
   * DP-78, DP-84: one Unfreeze for every frozen streak, at the price the user saw (W17).
   * Returns the Today screen with the saved streaks. 409 UnfreezePriceChanged (W18), 422
   * NotEnoughQCoins (W16), 409 NothingToUnfreeze.
   */
  @Post('unfreeze')
  @HttpCode(200)
  async unfreeze(
    @CurrentUser() user: string,
    @Body() body: UnfreezeDto,
    @TimeZone() timeZone?: string,
  ) {
    const userId = UserId(user);
    await this.unfreezeStreaks.execute({
      userId,
      timeZone,
      expectedPrice: body.expectedPrice,
    });
    return this.getToday.execute({ userId, timeZone });
  }

  /** DP-31 Start; DP-22 resumes today's set if it exists. */
  @Post('tracks/:id/start')
  @HttpCode(200)
  start(
    @CurrentUser() user: string,
    @Param('id', ParseUUIDPipe) id: string,
    @TimeZone() timeZone?: string,
  ) {
    return this.startDailySession.execute({
      userId: UserId(user),
      trackId: TrackId(id),
      timeZone,
    });
  }

  /** DP-22, DP-26: a session with its quizzes and answers. */
  @Get('sessions/:id')
  session(
    @CurrentUser() user: string,
    @Param('id', ParseUUIDPipe) id: string,
    @TimeZone() timeZone?: string,
  ) {
    return this.getDailySession.execute({
      userId: UserId(user),
      sessionId: DailySessionId(id),
      timeZone,
    });
  }

  /** DP-03, DP-20, DP-21: answer one quiz; returns the session with the feedback. */
  @Post('sessions/:id/quizzes/:quizId/answer')
  @HttpCode(200)
  async answer(
    @CurrentUser() user: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('quizId', ParseUUIDPipe) quizId: string,
    @Body() body: AnswerDto,
    @TimeZone() timeZone?: string,
  ) {
    const userId = UserId(user);
    const sessionId = DailySessionId(id);
    await this.answerQuiz.execute({
      userId,
      sessionId,
      quizId: QuizId(quizId),
      choices: body.choices,
      timeZone,
    });
    return this.getDailySession.execute({ userId, sessionId, timeZone });
  }

  /** DP-10, DP-32, DP-40, DP-49, DP-64: creates a Card through Card Library. */
  @Post('sessions/:id/questions/:questionId/save-as-card')
  @HttpCode(201)
  saveAsCard(
    @CurrentUser() user: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('questionId', ParseUUIDPipe) questionId: string,
    @Body() body?: SaveAsCardDto,
  ) {
    return this.saveQuestionAsCard.execute({
      userId: UserId(user),
      sessionId: DailySessionId(id),
      questionId: QuestionId(questionId),
      edited: body,
    });
  }

  /** DP-41..DP-51: empty text removes the note. */
  @Put('sessions/:id/questions/:questionId/note')
  writeNote(
    @CurrentUser() user: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('questionId', ParseUUIDPipe) questionId: string,
    @Body() body: NoteDto,
    @IfMatchVersion() version: number,
  ) {
    return this.writeQuestionNote.execute({
      userId: UserId(user),
      sessionId: DailySessionId(id),
      questionId: QuestionId(questionId),
      text: body.text,
      version,
    });
  }

  /** DP-26 */
  @Get('tracks/:id/history')
  history(
    @CurrentUser() user: string,
    @Param('id', ParseUUIDPipe) id: string,
    @TimeZone() timeZone?: string,
  ) {
    return this.listTrackHistory.execute({
      userId: UserId(user),
      trackId: TrackId(id),
      timeZone,
    });
  }

  /** DP-69 */
  @Get('tracks/:id/best-streak')
  bestStreak(
    @CurrentUser() user: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.getTrackBestStreak.execute({
      userId: UserId(user),
      trackId: TrackId(id),
    });
  }

  @Get('tracks')
  tracks(@CurrentUser() user: string) {
    return this.listTracks.execute({ userId: UserId(user) });
  }

  /** G-2: question tags with quiz counts, to add a track from. */
  @Get('track-options')
  trackOptions(@CurrentUser() user: string) {
    return this.listTrackOptions.execute({ userId: UserId(user) });
  }

  /** DP-09, DP-15, G-10 */
  @Post('tracks')
  add(@CurrentUser() user: string, @Body() body: AddTrackDto) {
    return this.addTrack.execute({
      userId: UserId(user),
      tagName: body.tagName,
    });
  }

  /** DP-12, DP-13, DP-53 */
  @Patch('tracks/:id')
  settings(
    @CurrentUser() user: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: TrackSettingsDto,
    @IfMatchVersion() version: number,
  ) {
    return this.changeTrackSettings.execute({
      userId: UserId(user),
      trackId: TrackId(id),
      kinds: body.kinds,
      dailySize: body.dailySize,
      version,
    });
  }

  /** DP-15: history stays. DP-53 */
  @Delete('tracks/:id')
  @HttpCode(204)
  remove(
    @CurrentUser() user: string,
    @Param('id', ParseUUIDPipe) id: string,
    @IfMatchVersion() version: number,
  ) {
    return this.removeTrack.execute({
      userId: UserId(user),
      trackId: TrackId(id),
      version,
    });
  }
}
