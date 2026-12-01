import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { CardsController } from './api/cards.controller';
import { DomainErrorFilter } from './api/domain-error.filter';
import { TagsController } from './api/tags.controller';
import { TrashController } from './api/trash.controller';
import { CardTags } from './application/card-tags';
import { CreateCard } from './application/create-card';
import { DeleteCardPermanently } from './application/delete-card-permanently';
import { DeleteTag } from './application/delete-tag';
import { EditCard } from './application/edit-card';
import { EmptyTrash } from './application/empty-trash';
import { MoveCardToTrash } from './application/move-card-to-trash';
import { AddCardsToTag } from './application/add-cards-to-tag';
import {
  GetCard,
  GetCardsByIds,
  ListCards,
  ListCardsToAddToTag,
  ListStudyCardIds,
  ListTags,
  ListTagsOfCard,
  ListTrash,
} from './application/queries';
import { RemoveCardsFromTag } from './application/remove-cards-from-tag';
import { RenameTag } from './application/rename-tag';
import { RestoreCard } from './application/restore-card';
import {
  CARD_LIBRARY_QUERIES,
  CARD_REPOSITORY,
  TAG_REPOSITORY,
} from './card-library.tokens';
import { PrismaCardLibraryQueries } from './infrastructure/prisma-card-library.queries';
import { PrismaCardRepository } from './infrastructure/prisma-card.repository';
import { PrismaTagRepository } from './infrastructure/prisma-tag.repository';
import { useCase } from '../shared/use-case.provider';
import { EVENT_PUBLISHER } from '../shared/application/event-publisher';
import { ID_GENERATOR } from '../shared/application/id-generator';
import { TRANSACTION_RUNNER } from '../shared/application/transaction-runner';

@Module({
  controllers: [CardsController, TrashController, TagsController],
  providers: [
    { provide: CARD_REPOSITORY, useClass: PrismaCardRepository },
    { provide: TAG_REPOSITORY, useClass: PrismaTagRepository },
    { provide: CARD_LIBRARY_QUERIES, useClass: PrismaCardLibraryQueries },
    { provide: APP_FILTER, useClass: DomainErrorFilter },
    useCase(CardTags, [TAG_REPOSITORY, CARD_REPOSITORY, ID_GENERATOR]),
    useCase(CreateCard, [
      TRANSACTION_RUNNER,
      CARD_REPOSITORY,
      EVENT_PUBLISHER,
      ID_GENERATOR,
      CardTags,
    ]),
    useCase(EditCard, [
      TRANSACTION_RUNNER,
      CARD_REPOSITORY,
      EVENT_PUBLISHER,
      CardTags,
    ]),
    useCase(MoveCardToTrash, [
      TRANSACTION_RUNNER,
      CARD_REPOSITORY,
      EVENT_PUBLISHER,
      CardTags,
    ]),
    useCase(RestoreCard, [
      TRANSACTION_RUNNER,
      CARD_REPOSITORY,
      EVENT_PUBLISHER,
      CardTags,
    ]),
    useCase(DeleteCardPermanently, [
      TRANSACTION_RUNNER,
      CARD_REPOSITORY,
      EVENT_PUBLISHER,
      CardTags,
    ]),
    useCase(EmptyTrash, [TRANSACTION_RUNNER, CARD_REPOSITORY, EVENT_PUBLISHER]),
    useCase(RenameTag, [
      TRANSACTION_RUNNER,
      TAG_REPOSITORY,
      CARD_REPOSITORY,
      CARD_LIBRARY_QUERIES,
      EVENT_PUBLISHER,
    ]),
    useCase(DeleteTag, [TAG_REPOSITORY, EVENT_PUBLISHER]),
    useCase(AddCardsToTag, [
      TRANSACTION_RUNNER,
      CARD_REPOSITORY,
      TAG_REPOSITORY,
      EVENT_PUBLISHER,
      CardTags,
    ]),
    useCase(RemoveCardsFromTag, [
      TRANSACTION_RUNNER,
      CARD_REPOSITORY,
      TAG_REPOSITORY,
      EVENT_PUBLISHER,
      CardTags,
    ]),
    useCase(ListCards, [CARD_LIBRARY_QUERIES]),
    useCase(ListStudyCardIds, [CARD_LIBRARY_QUERIES]),
    useCase(GetCardsByIds, [CARD_LIBRARY_QUERIES]),
    useCase(ListCardsToAddToTag, [CARD_LIBRARY_QUERIES]),
    useCase(ListTagsOfCard, [CARD_LIBRARY_QUERIES]),
    useCase(GetCard, [CARD_LIBRARY_QUERIES]),
    useCase(ListTrash, [CARD_LIBRARY_QUERIES]),
    useCase(ListTags, [CARD_LIBRARY_QUERIES]),
  ],
  /** Public application service for other contexts: Daily Practice "Save as card" (DP-10). */
  exports: [CreateCard],
})
export class CardLibraryModule {}
