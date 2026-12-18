import * as db from "../db";
import type { ContactListQuery } from "../../shared/types";

export async function findContactsPage(
  query: Required<
    Pick<ContactListQuery, "page" | "pageSize" | "sortBy" | "sortDirection">
  > &
    Omit<ContactListQuery, "page" | "pageSize" | "sortBy" | "sortDirection">
) {
  const filters = {
    status: query.status,
    contactType: query.contactType,
    search: query.search,
  };

  const [items, totalItems] = await Promise.all([
    db.getAllContacts(filters, {
      page: query.page,
      limit: query.pageSize,
      sortBy: query.sortBy,
      sortDirection: query.sortDirection,
    }),
    db.getContactsCount(filters),
  ]);

  return { items, totalItems };
}
