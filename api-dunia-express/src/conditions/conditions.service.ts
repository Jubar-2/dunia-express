import { Injectable } from '@nestjs/common';
import {
  ConditionsRepository,
  type JoinedAttributeOperatorRow,
} from './conditions.repository.js';
import {
  productStatusEnum,
  productTypeEnum,
  type ConditionsAttribute,
} from '../database/schema/index.js';

export interface ConditionOption {
  label: string;
  value: string;
}

export interface ConditionOperatorItem {
  id: number;
  name: string;
  label: string;
}

export interface ConditionAttributeValueConfig {
  type: 'INPUT' | 'SELECT';
  inputType: 'TEXT' | 'NUMBER' | 'BOOLEAN' | 'SELECT';
  options?: ConditionOption[];
}

export interface ConditionAttributeWithOperators {
  id: number;
  attributeName: string;
  label: string;
  dataType: ConditionsAttribute['dataType'];
  value: ConditionAttributeValueConfig;
  operators: ConditionOperatorItem[];
}

@Injectable()
export class ConditionsService {
  constructor(private readonly conditionsRepository: ConditionsRepository) {}

  async getAttributesWithOperators(): Promise<
    ConditionAttributeWithOperators[]
  > {
    const rows = await this.conditionsRepository.findAttributesWithOperators();

    const grouped = new Map<
      number,
      {
        attribute: JoinedAttributeOperatorRow['attribute'];
        operators: ConditionOperatorItem[];
        seenOperatorIds: Set<number>;
      }
    >();

    console.log('Rows fetched from repository:', rows); // Debugging line

    for (const row of rows) {
      let entry = grouped.get(row.attribute.id);
      if (!entry) {
        entry = {
          attribute: row.attribute,
          operators: [],
          seenOperatorIds: new Set<number>(),
        };
        grouped.set(row.attribute.id, entry);
      }

      if (row.operator?.id && !entry.seenOperatorIds.has(row.operator.id)) {
        entry.seenOperatorIds.add(row.operator.id);
        entry.operators.push({
          id: row.operator.id,
          name: row.operator.name,
          label: row.operator.label,
        });
      }
    }

    const labelsPresent = new Set(
      Array.from(grouped.values()).map((g) =>
        g.attribute.label.trim().toUpperCase(),
      ),
    );

    const [categoryRows, tagRows] = await Promise.all([
      labelsPresent.has('CATEGORY')
        ? this.conditionsRepository.findCategoryOptions(10)
        : Promise.resolve([]),
      labelsPresent.has('TAG') || labelsPresent.has('TAGS')
        ? this.conditionsRepository.findTagOptions(10)
        : Promise.resolve([]),
    ]);

    const categoryOptions = this.dedupeOptions(
      categoryRows.map((cat) => ({
        label: cat.title?.trim() || cat.color?.trim() || cat.id,
        value: cat.id,
      })),
    );

    const tagOptions = this.dedupeOptions(
      tagRows.map((t) => ({
        label: t.value,
        value: String(t.id),
      })),
    );

    const statusOptions = this.enumToOptions(productStatusEnum.enumValues);
    const typeOptions = this.enumToOptions(productTypeEnum.enumValues);

    return Array.from(grouped.values()).map(({ attribute, operators }) => ({
      id: attribute.id,
      attributeName: attribute.attributeName,
      label: attribute.label,
      dataType: attribute.dataType,
      value: this.buildValueConfig(
        attribute,
        categoryOptions,
        tagOptions,
        statusOptions,
        typeOptions,
      ),
      operators,
    }));
  }

  private enumToOptions(values: readonly string[]): ConditionOption[] {
    return values.map((val) => ({
      label: val.charAt(0).toUpperCase() + val.slice(1).toLowerCase(),
      value: val,
    }));
  }

  private dedupeOptions(options: ConditionOption[]): ConditionOption[] {
    const seen = new Set<string>();
    const unique: ConditionOption[] = [];
    for (const opt of options) {
      if (seen.has(opt.value)) continue;
      seen.add(opt.value);
      unique.push(opt);
    }
    return unique;
  }

  private buildValueConfig(
    attribute: JoinedAttributeOperatorRow['attribute'],
    categoryOptions: ConditionOption[],
    tagOptions: ConditionOption[],
    statusOptions: ConditionOption[],
    typeOptions: ConditionOption[],
  ): ConditionAttributeValueConfig {
    const normalizedLabel = attribute.label.trim().toUpperCase();

    if (normalizedLabel === 'CATEGORY') {
      return { type: 'SELECT', inputType: 'SELECT', options: categoryOptions };
    }

    if (normalizedLabel === 'TAG' || normalizedLabel === 'TAGS') {
      return { type: 'SELECT', inputType: 'SELECT', options: tagOptions };
    }

    if (normalizedLabel === 'STATUS') {
      return { type: 'SELECT', inputType: 'SELECT', options: statusOptions };
    }

    if (normalizedLabel === 'TYPE' || normalizedLabel === 'PRODUCT_TYPE') {
      return { type: 'SELECT', inputType: 'SELECT', options: typeOptions };
    }

    switch (attribute.dataType as string | null) {
      case 'NUM':
        return {
          type: 'INPUT',
          inputType: 'NUMBER',
        };
      case 'BOOL':
        return {
          type: 'SELECT',
          inputType: 'BOOLEAN',
        };
      case 'FK':
        return {
          type: 'SELECT',
          inputType: 'SELECT',
          options: [],
        };
      case 'VAR':
      default:
        return {
          type: 'INPUT',
          inputType: 'TEXT',
        };
    }
  }
}
