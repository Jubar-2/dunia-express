import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { SQL } from 'drizzle-orm';
import {
  CollectionDetail,
  CollectionRepository,
  type PreviewItem,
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

    const maps = dto.collectionRules?.length
      ? await this.validateRules(dto.collectionRules)
      : { attributeMap: new Map<string, ConditionsAttribute>(), operatorMap: new Map<string, ConditionsOperator>() };

    const { productIncludeClauses, productExcludeClauses, variantIncludeClauses } =
      await this.buildMembershipClauses(dto.collectionRules);

    const collectionData = {
      title: trimmedTitle,
      description: dto.description?.trim() ?? null,
      thumbnail: dto.thumbnail?.trim() ?? null,
      status: dto.status ?? 'DRAFT',
    };

    return this.collectionRepository.createCollection(collectionData, dto.collectionRules, {
      manualProductIds: dto.productIds ?? [],
      manualVariantIds: dto.variantIds ?? [],
      collectionIds: dto.collectionIds ?? [],
      excludedCollectionIds: dto.excludedCollectionIds ?? [],
      productIncludeClauses,
      productExcludeClauses,
      variantIncludeClauses,
    });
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

  async getConditionMetadata() {
    const attributes = await this.collectionRepository.findConditionMetadata();
    const operatorMap = new Map<string, ConditionsOperator>();
    for (const attribute of attributes) {
      for (const operator of attribute.operators) {
        operatorMap.set(operator.id, operator);
      }
    }
    return {
      attributes,
      operators: [...operatorMap.values()],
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
   * Update collection details using a full replace strategy for all related records.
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

    const { productIncludeClauses, productExcludeClauses, variantIncludeClauses } =
      await this.buildMembershipClauses(dto.collectionRules);

    const updated = await this.collectionRepository.updateCollection(
      id,
      {
        title: dto.title?.trim(),
        description: dto.description?.trim(),
        thumbnail: dto.thumbnail?.trim(),
        status: dto.status,
        metaTitle: dto.metaTitle?.trim(),
        metaDescription: dto.metaDescription?.trim(),
        metaKeywords: dto.metaKeywords?.trim(),
      },
      dto.collectionRules,
      {
        manualProductIds: dto.productIds ?? [],
        manualVariantIds: dto.variantIds ?? [],
        collectionIds: dto.collectionIds ?? [],
        excludedCollectionIds: dto.excludedCollectionIds ?? [],
        productIncludeClauses,
        productExcludeClauses,
        variantIncludeClauses,
      },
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
   * Evaluates preview collection rules and returns matching products and/or variants.
   * Business evaluation logic:
   * - PRODUCT INCLUDE rules return matching product items.
   * - VARIANT INCLUDE rules return matching variant items (never their parent products).
   * - EXCLUDE rules filter out matching products and variants of matching products.
   */
  async preview(dto: PreviewCollectionDto): Promise<PreviewItem[]> {
    if (!dto.collectionRules || dto.collectionRules.length === 0) {
      return [];
    }

    const { attributeMap, operatorMap } = await this.validateRules(
      dto.collectionRules,
    );

    const sortedRules = [...dto.collectionRules].sort(
      (a, b) => a.priority - b.priority,
    );

    const productIncludeClauses: SQL[] = [];
    const variantIncludeClauses: SQL[] = [];
    const excludeClauses: SQL[] = [];

    for (const rule of sortedRules) {
      const ruleSql = this.compileRule(rule, attributeMap, operatorMap);
      if (!ruleSql) continue;

      if (rule.actionType === CollectionActionType.INCLUDE) {
        if (rule.targetType === CollectionTargetType.VARIANT) {
          variantIncludeClauses.push(ruleSql);
        } else {
          productIncludeClauses.push(ruleSql);
        }
      } else if (rule.actionType === CollectionActionType.EXCLUDE) {
        excludeClauses.push(ruleSql);
      }
    }

    if (
      productIncludeClauses.length === 0 &&
      variantIncludeClauses.length === 0
    ) {
      return [];
    }

    return this.collectionRepository.executePreview(
      productIncludeClauses,
      excludeClauses,
      500,
      variantIncludeClauses,
    );
  }

  async getPreviewCollection(dto: PreviewCollectionDto): Promise<PreviewItem[]> {
    return this.preview(dto);
  }

  // -------------------------------------------------------------
  // Private Validation & Compilation Helpers
  // -------------------------------------------------------------

  /**
   * Validates and compiles rules into membership SQL clauses.
   */
  private async buildMembershipClauses(
    rules?: CreateCollectionRuleDto[],
  ): Promise<{
    productIncludeClauses: SQL[];
    productExcludeClauses: SQL[];
    variantIncludeClauses: SQL[];
  }> {
    const maps = rules?.length
      ? await this.validateRules(rules)
      : {
          attributeMap: new Map<string, ConditionsAttribute>(),
          operatorMap: new Map<string, ConditionsOperator>(),
        };

    const productIncludeClauses: SQL[] = [];
    const productExcludeClauses: SQL[] = [];
    const variantIncludeClauses: SQL[] = [];
    for (const rule of rules ?? []) {
      if (
        rule.actionType === CollectionActionType.EXCLUDE &&
        rule.targetType === CollectionTargetType.VARIANT
      ) {
        throw new BadRequestException(
          'Variant Exclude conditions are not supported',
        );
      }
      const compiled = this.compileRule(
        rule,
        maps.attributeMap,
        maps.operatorMap,
      );
      if (!compiled) continue;
      if (rule.targetType === CollectionTargetType.VARIANT) {
        if (rule.actionType === CollectionActionType.INCLUDE) {
          variantIncludeClauses.push(compiled);
        }
      } else if (rule.targetType === CollectionTargetType.PRODUCT) {
        (rule.actionType === CollectionActionType.EXCLUDE
          ? productExcludeClauses
          : productIncludeClauses
        ).push(compiled);
      } else if (
        rule.targetType === CollectionTargetType.COLLECTION &&
        rule.actionType === CollectionActionType.EXCLUDE
      ) {
        productExcludeClauses.push(compiled);
      }
    }

    return {
      productIncludeClauses,
      productExcludeClauses,
      variantIncludeClauses,
    };
  }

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
      const conditions = rule.conditions ?? [];
      if (conditions.length === 0) {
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

      if (
        rule.actionType === CollectionActionType.EXCLUDE &&
        rule.targetType === CollectionTargetType.VARIANT
      ) {
        throw new BadRequestException(
          'Variant Exclude conditions are not supported',
        );
      }

      if (!Object.values(CollectionMatchType).includes(rule.matchType)) {
        throw new BadRequestException(
          `Unsupported match type: ${rule.matchType}`,
        );
      }
    }

    const attributesList = await this.collectionRepository.findConditionMetadata();
    const attributeMap = new Map(attributesList.map((attr) => [attr.id, attr]));
    const operatorMap = new Map<string, ConditionsOperator>();
    for (const attribute of attributesList) {
      for (const operator of attribute.operators) operatorMap.set(operator.id, operator);
    }

    for (const rule of rules) {
      for (const condition of rule.conditions ?? []) {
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
        if (
          !attributeMap
            .get(condition.attributeId)!
            .operators.some((operator) => operator.id === condition.operatorId)
        ) {
          throw new BadRequestException(
            `Operator ${condition.operatorId} is not available for attribute ${condition.attributeId}`,
          );
        }
        const selectedOperator = operatorMap.get(condition.operatorId)!;
        const operatorCode = this.collectionRepository.normalizeOperator(
          selectedOperator.operator,
        );
        if (
          !['IS_SET', 'IS_NOT_SET'].includes(operatorCode) &&
          !condition.value.trim()
        ) {
          throw new BadRequestException(
            `A value is required for operator ${selectedOperator.title}`,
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

    for (const condition of rule.conditions ?? []) {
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

    if (targetType === CollectionTargetType.VARIANT) {
      return this.collectionRepository.compileVariantRowCondition(
        attributeName,
        operatorCode,
        parsedValue,
      );
    }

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
    const resolvedDataType = dataType ?? (
      ['price', 'compareatprice', 'inventorystock'].includes(
        attributeName.toLowerCase().replace(/[\s_]/g, ''),
      )
        ? 'NUMBER'
        : undefined
    );
    const normOp = operatorCode
      ? this.collectionRepository.normalizeOperator(operatorCode)
      : '';

    if (normOp === 'IS_SET' || normOp === 'IS_NOT_SET') return null;

    if (normOp === 'IN') {
      try {
        const parsed = JSON.parse(rawValue);
        if (Array.isArray(parsed)) return parsed;
      } catch {
        return rawValue.split(',').map((v) => v.trim());
      }
    }

    if (resolvedDataType) {
      switch (resolvedDataType.toUpperCase()) {
        case 'NUMBER':
        case 'NUM':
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
