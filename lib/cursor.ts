// Opaque cursor for keyset pagination: "<createdAt ISO>|<id>". Base64'd so
// it's a single URL-safe token and not obviously guessable/tamperable.
export function encodeCursor(createdAt: Date, id: string) {
  return Buffer.from(`${createdAt.toISOString()}|${id}`, "utf8").toString("base64url");
}

export function decodeCursor(cursor: string): { createdAt: Date; id: string } | null {
  try {
    const raw = Buffer.from(cursor, "base64url").toString("utf8");
    const [iso, id] = raw.split("|");
    const createdAt = new Date(iso);
    if (!id || Number.isNaN(createdAt.getTime())) return null;
    return { createdAt, id };
  } catch {
    return null;
  }
}

// Cursor for keyset pagination under a chosen sort order (used by /browse):
// the sort it was made for, the last row's sort-key value and its id.
// A cursor from a different sort is rejected, so a stale "Load more" can't
// mix two orderings.
export interface SortCursor {
  sort: string;
  value: string;
  id: string;
}

export function encodeSortCursor(cursor: SortCursor) {
  return Buffer.from(JSON.stringify([cursor.sort, cursor.value, cursor.id]), "utf8").toString("base64url");
}

export function decodeSortCursor(token: string, expectedSort: string): SortCursor | null {
  try {
    const parsed: unknown = JSON.parse(Buffer.from(token, "base64url").toString("utf8"));
    if (!Array.isArray(parsed) || parsed.length !== 3 || !parsed.every((v) => typeof v === "string")) return null;
    const [sort, value, id] = parsed as [string, string, string];
    if (sort !== expectedSort || !id) return null;
    return { sort, value, id };
  } catch {
    return null;
  }
}
