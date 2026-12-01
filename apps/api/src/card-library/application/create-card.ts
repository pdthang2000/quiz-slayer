import { Inject, Injectable } from '@nestjs/common';
import {
  EVENT_PUBLISHER,
  type EventPublisher,
} from '../../shared/application/event-publisher';
import {
  TRANSACTION_RUNNER,
  type TransactionRunner,
} from '../../shared/application/transaction-runner';
import {
  ID_GENERATOR,
  type IdGenerator,
} from '../../shared/application/id-generator';
import { CARD_REPOSITORY } from '../card-library.tokens';
import { Card } from '../domain/card';
import type { CardRepository } from '../domain/card-repository';
import { CardBack, CardFront } from '../domain/card-text';
import { CardId, UserId } from '../domain/ids';
import { CardTags } from './card-tags';

/**
 * TAG-05: unknown tag names are created. ADR-009: tags and card in one transaction.
 * TAG-16: every tag the new card gets (new or existing) changes its version.
 */
@Injectable()
export class CreateCard {
  constructor(
    @Inject(TRANSACTION_RUNNER)
    private readonly transactions: TransactionRunner,
    @Inject(CARD_REPOSITORY) private readonly cards: CardRepository,
    @Inject(EVENT_PUBLISHER) private readonly events: EventPublisher,
    @Inject(ID_GENERATOR) private readonly ids: IdGenerator,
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
