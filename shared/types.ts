/**
 * Unified type exports
 * Import shared types from this single entry point.
 */

import type { Contact } from "../drizzle/schema";

export type * from "../drizzle/schema";
export * from "./_core/errors";

export type ContactListSortBy = "createdAt" | "fullName" | "status";
export type ContactListSortDirection = "asc" | "desc";

export type ContactListQuery = {
  status?: Contact["status"];
  contactType?: Contact["contactType"];
  search?: string;
  page?: number;
  pageSize?: number;
  sortBy?: ContactListSortBy;
  sortDirection?: ContactListSortDirection;
};

export type PaginatedResult<T> = {
  items: T[];
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
};
