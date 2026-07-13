import { z } from "zod";
import type { QueryFunctionContext } from "@tanstack/query-core";

export const schemas = {
  params: z.object({
    q: z.string().optional(),
    offset: z.number().optional(),
    mode: z.enum(["keyword", "semantic", "hybrid"]).optional(),
    limit: z.number().optional(),
    max_time: z.number().optional(),
    tags: z.string().optional(),

    sort: z
      .enum(["newest", "hot", "top", "quickest", "slowest", "a-z", "z-a"])
      .optional(),
  }),

  response: z.object({
    has_more: z.boolean(),
    search_mode: z.enum(["keyword", "semantic", "hybrid"]),

    items: z.array(
      z.object({
        id: z.string().brand("RECIPE_ID"),
        category: z.string().nullable(),
        cook_time: z.number().nullable(),
        cuisine: z.string().nullable(),
        domain: z.string(),
        image_url: z.string(),
        tags: z.array(z.string()),
        title: z.string(),
        total_time: z.number().nullable(),
        yields: z.string(),
      }),
    ),
  }),

  controls: z.object({
    search: z.string().optional(),
    offset: z.number().optional(),
    limit: z.number().optional(),
    sort: z.enum(["a-z", "z-a", "quickest", "slowest"]).optional(),
    time: z.number().optional(),
    tags: z.string().optional(),
  }),

  recipe: z.object({
    id: z.string().brand("RECIPE_ID"),
    label: z.string(),
    image: z.string().nullable(),

    info: z.object({
      tags: z.array(z.string()),
      cuisine: z.string().nullable(),
      domain: z.string().nullable(),
    }),

    measurements: z.object({
      yields: z.string().nullable(),
      total: z.number().nullable(),
      cook: z.number().nullable(),
    }),
  }),
};

declare module "@tanstack/query-db-collection" {
  interface QueryCollectionMeta {
    recipes?: z.infer<typeof schemas.controls>;
  }
}

export type Recipe = z.infer<typeof schemas.recipe>;

export type GenerateUrlFn = (
  url: string,
  params: z.infer<typeof schemas.params>,
) => URL;

export type UseRecipesFn = (
  controls?: z.infer<typeof schemas.controls>,
) => z.infer<typeof schemas.recipe>[] | null;

type RecipeQueryKey = readonly ["recipes"];

export type RecipeQueryFn = (
  context: QueryFunctionContext<RecipeQueryKey>,
) => Promise<z.infer<typeof schemas.response>>;

export type RecipeSelect = (
  response: Awaited<ReturnType<RecipeQueryFn>>,
) => z.infer<typeof schemas.recipe>[];
