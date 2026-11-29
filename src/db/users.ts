import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { communityLikes, communityPosts, userStates, users } from './schema.ts';

export async function getOrCreateUser(uid: string, email: string, displayName: string) {
  const existing = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
  if (existing.length > 0) {
    return existing[0];
  }

  const inserted = await db
    .insert(users)
    .values({
      uid,
      email: email || `${uid}@nilo.app`,
      displayName: displayName || 'Investidor Nilo',
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email: email || `${uid}@nilo.app`,
        displayName: displayName || 'Investidor Nilo',
        updatedAt: new Date(),
      },
    })
    .returning();

  return inserted[0];
}

export async function getUserStateByUid(uid: string) {
  const rows = await db.select({ state: userStates }).from(userStates).innerJoin(users,eq(userStates.userId,users.id)).where(eq(users.uid,uid)).limit(1);
  return rows[0]?.state ?? null;
}

export async function upsertUserStateByUid(
  uid: string,
  email: string,
  displayName: string,
  stateJson: unknown,
  expectedVersion: number,
) {
  if (expectedVersion === 0) {
    const user = await getOrCreateUser(uid, email, displayName);
    const rows = await db.insert(userStates).values({ userId: user.id, stateJson, version: 1 })
      .onConflictDoNothing({ target: userStates.userId }).returning();
    return rows[0] ?? null;
  }
  const rows = await db.update(userStates).set({ stateJson, version: sql`${userStates.version} + 1`, updatedAt: new Date() })
    .where(and(eq(userStates.version, expectedVersion), sql`${userStates.userId} = (select id from users where uid = ${uid})`)).returning();
  return rows[0] ?? null;
}

export async function listCommunityPosts(limit = 30, uid?: string) {
  return db.select({ ...communityPostFields(),
    likes: sql<number>`(${communityPosts.likes} + (select count(*) from community_likes where post_id = community_posts.id))::int`,
    likedByMe: sql<boolean>`exists(select 1 from community_likes l join users u on u.id = l.user_id where l.post_id = community_posts.id and u.uid = ${uid ?? ''})`,
  }).from(communityPosts).orderBy(desc(communityPosts.createdAt)).limit(limit);
}
function communityPostFields() {
  return { id: communityPosts.id, authorName: communityPosts.authorName, groupName: communityPosts.groupName, content: communityPosts.content, sharedAllocationJson: communityPosts.sharedAllocationJson, createdAt: communityPosts.createdAt };
}

export async function createCommunityPost(params: {
  uid: string;
  email: string;
  displayName: string;
  authorName: string;
  groupName: string;
  content: string;
  sharedAllocation?: { label: string; pct: number }[] | null;
}) {
  const user = await getOrCreateUser(params.uid, params.email, params.displayName);
  const inserted = await db
    .insert(communityPosts)
    .values({
      userId: user.id,
      authorName: params.authorName,
      groupName: params.groupName,
      content: params.content,
      sharedAllocationJson: params.sharedAllocation ?? null,
      likes: 0,
    })
    .returning();

  return inserted[0];
}

export async function setPostLike(uid: string, email: string, name: string, postId: number, liked: boolean) {
  const user = await getOrCreateUser(uid, email, name);
  return db.transaction(async (tx) => {
    const [post] = await tx.select().from(communityPosts).where(eq(communityPosts.id, postId)).for('update');
    if (!post) return null;
    if (liked) await tx.insert(communityLikes).values({ userId: user.id, postId }).onConflictDoNothing();
    else await tx.delete(communityLikes).where(and(eq(communityLikes.userId, user.id), eq(communityLikes.postId, postId)));
    const [count] = await tx.select({ total: sql<number>`count(*)::int` }).from(communityLikes).where(eq(communityLikes.postId, postId));
    return { likes: post.likes + count.total, likedByMe: liked };
  });
}
export async function deleteUserAccountData(uid: string) {
  await db.delete(users).where(eq(users.uid, uid));
  return true;
}
