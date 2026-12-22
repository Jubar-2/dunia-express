export interface Category {
  id: string;
  title: string;
  label: string;
  color: string | null;
  image: string | null;
  parentId: string | null;
  parentLabel?: string | null;
  layer: number;
  metaTitle?: string | null;
  metaDescription?: string | null;
  metaKeywords?: string | null;
  productsCount: number;
  childrenCount: number;
}

export interface CategoryFormData {
  title: string;
  color: string;
  image: string;
  parentId: string;
  metaTitle: string;
  metaDescription: string;
  metaKeywords: string;
}

export interface CategoryTableRowProps {
  category: Category;
  index: number;
  isChecked: boolean;
  onToggle: (index: number) => void;
  showColumn?: (key: string) => boolean;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
}

export interface CategoryTableProps {
  categories: Category[];
  checked: boolean[];
  allChecked: boolean;
  someChecked: boolean;
  onToggleAll: () => void;
  onToggleOne: (index: number) => void;
  showColumn?: (key: string) => boolean;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
}
