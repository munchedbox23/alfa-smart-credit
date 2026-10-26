import type { IQueueParams, QueueGroup } from "@entities/staff-application";

import { DEFAULT_GROUP, PAGE_SIZES, SORT_OPTIONS } from "./constants";

const GROUPS: readonly QueueGroup[] = ["review", "client", "system", "done"];

export function parseQueueParams(search: URLSearchParams): IQueueParams {
  const group = search.get("group") as QueueGroup | null;
  const size = Number(search.get("size"));
  const page = Number(search.get("page"));
  const sort = search.get("sort") ?? "default";

  return {
    group: group && GROUPS.includes(group) ? group : DEFAULT_GROUP,
    q: (search.get("q") ?? "").slice(0, 100),
    sort: SORT_OPTIONS.some((option) => option.value === sort) ? sort : "default",
    page: Number.isInteger(page) && page > 0 ? page : 0,
    size: (PAGE_SIZES as readonly number[]).includes(size) ? size : PAGE_SIZES[0],
    assignee: search.get("assignee") === "mine" ? "mine" : "",
  };
}

export function patchSearch(current: URLSearchParams, patch: Partial<Record<string, string>>) {
  const next = new URLSearchParams(current);

  for (const [key, value] of Object.entries(patch)) {
    if (
      value === undefined ||
      value === "" ||
      value === "default" ||
      (key === "page" && value === "0")
    ) {
      next.delete(key);
    } else {
      next.set(key, value);
    }
  }

  return next;
}
