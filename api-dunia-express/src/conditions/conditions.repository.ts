import { Inject, Injectable } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import { DRIZZLE, type DrizzleDB } from '../database/database.constants.js';
import {
  categories,
  conditionsAttributes,
  conditionsAttributesOperator,
  conditionsOperator,
  tagList,
  type ConditionsAttribute,
} from '../database/schema/index.js';

export interface JoinedAttributeOperatorRow {
  attribute: Pick<
    ConditionsAttribute,
    'id' | 'attributeName' | 'label' | 'dataType'
  >;
  operator: {
    id: string;
    name: string;
    label: string;
  } | null;
}

@Injectable()
export class ConditionsRepository {
  constructor(@Inject(DRIZZLE) private readonly db: DrizzleDB) {}

  async findAttributesWithOperators(): Promise<JoinedAttributeOperatorRow[]> {
    return this.db
      .select({
        attribute: {
          id: conditionsAttributes.id,
          attributeName: conditionsAttributes.attributeName,
          label: conditionsAttributes.label,
          dataType: conditionsAttributes.dataType,
        },
        operator: {
          id: conditionsOperator.id,
          name: conditionsOperator.operator,
          label: conditionsOperator.title,
        },
      })
      .from(conditionsAttributes)
      .leftJoin(
        conditionsAttributesOperator,
        eq(
          conditionsAttributes.id,
          conditionsAttributesOperator.conditionsAttributesId,
        ),
      )
      .leftJoin(
        conditionsOperator,
        eq(
          conditionsAttributesOperator.conditionsOperatorId,
          conditionsOperator.id,
        ),
      )
      .orderBy(
        asc(conditionsAttributes.attributeName),
        asc(conditionsOperator.title),
      );
  }

  async findCategoryOptions(
    limit = 10,
  ): Promise<Array<{ id: string; title: string; color: string | null }>> {
    return this.db
      .select({
        id: categories.id,
        title: categories.title,
        color: categories.color,
      })
      .from(categories)
      .orderBy(asc(categories.title), asc(categories.id))
      .limit(limit);
  }

  async findTagOptions(
    limit = 10,
  ): Promise<Array<{ id: string; value: string }>> {
    return this.db
      .select({
        id: tagList.id,
        value: tagList.value,
      })
      .from(tagList)
      .orderBy(asc(tagList.value))
      .limit(limit);
  }
}
