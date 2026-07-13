import { QueryClient } from "@tanstack/query-core";
import { createCollection } from "@tanstack/db";
import { generateUrl } from "./recipes.api";
import {
  type RecipeQueryFn,
  type RecipeSelect,
  type Recipe,
  schemas,
} from "./recipes.types";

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

const queryFn: RecipeQueryFn = async ({ meta }) => {
  const { filters, sorts, limit } = parseLoadSubsetOptions(
    meta?.loadSubsetOptions,
  );

  if (sorts?.length > 1) {
    throw new Error("Only one sort is supported");
  }

  if (!meta?.offset) {
    throw new Error("Offset is required for this query");
  }

  let tags: string[] = [];

  if (filters.find((filter) => filter.field === "tags")) {

  const url = generateUrl("https://reducedrecipes.com/api/v1/recipes", {
    limit: limit ?? 20,
    // sort: sorts?.[0] ? schemas.params.shape.sort.parse(sorts?.[0]) : "a-z",
    // tags: filters?.tags ?? "",
    // max_time: filters?.max_time,
    mode: "keyword",
    offset: meta.offset,
    q: meta.search,
  });

  const response = await fetch(url.toString()).then((res) => res.json());
  return schemas.response.parse(response);
};

const select: RecipeSelect = (response) => {
  return response.items.map((item) => ({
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
  }));
};

const options = queryCollectionOptions({
  id: "recipes",
  queryClient,
  queryKey: ["recipes"],
  syncMode: "on-demand",
  queryFn,
  select,
  getKey: (recipe) => recipe.id,
  onDelete: async (_) => {},
  onInsert: async (_) => {},
  onUpdate: async (_) => {},
});

export const collection = createCollection(
  persistedCollectionOptions<Recipe, Recipe["id"]>({
    ...options,
    persistence,
  }),
);
