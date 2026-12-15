

import mongoose from 'mongoose';


export function encodeCursor(id: string): string {
  return Buffer.from(id, 'utf-8').toString('base64url');
}


export function decodeCursor(cursor: string): string {
  return Buffer.from(cursor, 'base64url').toString('utf-8');
}


export function buildCursorFilter(
  cursor?: string,
  baseFilter: Record<string, unknown> = {},
): Record<string, unknown> {
  if (!cursor) return baseFilter;

  const decodedId = decodeCursor(cursor);
  if (!mongoose.Types.ObjectId.isValid(decodedId)) {
    return baseFilter; 
  }

  return {
    ...baseFilter,
    _id: { $lt: new mongoose.Types.ObjectId(decodedId) },
  };
}


export function paginateResults<T extends { _id: unknown }>(
  docs: T[],
  limit: number,
): { data: T[]; nextCursor: string | null; hasMore: boolean } {
  const hasMore = docs.length > limit;
  const data = hasMore ? docs.slice(0, limit) : docs;
  const nextCursor =
    hasMore && data.length > 0
      ? encodeCursor(String(data[data.length - 1]._id))
      : null;

  return { data, nextCursor, hasMore };
}
