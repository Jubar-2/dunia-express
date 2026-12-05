import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { SQL } from 'drizzle-orm';
import {
  CollectionDetail,
  CollectionRepository,
  UUID_REGEX,
} from './collection.repository.js';
import {
  CollectionActionType,
  CollectionMatchType,
  CreateCollectionRuleDto,
  PreviewCollectionRuleDto,
} from './dto/collectionRule.dto.js';
import { CollectionTargetType, ConditionDto } from './dto/condition.dto.js';
import { PreviewCollectionDto } from './dto/preview-collection.dto.js';
import { CreateCollectionDto } from './dto/create-collection.dto.js';
import { UpdateCollectionDto } from './dto/update-collection.dto.js';
import { CollectionQueryDto } from './dto/collection-query.dto.js';
import type { ConditionsAttribute } from '../database/schema/conditions-attributes.schema.js';
import type { ConditionsOperator } from '../database/schema/conditions-operator.schema.js';
import type { Product } from '../database/schema/products.schema.js';

@Injectable()
export class CollectionService {
  constructor(private readonly collectionRepository: CollectionRepository) {}

  // -------------------------------------------------------------
  // CRUD APIs
  // -------------------------------------------------------------

  /**
   * Create a collection with basic details and dynamic rules in a transaction.
   */
  async create(dto: CreateCollectionDto): Promise<CollectionDetail> {
    const trimmedTitle = dto.title.trim();
    if (!trimmedTitle) {
      throw new BadRequestException('Collection title cannot be empty');
    }

    if (dto.collectionRules && dto.collectionRules.length > 0) {
      await this.validateRules(dto.collectionRules);
    }

    return this.collectionRepository.createCollection(
      {
        title: trimmedTitle,
        description: dto.description?.trim() ?? null,
        thumbnail: dto.thumbnail?.trim() ?? null,
        status: dto.status ?? 'DRAFT',
      },
      dto.collectionRules,
    );
  }

  /**
   * List collections with pagination, title/description search, and status filtering.
   */
  async findAll(query?: CollectionQueryDto) {
    const result = await this.collectionRepository.findAllCollections(query);

    return {
      success: true,
      data: result.items,
      meta: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
    };
  }

  /**
   * Find single collection by ID including ordered rules, conditions, and references.
   */
  async findById(id: string): Promise<CollectionDetail> {
    if (!UUID_REGEX.test(id)) {
      throw new BadRequestException(`Invalid collection ID format: '${id}'`);
    }

    const collection = await this.collectionRepository.findCollectionById(id);
    if (!collection) {
      throw new NotFoundException(`Collection with ID '${id}' not found`);
    }

    return collection;
  }

  /**
   * Update collection details. If collectionRules is provided, existing rules are replaced.
   */
  async update(
    id: string,
    dto: UpdateCollectionDto,
  ): Promise<CollectionDetail> {
    if (!UUID_REGEX.test(id)) {
      throw new BadRequestException(`Invalid collection ID format: '${id}'`);
    }

    // Verify collection exists
    const existing = await this.collectionRepository.findCollectionById(id);
    if (!existing) {
      throw new NotFoundException(`Collection with ID '${id}' not found`);
    }

    if (dto.collectionRules !== undefined && dto.collectionRules.length > 0) {
      await this.validateRules(dto.collectionRules);
    }

    const updated = await this.collectionRepository.updateCollection(
      id,
      {
        title: dto.title?.trim(),
        description: dto.description?.trim(),
        thumbnail: dto.thumbnail?.trim(),
        status: dto.status,
      },
      dto.collectionRules,
    );

    if (!updated) {
      throw new NotFoundException(`Collection with ID '${id}' not found`);
    }

    return updated;
  }

  /**
   * Delete a collection by ID with safe cascade deletion of dependent records.
   */
  async delete(id: string): Promise<{ success: boolean; message: string }> {
    if (!UUID_REGEX.test(id)) {
      throw new BadRequestException(`Invalid collection ID format: '${id}'`);
    }

    const deleted = await this.collectionRepository.deleteCollection(id);
    if (!deleted) {
      throw new NotFoundException(`Collection with ID '${id}' not found`);
    }

    return {
      success: true,
      message: 'Collection deleted successfully',
    };
  }

  // -------------------------------------------------------------
  // Preview API
  // -------------------------------------------------------------

  /**
   * Evaluates preview collection rules and returns matching products.
   * Business evaluation logic:
   * (Any matching INCLUDE Rule) AND (NOT Any matching EXCLUDE Rule)
   */
  async preview(dto: PreviewCollectionDto): Promise<Product[]> {
    if (!dto.collectionRules || dto.collectionRules.length === 0) {
      return [];
    }

    const { attributeMap, operatorMap } = await this.validateRules(
      dto.collectionRules,
    );

    const sortedRules = [...dto.collectionRules].sort(
      (a, b) => a.priority - b.priority,
    );

    const includeClauses: SQL[] = [];
    const excludeClauses: SQL[] = [];

    for (const rule of sortedRules) {
      const ruleSql = this.compileRule(rule, attributeMap, operatorMap);
      if (!ruleSql) continue;

      if (rule.actionType === CollectionActionType.INCLUDE) {
        includeClauses.push(ruleSql);
      } else if (rule.actionType === CollectionActionType.EXCLUDE) {
        excludeClauses.push(ruleSql);
      }
    }

    if (includeClauses.length === 0) {
      return [];
    }

    return this.collectionRepository.executePreview(
      includeClauses,
      excludeClauses,
      50,
    );
  }

