export interface CatalogItem {
  id: string;
  name: string;
  price: number;
}

export const CATALOG: Record<string, CatalogItem> = {
  item_1: { id: "item_1", name: "Coffee Beans 250g", price: 15 },
  item_2: { id: "item_2", name: "Ceramic Mug", price: 22 },
  item_3: { id: "item_3", name: "Espresso Machine", price: 450 },
  item_4: { id: "item_4", name: "Milk Frother", price: 80 },
};

export function getCatalogItem(id: string): CatalogItem | undefined {
  return CATALOG[id];
}
