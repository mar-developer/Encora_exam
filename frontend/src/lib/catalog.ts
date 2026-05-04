export interface CatalogItem {
  id: string;
  name: string;
  price: number;
}

export const CATALOG: CatalogItem[] = [
  { id: "item_1", name: "Coffee Beans 250g", price: 15 },
  { id: "item_2", name: "Ceramic Mug", price: 22 },
  { id: "item_3", name: "Espresso Machine", price: 450 },
  { id: "item_4", name: "Milk Frother", price: 80 },
];

export function findCatalogItem(id: string): CatalogItem | undefined {
  return CATALOG.find((item) => item.id === id);
}
