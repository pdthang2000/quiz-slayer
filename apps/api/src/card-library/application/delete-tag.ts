import { type EventPublisher } from '../../shared/application/event-publisher';
import { TagId, UserId } from '@quizslayer/domain/card-library/ids';
import type { TagRepository } from '@quizslayer/domain/card-library/tag-repository';
import { TagNotFound } from './errors';

/** TAG-06, TAG-07, TRASH-06: hard delete; cards keep existing. TAG-16: `version` = the one the screen showed. */
export class DeleteTag {
  constructor(
    private readonly tags: TagRepository,
    private readonly events: EventPublisher,
  ) {}

  async execute(input: {
    userId: UserId;
    tagId: TagId;
    version: number;
  }): Promise<void> {
    const tag = await this.tags.findById(input.userId, input.tagId);
    if (!tag) throw new TagNotFound(input.tagId);
    tag.assertVersion(input.version);
    tag.delete();
    await this.tags.delete(tag);
    this.events.publish(tag.pullEvents());
  }
}
