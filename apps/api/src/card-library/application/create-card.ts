import { type EventPublisher } from '../../shared/application/event-publisher';
import { type TransactionRunner } from '../../shared/application/transaction-runner';
import { type IdGenerator } from '../../shared/application/id-generator';
import { Card } from '@quizslayer/domain/card-library/card';
import type { CardRepository } from '@quizslayer/domain/card-library/card-repository';
import { CardBack, CardFront } from '@quizslayer/domain/card-library/card-text';
import { CardId, UserId } from '@quizslayer/domain/card-library/ids';
import { CardTags } from './card-tags';

/**
 * TAG-05: unknown tag names are created. ADR-009: tags and card in one transaction.
 * TAG-16: every tag the new card gets (new or existing) changes its version.
 */
export class CreateCard {
  constructor(
    private readonly transactions: TransactionRunner,
    private readonly cards: CardRepository,
    private readonly events: EventPublisher,
    private readonly ids: IdGenerator,
    private readonly cardTags: CardTags,
  ) {}

  /** A public service for other contexts too, so `userId` is a plain string. */
  async execute(input: {
    userId: string;
    front: string;
    back: string;
    tagNames: string[];
  }): Promise<CardId> {
    const userId = UserId(input.userId);
    const front = CardFront.create(input.front);
    const back = CardBack.create(input.back);
    const { card, created } = await this.transactions.run(async () => {
      const { tagIds, created } = await this.cardTags.resolve(
        userId,
        input.tagNames,
      );
      const card = Card.create({
        id: CardId(this.ids.newId()),
        userId,
        front,
        back,
        tagIds,
      });
      await this.cards.add(card);
      await this.cardTags.tagsChanged(userId, card.tagIds);
      return { card, created };
    });
    this.events.publish([
      ...created.flatMap((t) => t.pullEvents()),
      ...card.pullEvents(),
    ]);
    return card.id;
  }
}
