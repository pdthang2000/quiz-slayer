import { type EventPublisher } from '../../shared/application/event-publisher';
import { type TransactionRunner } from '../../shared/application/transaction-runner';
import type { CardRepository } from '@quizslayer/domain/card-library/card-repository';
import { CardId, TagId, UserId } from '@quizslayer/domain/card-library/ids';
import type { TagRepository } from '@quizslayer/domain/card-library/tag-repository';
import { CardTags } from './card-tags';
import { changeTagMembership } from './tag-membership';
import type { CardVersion, TagVersion } from './versions';

/**
 * CARDTAG-08: the tag's card picker adds several cards to the tag, all or nothing (ADR-011).
 * Each card sends the version the picker showed (CARD-08). A full card → TooManyTags naming it.
 */
export class AddCardsToTag {
  constructor(
    private readonly transactions: TransactionRunner,
    private readonly cards: CardRepository,
    private readonly tags: TagRepository,
    private readonly events: EventPublisher,
    private readonly cardTags: CardTags,
  ) {}

  execute(input: {
    userId: UserId;
    tagId: TagId;
    tagVersion: number;
    cards: { cardId: CardId; version: number }[];
  }): Promise<{ tag: TagVersion; cards: CardVersion[] }> {
    const deps = {
      transactions: this.transactions,
      cards: this.cards,
      tags: this.tags,
      events: this.events,
      cardTags: this.cardTags,
    };
    return changeTagMembership(deps, input, (card, tagId) =>
      card.addTag(tagId),
    );
  }
}
