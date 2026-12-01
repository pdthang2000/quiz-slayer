import { Tag as TagRow } from '@prisma/client';
import { TagId, UserId } from '@quizslayer/domain/card-library/ids';
import { Tag } from '@quizslayer/domain/card-library/tag';
import { TagColor } from '@quizslayer/domain/card-library/tag-color';
import { TagName } from '@quizslayer/domain/card-library/tag-name';

export function toTag(row: TagRow): Tag {
  return Tag.reconstitute({
    id: TagId(row.id),
    userId: UserId(row.userId),
    name: TagName.create(row.name),
    color: TagColor.from(row.color),
    version: row.version,
  });
}
