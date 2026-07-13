import { useLiveQuery, ilike, eq } from "@tanstack/react-db";
import type { UseRecipesFn } from "./recipes.types";

export const useRecipes: UseRecipesFn = (controls) => {
  const { limit, offset, sort, search, tags, time } = controls ?? {};

  const { data } = useLiveQuery((q) => {
    const query = q.from({ x: collection });

    if (sort === "quickest" || sort === "slowest") {
      query.orderBy(
        ({ x }) => {
          if (time) {
            return eq(x.measurements.total, time);
          }
        },
        sort === "quickest" ? "asc" : "desc",
      );
    }

    if (sort === "a-z" || sort === "z-a") {
      query.orderBy(
        ({ x }) => {
          if (time) {
            return eq(x.measurements.total, time);
          }
        },
        sort === "a-z" ? "asc" : "desc",
      );
    }

    if (search) {
      query.where(({ x }) => ilike(x.label, `%${search}%`));
    }

    return query.limit(limit ?? 10).offset(offset ?? 0);
  });

  return data;
};
