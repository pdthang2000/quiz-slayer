import { ListQuestionTags } from '../../question-bank/application/queries';
import { type IdGenerator } from '@quizslayer/application/shared/id-generator';
import { type Outbox } from '@quizslayer/application/shared/outbox';
import { type TransactionRunner } from '@quizslayer/application/shared/transaction-runner';
import { TrackId, type UserId } from '@quizslayer/domain/daily-practice/ids';
import type { TrackRepository } from '@quizslayer/domain/daily-practice/repositories';
import { Track } from '@quizslayer/domain/daily-practice/track';
import { QuestionTagNotFound, TrackNotFound } from './errors';
import { toTrackView, type TrackView } from './views';

/**
 * DP-09, DP-11, DP-15, G-2: follow a question tag that has quizzes. The same tag again:
 * a removed track becomes Active with its history and settings (DP-15); an Active one is
 * returned unchanged (G-10).
 */
export class AddTrack {
  constructor(
    private readonly transactions: TransactionRunner,
    private readonly tracks: TrackRepository,
    private readonly outbox: Outbox,
    private readonly ids: IdGenerator,
    private readonly questionTags: ListQuestionTags,
  ) {}

  async execute(input: {
    userId: UserId;
    tagName: string;
  }): Promise<TrackView> {
    const tags = await this.questionTags.execute({ userId: input.userId });
    const tag = tags.find(
      (t) => t.name === input.tagName.normalize('NFC').trim(),
    );
    if (!tag) throw new QuestionTagNotFound(input.tagName);
    return this.transactions.run(async () => {
      let track = await this.tracks.findByTagName(input.userId, tag.name);
      if (track) {
        track.addAgain();
        await this.tracks.save(track);
        await this.outbox.add(track.pullEvents());
        return { ...toTrackView(track), version: track.version + 1 };
      } else {
        track = Track.add({
          id: TrackId(this.ids.newId()),
          userId: input.userId,
          tagName: tag.name,
        });
        await this.tracks.add(track);
      }
      await this.outbox.add(track.pullEvents());
      return toTrackView(track);
    });
  }
}

/** DP-15: removing keeps the history. DP-53: from an outdated screen → TrackChanged. */
export class RemoveTrack {
  constructor(
    private readonly transactions: TransactionRunner,
    private readonly tracks: TrackRepository,
    private readonly outbox: Outbox,
  ) {}

  execute(input: {
    userId: UserId;
    trackId: TrackId;
    version: number;
  }): Promise<void> {
    return this.transactions.run(async () => {
      const track = await this.tracks.findById(input.userId, input.trackId);
      if (!track) throw new TrackNotFound(input.trackId);
      track.assertVersion(input.version); // before "removed": removing bumps the version
      if (!track.isActive) throw new TrackNotFound(input.trackId);
      track.remove();
      await this.tracks.save(track);
      await this.outbox.add(track.pullEvents());
    });
  }
}

/**
 * DP-12, DP-13: kinds and daily size; applies from the next daily set.
 * DP-53: from an outdated screen → TrackChanged.
 */
export class ChangeTrackSettings {
  constructor(
    private readonly transactions: TransactionRunner,
    private readonly tracks: TrackRepository,
    private readonly outbox: Outbox,
  ) {}

  execute(input: {
    userId: UserId;
    trackId: TrackId;
    kinds?: string[];
    dailySize?: number;
    version: number;
  }): Promise<TrackView> {
    return this.transactions.run(async () => {
      const track = await this.tracks.findById(input.userId, input.trackId);
      if (!track) throw new TrackNotFound(input.trackId);
      track.assertVersion(input.version); // before "removed": removing bumps the version
      if (!track.isActive) throw new TrackNotFound(input.trackId);
      track.changeSettings({ kinds: input.kinds, dailySize: input.dailySize });
      await this.tracks.save(track);
      await this.outbox.add(track.pullEvents());
      return { ...toTrackView(track), version: track.version + 1 };
    });
  }
}
