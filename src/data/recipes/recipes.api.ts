import {
  openBrowserWASQLiteOPFSDatabase,
  BrowserCollectionCoordinator,
  createBrowserWASQLitePersistence,
} from "@tanstack/browser-db-sqlite-persistence";

import type { GenerateUrlFn } from "./recipes.types";

const database = await openBrowserWASQLiteOPFSDatabase({
  databaseName: "app.sqlite",
});

const coordinator = new BrowserCollectionCoordinator({
  dbName: "app.coordinator",
});

export const persistence = createBrowserWASQLitePersistence({
  database,
  coordinator,
});

export const generateUrl: GenerateUrlFn = (url, params) => {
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
