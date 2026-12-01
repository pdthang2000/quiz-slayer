import { type EventPublisher } from '../../shared/application/event-publisher';
import { type TransactionRunner } from '../../shared/application/transaction-runner';
import type { CardRepository } from '@quizslayer/domain/card-library/card-repository';
import { CardBack, CardFront } from '@quizslayer/domain/card-library/card-text';
import { CardId, UserId } from '@quizslayer/domain/card-library/ids';
import { CardTags } from './card-tags';

/**
 * CARD-07: the editor's Save sends front, back and the full tag list; only what changed
 * is applied (CARD-06 for the text). ADR-009: new tags and the card in one transaction.
 * CARD-08: `version` is the one the editor was shown; an outdated one → CardChanged.
 * TAG-16: every tag added to or removed from the card changes its version.
 */
export class EditCard {
  constructor(
    private readonly transactions: TransactionRunner,
    private readonly cards: CardRepository,
    private readonly events: EventPublisher,
    private readonly cardTags: CardTags,
  ) {}

  async execute(input: {
    userId: UserId;
    cardId: CardId;
    front: string;
    back: string;
    tagNames: string[];
    version: number;
  }): Promise<{ version: number }> {
    const front = CardFront.create(input.front);
    const back = CardBack.create(input.back);
    const { card, created } = await this.transactions.run(async () => {
      const card = await this.cardTags.load(input.userId, input.cardId);
      card.assertVersion(input.version); // before CardIsTrashed: trashing bumps the version
      card.edit(front, back); // CardIsTrashed before any tag is created
      const { tagIds, created } = await this.cardTags.resolve(
        input.userId,
        input.tagNames,
      );
      const before = new Set(card.tagIds);
      card.setTags(tagIds);
      const after = new Set(card.tagIds);
      await this.cards.save(card);
      await this.cardTags.tagsChanged(input.userId, [
        ...[...before].filter((id) => !after.has(id)),
        ...[...after].filter((id) => !before.has(id)),
      ]);
      return { card, created };
    });
    this.events.publish([
      ...created.flatMap((t) => t.pullEvents()),
      ...card.pullEvents(),
    ]);
    return { version: card.version + 1 };
  }
}
