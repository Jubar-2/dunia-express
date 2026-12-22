export interface ConditionAttributeSeedData {
  attributeName: string;
  label: string;
  dataType: 'NUM' | 'FK' | 'VAR';
}

export interface ConditionOperatorSeedData {
  title: string;
  operator: string;
  value: string;
}

/**
 * Supported collection conditions and their database value types.
 */
export const DEFAULT_CONDITIONS_ATTRIBUTES: ConditionAttributeSeedData[] = [
  { attributeName: 'category', label: 'CATEGORY', dataType: 'FK' },
  {
    attributeName: 'compareAtPrice',
    label: 'COMPARE_AT_PRICE',
    dataType: 'NUM',
  },
  {
    attributeName: 'inventoryStock',
    label: 'INVENTORY_STOCK',
    dataType: 'NUM',
  },
  { attributeName: 'price', label: 'PRICE', dataType: 'NUM' },
  { attributeName: 'status', label: 'STATUS', dataType: 'VAR' },
  { attributeName: 'tag', label: 'TAG', dataType: 'VAR' },
  { attributeName: 'title', label: 'TITLE', dataType: 'VAR' },
  { attributeName: 'type', label: 'TYPE', dataType: 'VAR' },
  {
    attributeName: 'variantTitle',
    label: 'VARIANT_TITLE',
    dataType: 'VAR',
  },
];

export const DEFAULT_CONDITIONS_OPERATORS: ConditionOperatorSeedData[] = [
  { title: 'is', operator: 'EQUALS', value: '=' },
  { title: 'is not', operator: 'NOT_EQUALS', value: '!=' },
  { title: 'starts with', operator: 'STARTS_WITH', value: 'starts with' },
  { title: 'ends with', operator: 'ENDS_WITH', value: 'ends with' },
  { title: 'contains', operator: 'CONTAINS', value: 'contains' },
  { title: "doesn't contain", operator: 'DOES_NOT_CONTAIN', value: "doesn't contain" },
  { title: 'is greater than', operator: 'GREATER_THAN', value: '>' },
  { title: 'is less than', operator: 'LESS_THAN', value: '<' },
  { title: 'is set', operator: 'IS_SET', value: 'is set' },
  { title: 'is not set', operator: 'IS_NOT_SET', value: 'is not set' },
];

export const CONDITION_OPERATORS_BY_ATTRIBUTE: Record<string, string[]> = {
  CATEGORY: ['EQUALS', 'NOT_EQUALS'],
  STATUS: ['EQUALS', 'NOT_EQUALS'],
  TAG: ['EQUALS', 'NOT_EQUALS'],
  TYPE: ['EQUALS', 'NOT_EQUALS'],
  TITLE: ['EQUALS', 'NOT_EQUALS', 'STARTS_WITH', 'ENDS_WITH', 'CONTAINS', 'DOES_NOT_CONTAIN'],
  VARIANT_TITLE: ['EQUALS', 'NOT_EQUALS', 'STARTS_WITH', 'ENDS_WITH', 'CONTAINS', 'DOES_NOT_CONTAIN'],
  COMPARE_AT_PRICE: ['EQUALS', 'NOT_EQUALS', 'GREATER_THAN', 'LESS_THAN', 'IS_SET', 'IS_NOT_SET'],
  INVENTORY_STOCK: ['EQUALS', 'GREATER_THAN', 'LESS_THAN'],
  PRICE: ['EQUALS', 'NOT_EQUALS', 'GREATER_THAN', 'LESS_THAN'],
};

