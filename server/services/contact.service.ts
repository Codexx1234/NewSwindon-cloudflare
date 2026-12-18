import type { Contact } from "../../drizzle/schema";
import type { ContactListQuery, PaginatedResult } from "../../shared/types";
import { findContactsPage } from "../repositories/contact.repository";

export type AdminContactDto = Omit<Contact, "encryptedData">;

type NormalizedContactQuery = Required<
  Pick<ContactListQuery, "page" | "pageSize" | "sortBy" | "sortDirection">
> &
  Omit<ContactListQuery, "page" | "pageSize" | "sortBy" | "sortDirection">;

function normalizeContactQuery(
  query: ContactListQuery = {}
): NormalizedContactQuery {
  return {
    status: query.status,
    contactType: query.contactType,
    search: query.search?.trim() || undefined,
    page: Math.max(1, Math.trunc(query.page ?? 1)),
    pageSize: Math.min(100, Math.max(1, Math.trunc(query.pageSize ?? 25))),
    sortBy: query.sortBy ?? "createdAt",
    sortDirection: query.sortDirection ?? "desc",
  };
}

function toAdminContactDto(contact: Contact): AdminContactDto {
  const { encryptedData: _encryptedData, ...safeContact } = contact;
  return safeContact;
}

export async function listContactsPage(
  query: ContactListQuery = {}
): Promise<PaginatedResult<AdminContactDto>> {
  const normalized = normalizeContactQuery(query);
  const { items, totalItems } = await findContactsPage(normalized);
  const pageCount = Math.ceil(totalItems / normalized.pageSize);

  return {
    items: items.map(toAdminContactDto),
    page: normalized.page,
    pageSize: normalized.pageSize,
    totalItems,
    totalPages: pageCount,
  };
}
