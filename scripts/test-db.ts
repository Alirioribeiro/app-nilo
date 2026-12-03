import 'dotenv/config';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db, pool } from '../src/db/index.ts';
import { communityLikes, communityPosts, userStates, users } from '../src/db/schema.ts';
import { createCommunityPost, deleteUserAccountData, getOrCreateUser, getUserStateByUid, listCommunityPosts, setPostLike, upsertUserStateByUid } from '../src/db/users.ts';
import { freshAccount } from '../src/utils/stateValidation.ts';

if (process.env.NILO_TEST_DB !== '1' || !process.env.DATABASE_URL || !/test/i.test(new URL(process.env.DATABASE_URL).pathname)) {
  await pool?.end();
  throw new Error('Use NILO_TEST_DB=1 e DATABASE_URL de um banco de teste (nome contendo test).');
}

const uid = `nilo-test-${randomUUID()}`, second = `${uid}-2`, third = `${uid}-3`;
const email = 'test@example.invalid', name = 'Teste';
const state = freshAccount(name, email);

try {
  for (const invalid of [undefined, -1, 1.5, NaN]) {
    await assert.rejects(upsertUserStateByUid(uid,email,name,state,invalid as number), /Versão/);
  }
  const initial = await Promise.all([upsertUserStateByUid(uid, email, name, state, 0), upsertUserStateByUid(uid, email, name, { ...state, hideValues: true }, 0)]);
  assert.equal(initial.filter(Boolean).length, 1, 'Apenas uma criação simultânea');
  const saved = (await getUserStateByUid(uid))!;
  assert.equal(saved.version, 1);

  const candidate = { ...state, theme: 'dark' as const };
  const writers = await Promise.all([upsertUserStateByUid(uid, email, name, candidate, 1), upsertUserStateByUid(uid, email, name, { ...state, profile: { ...state.profile, name: 'Concorrente' } }, 1)]);
  assert.equal(writers.filter(Boolean).length, 1, 'Apenas um update concorrente');
  const winner = (await getUserStateByUid(uid))!;
  assert.equal(winner.version, 2);

  const retry = await upsertUserStateByUid(uid, email, name, winner.stateJson, 1);
  assert.equal(retry, null);
  assert.deepEqual((await getUserStateByUid(uid))!.stateJson, winner.stateJson);

  const post = await createCommunityPost({ uid, email, displayName: name, authorName: name, groupName: 'Iniciantes', content: 'Teste de curtida' });
  await db!.update(communityPosts).set({ likes: 7 }).where(eq(communityPosts.id, post.id));

  const results = await Promise.all([setPostLike(second, email, name, post.id, true), setPostLike(second, email, name, post.id, true)]);
  assert.ok(results.every((x: { likes: number; userLiked: boolean } | null) => x?.likes === 8 && x.userLiked));

  const both = await setPostLike(third, email, name, post.id, true);
  assert.deepEqual(both, { likes: 9, userLiked: true });

  assert.deepEqual(await setPostLike(second, email, name, post.id, false), { likes: 8, userLiked: false });
  assert.deepEqual(await setPostLike(second, email, name, post.id, false), { likes: 8, userLiked: false });

  const feed = (await listCommunityPosts(100, third)).find((p) => p.id === post.id)!;
  assert.equal(feed.likes, 8);
  assert.equal(feed.userLiked, true);

  const other = (await listCommunityPosts(100, second)).find((p) => p.id === post.id)!;
  assert.equal(other.userLiked, false);

  const thirdUser = await getOrCreateUser(third, email, name);
  await deleteUserAccountData(third);
  assert.equal((await db!.select().from(communityLikes).where(eq(communityLikes.userId, thirdUser.id))).length, 0);

  assert.equal((await listCommunityPosts(100, second)).find((p) => p.id === post.id)?.likes, 7);
  await setPostLike(second, email, name, post.id, true);

  const firstUser = await getOrCreateUser(uid, email, name);
  await deleteUserAccountData(uid);
  assert.equal((await db!.select().from(users).where(eq(users.id, firstUser.id))).length, 0);
  assert.equal((await db!.select().from(userStates).where(eq(userStates.userId, firstUser.id))).length, 0);
  assert.equal((await db!.select().from(communityPosts).where(eq(communityPosts.id, post.id))).length, 0);
  assert.equal((await db!.select().from(communityLikes).where(eq(communityLikes.postId, post.id))).length, 0);

  assert.equal(await upsertUserStateByUid(uid, email, name, state, 2), null, 'Reenvio obsoleto não recria dados apagados');
  console.log('PostgreSQL: concorrência, reenvio, curtidas idempotentes, histórico e cascata aprovados.');
} finally {
  for (const id of [uid, second, third]) await deleteUserAccountData(id);
  await pool?.end();
}
