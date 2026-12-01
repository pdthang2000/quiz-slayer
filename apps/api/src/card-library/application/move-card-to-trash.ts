import { type EventPublisher } from '../../shared/application/event-publisher';
import { type TransactionRunner } from '../../shared/application/transaction-runner';
import type { CardRepository } from '@quizslayer/domain/card-library/card-repository';
import { CardId, UserId } from '@quizslayer/domain/card-library/ids';
import { CardTags } from './card-tags';

/** TRASH-01, TRASH-10, TRASH-12. CARD-08: `version` = the one the screen showed. Returns the new version. */
export class MoveCardToTrash {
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
  }): Promise<{ version: number }> {
    const card = await this.transactions.run(async () => {
      const card = await this.cardTags.load(input.userId, input.cardId);
      card.assertVersion(input.version);
      card.moveToTrash(new Date());
      await this.cards.save(card);
      await this.cardTags.tagsChanged(input.userId, card.tagIds); // TAG-16: Active cards changed
      return card;
    });
    this.events.publish(card.pullEvents());
    return { version: card.version + 1 };
  }
}