  async getPreviewCollection(dto: PreviewCollectionDto): Promise<Product[]> {
    return this.preview(dto);
  }

  // -------------------------------------------------------------
  // Private Validation & Compilation Helpers
  // -------------------------------------------------------------

  /**
   * Validates rules and conditions, ensuring non-empty conditions and valid attribute/operator IDs.
   */
  private async validateRules(
    rules: (CreateCollectionRuleDto | PreviewCollectionRuleDto)[],
  ): Promise<{
    attributeMap: Map<string, ConditionsAttribute>;
    operatorMap: Map<string, ConditionsOperator>;
  }> {
    for (const rule of rules) {
      if (!rule.conditions || rule.conditions.length === 0) {
        throw new BadRequestException(
          'Each collection rule must contain at least one condition',
        );
      }

      if (!Object.values(CollectionTargetType).includes(rule.targetType)) {
        throw new BadRequestException(
          `Unsupported target type: ${rule.targetType}`,
        );
      }

      if (!Object.values(CollectionActionType).includes(rule.actionType)) {
        throw new BadRequestException(
          `Unsupported action type: ${rule.actionType}`,
        );
      }

      if (!Object.values(CollectionMatchType).includes(rule.matchType)) {
        throw new BadRequestException(
          `Unsupported match type: ${rule.matchType}`,
        );
      }
    }

    const [attributesList, operatorsList] = await Promise.all([
      this.collectionRepository.findAllAttributes(),
      this.collectionRepository.findAllOperators(),
    ]);

    const attributeMap = new Map(attributesList.map((attr) => [attr.id, attr]));
    const operatorMap = new Map(operatorsList.map((op) => [op.id, op]));

    for (const rule of rules) {
      for (const condition of rule.conditions) {
        if (!attributeMap.has(condition.attributeId)) {
          throw new BadRequestException(
            `Invalid or unknown attributeId: ${condition.attributeId}`,
          );
        }

        if (!operatorMap.has(condition.operatorId)) {
          throw new BadRequestException(
            `Invalid or unknown operatorId: ${condition.operatorId}`,
          );
        }
      }
    }

    return { attributeMap, operatorMap };
  }

  private compileRule(
    rule: PreviewCollectionRuleDto | CreateCollectionRuleDto,
    attributeMap: Map<string, ConditionsAttribute>,
    operatorMap: Map<string, ConditionsOperator>,
  ): SQL | undefined {
    const conditionSqls: SQL[] = [];

    for (const condition of rule.conditions) {
      const sqlExpr = this.compileCondition(
        rule.targetType,
        condition,
        attributeMap,
        operatorMap,
      );
      if (sqlExpr) {
        conditionSqls.push(sqlExpr);
      }
    }

    return this.collectionRepository.combineConditions(
      rule.matchType,
      conditionSqls,
    );
  }

  private compileCondition(
    targetType: CollectionTargetType,
    condition: ConditionDto,
    attributeMap: Map<string, ConditionsAttribute>,
    operatorMap: Map<string, ConditionsOperator>,
  ): SQL {
    const attr = attributeMap.get(condition.attributeId)!;
    const op = operatorMap.get(condition.operatorId)!;

    const attributeName = attr.attributeName || attr.label;
    const operatorCode = op.operator || op.value || (op as any).code;

    const parsedValue = this.parseConditionValue(
      condition.value,
      attributeName,
      (attr as any).dataType,
      operatorCode,
    );

    return this.collectionRepository.compileCondition(
      targetType,
      attributeName,
      operatorCode,
      parsedValue,
    );
  }

  private parseConditionValue(
    rawValue: string,
    attributeName: string,
    dataType?: string,
    operatorCode?: string,
  ): any {
    const normOp = operatorCode
      ? this.collectionRepository.normalizeOperator(operatorCode)
      : '';

    if (normOp === 'IN') {
      try {
        const parsed = JSON.parse(rawValue);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        return rawValue.split(',').map((v) => v.trim());
      }
    }

    if (dataType) {
      switch (dataType.toUpperCase()) {
        case 'NUMBER':
        case 'NUMERIC':
        case 'DECIMAL':
        case 'INTEGER': {
          const num = Number(rawValue);
          if (isNaN(num)) {
            throw new BadRequestException(
              `Expected numeric value, got: ${rawValue}`,
            );
          }
          return num;
        }
        case 'BOOLEAN':
          return rawValue.toLowerCase() === 'true';
        case 'DATE': {
          const date = new Date(rawValue);
          if (isNaN(date.getTime())) {
            throw new BadRequestException(
              `Expected valid date value, got: ${rawValue}`,
            );
          }
          return date;
        }
        default:
          return rawValue;
      }
    }

    const normalizedAttr = attributeName.toLowerCase().replace(/[\s_]/g, '');
    const numericFields = [
      'regularprice',
      'offerprice',
      'price',
      'compareatprice',
      'quantity',
      'inventorystock',
      'weight',
    ];

    if (numericFields.includes(normalizedAttr)) {
      const num = Number(rawValue);
      if (isNaN(num)) {
        throw new BadRequestException(
          `Expected numeric value for ${attributeName}, got: ${rawValue}`,
        );
      }
      return num;
    }

    return rawValue;
  }
}

export { CollectionService as CollectionPreviewService };
