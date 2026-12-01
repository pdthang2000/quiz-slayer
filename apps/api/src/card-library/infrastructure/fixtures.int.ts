import { randomUUID } from 'node:crypto';
import { Card } from '@quizslayer/domain/card-library/card';
import { CardBack, CardFront } from '@quizslayer/domain/card-library/card-text';
import { CardId, TagId, UserId } from '@quizslayer/domain/card-library/ids';
import { Tag } from '@quizslayer/domain/card-library/tag';
import { TagColor } from '@quizslayer/domain/card-library/tag-color';
import { TagName } from '@quizslayer/domain/card-library/tag-name';

export const newUserId = () => UserId(randomUUID());

export function newTag(userId: UserId, name: string, color = 'blue'): Tag {
  return Tag.create({
    id: TagId(randomUUID()),
    userId,
    name: TagName.create(name),
    color: TagColor.from(color),
  });
}

export function newCard(
  userId: UserId,
  front: string,
  tags: Tag[] = [],
  back = 'back',
): Card {
  return Card.create({
    id: CardId(randomUUID()),
    userId,
    front: CardFront.create(front),
    back: CardBack.create(back),
    tagIds: tags.map((t) => t.id),
  });
}
