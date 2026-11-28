import { and, desc, eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import { communityPosts, postLikes, userStates, users } from './schema.ts';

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
  const userRows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
  if (userRows.length === 0) return null;

  const stateRows = await db
    .select()
    .from(userStates)
    .where(eq(userStates.userId, userRows[0].id))
    .limit(1);

  if (stateRows.length === 0) return null;
  return stateRows[0];
}

export async function upsertUserStateByUid(
  uid: string,
  email: string,
  displayName: string,
  stateJson: unknown,
  clientVersion?: number
) {
  const user = await getOrCreateUser(uid, email, displayName);
  const existing = await db
    .select()
    .from(userStates)
    .where(eq(userStates.userId, user.id))
    .limit(1);

  const currentDbVersion = existing.length > 0 ? existing[0].stateVersion : 0;
  const nextVersion = currentDbVersion + 1;

  if (
    typeof clientVersion === 'number' &&
    Number.isInteger(clientVersion) &&
    clientVersion < currentDbVersion
  ) {
    const err = new Error('CONFILCT_VERSION');
    (err as unknown as { statusCode: number }).statusCode = 409;
    throw err;
  }

  const saved = await db
    .insert(userStates)
    .values({
      userId: user.id,
      stateJson,
      stateVersion: nextVersion,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: userStates.userId,
      set: {
        stateJson,
        stateVersion: nextVersion,
        updatedAt: new Date(),
      },
    })
    .returning();

  return saved[0];
}

export async function listCommunityPosts(uid?: string) {
  const posts = await db
    .select()
    .from(communityPosts)
    .orderBy(desc(communityPosts.createdAt))
    .limit(30);

  if (!uid) {
    return posts.map((p) => ({ ...p, userLiked: false }));
  }

  const user = await getOrCreateUser(uid, '', '');
  const likes = await db
    .select()
    .from(postLikes)
    .where(eq(postLikes.userId, user.id));

  const likedPostIds = new Set(likes.map((l) => l.postId));

  return posts.map((p) => ({
    ...p,
    userLiked: likedPostIds.has(p.id),
  }));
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

export async function togglePostLike(uid: string, email: string, displayName: string, postId: number) {
  const user = await getOrCreateUser(uid, email, displayName);
  
  // Check if like exists
  const existingLike = await db
    .select()
    .from(postLikes)
    .where(and(eq(postLikes.userId, user.id), eq(postLikes.postId, postId)))
    .limit(1);

  let liked = false;
  if (existingLike.length > 0) {
    // Unlike
    await db
      .delete(postLikes)
      .where(and(eq(postLikes.userId, user.id), eq(postLikes.postId, postId)));
    await db
      .update(communityPosts)
      .set({
        likes: sql`GREATEST(0, ${communityPosts.likes} - 1)`,
      })
      .where(eq(communityPosts.id, postId));
    liked = false;
  } else {
    // Like (idempotent insert)
    try {
      await db.insert(postLikes).values({
        userId: user.id,
        postId,
      });
      await db
        .update(communityPosts)
        .set({
          likes: sql`${communityPosts.likes} + 1`,
        })
        .where(eq(communityPosts.id, postId));
      liked = true;
    } catch {
      // Already liked concurrently
      liked = true;
    }
  }

  const updatedPost = await db
    .select()
    .from(communityPosts)
    .where(eq(communityPosts.id, postId))
    .limit(1);

  return {
    likes: updatedPost[0]?.likes ?? 0,
    userLiked: liked,
  };
}

export async function deleteUserAccountData(uid: string) {
  const userRows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
  if (userRows.length === 0) return false;
  const userId = userRows[0].id;
  // Cascade delete handles postLikes, userStates, communityPosts via FK delete cascade
  await db.delete(postLikes).where(eq(postLikes.userId, userId));
  await db.delete(userStates).where(eq(userStates.userId, userId));
  await db.delete(communityPosts).where(eq(communityPosts.userId, userId));
  await db.delete(users).where(eq(users.id, userId));
  return true;
}
