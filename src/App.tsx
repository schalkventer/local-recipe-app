import { QueryClient } from "@tanstack/query-core";
import { createCollection } from "@tanstack/db";
import { useLiveQuery, ilike, eq } from "@tanstack/react-db";
import { z } from "zod";

import {
  queryCollectionOptions,
  parseLoadSubsetOptions,
} from "@tanstack/query-db-collection";

import {
  openBrowserWASQLiteOPFSDatabase,
  BrowserCollectionCoordinator,
  createBrowserWASQLitePersistence,
  persistedCollectionOptions,
} from "@tanstack/browser-db-sqlite-persistence";

const database = await openBrowserWASQLiteOPFSDatabase({
  databaseName: "my-app-database.sqlite",
});

const coordinator = new BrowserCollectionCoordinator({
  dbName: "my-app-coordinator",
});

const persistence = createBrowserWASQLitePersistence({
  database,
  coordinator,
});

const queryClient = new QueryClient();

const schemas = {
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

type Recipe = z.infer<typeof schemas.recipe>;

type RecipeResponse = {
  has_more: boolean;
  search_mode: "keyword" | "semantic" | "hybrid";

  items: {
    id: string;
    category: string | null;
    cook_time: number | null;
    cuisine: string | null;
    domain: string;
    image_url: string;
    tags: string[];
    title: string;
    total_time: number | null;
    yields: string;
  }[];
};

type Params = z.infer<typeof schemas.params>;

const generateUrl = (url: string, params: Params) => {
  const { q, offset, mode, limit, sort, max_time, tags } = params;

  const inner = new URL(url);

  if (limit) {
    inner.searchParams.set("limit", limit.toString());
  }

  if (sort) {
    inner.searchParams.set("sort", sort);
  }

  if (q) {
    inner.searchParams.set("q", q);
  }

  if (offset) {
    inner.searchParams.set("offset", offset.toString());
  }

  if (mode) {
    inner.searchParams.set("mode", mode);
  }

  if (max_time) {
    inner.searchParams.set("max_time", max_time.toString());
  }

  if (tags) {
    inner.searchParams.set("tags", tags);
  }

  return inner;
};

declare module "@tanstack/query-db-collection" {
  interface QueryCollectionMeta {
    search?: string;
    offset?: number;
  }
}

const options = queryCollectionOptions({
  id: "recipes",
  queryClient,
  queryKey: ["recipes"],
  syncMode: "on-demand",

  queryFn: async ({ meta }): Promise<RecipeResponse> => {
    const { filters, sorts, limit } = parseLoadSubsetOptions(
      meta?.loadSubsetOptions,
    );

    if (sorts?.length > 1) {
      throw new Error("Only one sort is supported");
    }

    if (!meta?.offset) {
      throw new Error("Offset is required for this query");
    }

    const url = generateUrl("https://reducedrecipes.com/api/v1/recipes", {
      limit: limit ?? 20,
      sort: sorts?.[0] ? schemas.params.shape.sort.parse(sorts?.[0]) : "a-z",
      tags: filters?.tags ?? "",
      max_time: filters?.max_time,
      mode: "keyword",
      offset: meta.offset,
      q: meta.search,
    });

    const response = await fetch(url.toString()).then((res) => res.json());
    return response;
  },

  select: (response): Recipe[] =>
    response.items.map((item) =>
      schemas.recipe.parse({
        id: item.id,
        label: item.title,
        image: item.image_url ?? null,

        info: {
          tags: item.tags,
          cuisine: item.cuisine ?? null,
          domain: item.domain ?? null,
        },

        measurements: {
          yields: item.yields ?? null,
          total: item.total_time ?? null,
          cook: item.cook_time ?? null,
        },
      }),
    ),

  getKey: (recipe) => recipe.id,
  onDelete: async (_) => {},
  onInsert: async (_) => {},
  onUpdate: async (_) => {},
});

const collection = createCollection(
  persistedCollectionOptions<Recipe, Recipe["id"]>({
    ...options,
    persistence,
  }),
);

type RecipeControls = {
  search?: string;
  offset?: number;
  limit?: number;
  sort?: "a-z" | "z-a" | "quickest" | "slowest";
  time?: number;
  tags?: string;
};

export const useRecipes = (controls?: RecipeControls) => {
  const { limit, offset, sort, search, tags, time } = controls ?? {};

  const direction: Record<
    NonNullable<RecipeControls["sort"]>,
    "asc" | "desc"
  > = {
    "a-z": "asc",
    "z-a": "desc",
    quickest: "asc",
    slowest: "desc",
  };

  const { data } = useLiveQuery((q) => {
    const query = q
      .from({ x: collection })
      .orderBy(
        ({ x }) => {
          if (sort === "quickest" || sort === "slowest") {
            return x.measurements.total;
          }

          return x.label;
        },
        direction[sort ?? "a-z"],
      )
      .limit(limit ?? 10)
      .offset(offset ?? 0);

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

    return query;
  });

  return data;
};

export const App = () => {
  console.log(data);

  return <div>123</div>;
};
