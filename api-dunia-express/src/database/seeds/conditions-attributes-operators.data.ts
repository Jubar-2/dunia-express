export interface ConditionAttributeSeedData {
  attributeName: string;
  label: string;
  dataType?: 'STRING' | 'NUMBER';
}

export interface ConditionOperatorSeedData {
  title: string;
  operator: string;
  value: string;
}

/**
 * 11 default condition attributes according to ecommerce collection specification:
 * - Category (category - STRING)
 * - Compare at price (compareAtPrice - NUMBER)
 * - Inventory stock (inventoryStock - NUMBER)
 * - Price (price - NUMBER)
 * - Status (status - STRING)
 * - Tag (tag - STRING)
 * - Title (title - STRING)
 * - Type (type - STRING)
 * - Variant title (variantTitle - STRING)
 * - Vendor (vendor - STRING)
 * - Weight (weight - NUMBER)
 */
export const DEFAULT_CONDITIONS_ATTRIBUTES: ConditionAttributeSeedData[] = [
  { attributeName: 'category', label: 'CATEGORY', dataType: 'STRING' },
  {
    attributeName: 'compareAtPrice',
    label: 'COMPARE_AT_PRICE',
    dataType: 'NUMBER',
  },
  {
    attributeName: 'inventoryStock',
    label: 'INVENTORY_STOCK',
    dataType: 'NUMBER',
  },
  { attributeName: 'price', label: 'PRICE', dataType: 'NUMBER' },
  { attributeName: 'status', label: 'STATUS', dataType: 'STRING' },
  { attributeName: 'tag', label: 'TAG', dataType: 'STRING' },
  { attributeName: 'title', label: 'TITLE', dataType: 'STRING' },
  { attributeName: 'type', label: 'TYPE', dataType: 'STRING' },
  {
    attributeName: 'variantTitle',
    label: 'VARIANT_TITLE',
    dataType: 'STRING',
  },
  { attributeName: 'vendor', label: 'VENDOR', dataType: 'STRING' },
  { attributeName: 'weight', label: 'WEIGHT', dataType: 'NUMBER' },
];

/**
 * 4 default condition operators according to ecommerce collection specification:
 * - is (EQUALS: =)
 * - is not (NOT_EQUALS: !=)
 * - is greater than (GREATER_THAN: >)
 * - is less than (LESS_THAN: <)
 */
export const DEFAULT_CONDITIONS_OPERATORS: ConditionOperatorSeedData[] = [
  { title: 'is', operator: 'EQUALS', value: '=' },
  { title: 'is not', operator: 'NOT_EQUALS', value: '!=' },
  { title: 'is greater than', operator: 'GREATER_THAN', value: '>' },
  { title: 'is less than', operator: 'LESS_THAN', value: '<' },
];

