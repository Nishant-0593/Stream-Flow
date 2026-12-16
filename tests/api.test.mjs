import test from 'node:test';
import assert from 'node:assert/strict';

import {
  registerSchema,
  loginSchema,
  updateProfileSchema,
  updateVideoSchema,
  cursorPaginationSchema,
} from '../packages/shared/dist/index.js';
import {
  encodeCursor,
  decodeCursor,
  paginateResults,
} from '../apps/backend/dist/utils/cursor.js';
import {
  AppError,
  NotFoundError,
  UnauthorizedError,
  ForbiddenError,
  ConflictError,
  ValidationError,
} from '../apps/backend/dist/utils/errors.js';

test('registerSchema validates valid registration input and rejects short password', () => {
  const valid = registerSchema.safeParse({
    username: 'nishant_0593',
    email: 'nishant@example.com',
    password: 'password123',
    displayName: 'Nishant Pathania',
  });
  assert.equal(valid.success, true);

  const invalid = registerSchema.safeParse({
    username: 'ab',
    email: 'not-an-email',
    password: '123',
    displayName: '',
  });
  assert.equal(invalid.success, false);
});

test('loginSchema requires non-empty identifier and password', () => {
  assert.equal(loginSchema.safeParse({ email: 'user@test.com', password: 'secret' }).success, true);
  assert.equal(loginSchema.safeParse({ email: '', password: '' }).success, false);
});

test('updateProfileSchema validates channel name, username, bio, and avatarUrl', () => {
  const valid = updateProfileSchema.safeParse({
    displayName: 'StreamFlow Creator',
    username: 'creator_01',
    channelDescription: 'Full stack developer tutorials',
    avatarUrl: '/api/uploads/files/avatar.jpg',
  });
  assert.equal(valid.success, true);

  const badHandle = updateProfileSchema.safeParse({
    username: 'bad handle!',
  });
  assert.equal(badHandle.success, false);
});

test('updateVideoSchema accepts partial title/description updates', () => {
  assert.equal(updateVideoSchema.safeParse({ title: 'Updated Title' }).success, true);
  assert.equal(updateVideoSchema.safeParse({ title: '' }).success, false);
});

test('cursorPaginationSchema applies default limit 20', () => {
  const parsed = cursorPaginationSchema.parse({});
  assert.equal(parsed.limit, 20);
});

test('encodeCursor and decodeCursor round-trip an ObjectId string', () => {
  const id = '6b0cfc57ca1231cfdad647ea';
  const cursor = encodeCursor(id);
  assert.equal(decodeCursor(cursor), id);
});

test('paginateResults computes hasMore and nextCursor accurately', () => {
  const docs = [{ _id: '1' }, { _id: '2' }, { _id: '3' }];
  const page1 = paginateResults(docs, 2);
  assert.equal(page1.data.length, 2);
  assert.equal(page1.hasMore, true);
  assert.equal(decodeCursor(page1.nextCursor), '2');

  const page2 = paginateResults([{ _id: '3' }], 2);
  assert.equal(page2.data.length, 1);
  assert.equal(page2.hasMore, false);
  assert.equal(page2.nextCursor, null);
});

test('AppError hierarchy sets status codes and operational flags', () => {
  const notFound = new NotFoundError('Video');
  assert.ok(notFound instanceof AppError);
  assert.equal(notFound.statusCode, 404);
  assert.equal(notFound.code, 'NOT_FOUND');

  assert.equal(new UnauthorizedError().statusCode, 401);
  assert.equal(new ForbiddenError().statusCode, 403);
  assert.equal(new ConflictError().statusCode, 409);
  assert.equal(new ValidationError().statusCode, 400);
});
