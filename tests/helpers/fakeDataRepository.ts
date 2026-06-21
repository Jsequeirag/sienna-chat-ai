import type { DataRepository } from "../../src/types/index";

export const createFakeDataRepository = (data: unknown[] = []): DataRepository => {
  return {
    getAll: async () => data,
    invalidate: () => {},
  };
};
