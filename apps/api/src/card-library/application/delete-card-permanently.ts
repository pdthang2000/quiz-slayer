import { type EventPublisher } from '../../shared/application/event-publisher';
import { type TransactionRunner } from '../../shared/application/transaction-runner';
import type { CardRepository } from '@quizslayer/domain/card-library/card-repository';
import { CardId, UserId } from '@quizslayer/domain/card-library/ids';
import { CardTags } from './card-tags';

/** TRASH-05, TRASH-09, TRASH-10. CARD-08: `version` = the one the screen showed. */
export class DeleteCardPermanently {
  constructor(
    private readonly transactions: TransactionRunner,
    private readonly cards: CardRepository,
    private readonly events: EventPublisher,
    private readonly cardTags: CardTags,
  ) {}

  async execute(input: {
    userId: UserId;
    cardId: CardId;
    version: number;
  }): Promise<void> {
    const card = await this.transactions.run(async () => {
      const card = await this.cardTags.load(input.userId, input.cardId);
      card.assertVersion(input.version);
      card.deletePermanently();
      await this.cards.delete(card);
      return card;
    });
    this.events.publish(card.pullEvents());
  }
}
