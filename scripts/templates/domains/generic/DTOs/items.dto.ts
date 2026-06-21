export const ItemDTOs = (items: Record<string, unknown>[]): Record<string, unknown>[] =>
  items.map((item) => ({ ...item }));
