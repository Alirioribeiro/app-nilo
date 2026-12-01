import { and, desc, eq, sql } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from './index.ts';
import { communityPosts, communityLikes, userStates, users } from './schema.ts';

function requireDb() {
  if (!db) {
    const err = new Error('Nuvem indisponível');
    (err as unknown as { statusCode: number }).statusCode = 503;
    throw err;
  }
  return db;
}

export async function getOrCreateUser(uid: string, email: string, displayName: string) {
  const database = requireDb();
  const existing = await database.select().from(users).where(eq(users.uid, uid)).limit(1);
  if (existing.length > 0) {
    return existing[0];
  }

  const inserted = await database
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
  const database = requireDb();
  const userRows = await database.select().from(users).where(eq(users.uid, uid)).limit(1);
  if (userRows.length === 0) return null;

  const stateRows = await database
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
  clientVersion: number
) {
  const database = requireDb();
  const user = await getOrCreateUser(uid, email, displayName);

  return database.transaction(async (tx) => {
    const existing = await tx
      .select()
      .from(userStates)
      .where(eq(userStates.userId, user.id))
      .limit(1);

    if (existing.length === 0) {
      if (clientVersion !== 0) {
        const err = new Error('CONFLICT_VERSION');
        (err as unknown as { statusCode: number }).statusCode = 409;
        throw err;
      }
      const [created] = await tx
        .insert(userStates)
        .values({
          userId: user.id,
          stateJson,
          version: 1,
          updatedAt: new Date(),
        })
        .onConflictDoNothing({target: userStates.userId})
        .returning();
      if (!created) throw Object.assign(new Error('CONFLICT_VERSION'), {statusCode:409});
      return created;
    }

    const currentDbVersion = existing[0].version;
    if (
      typeof clientVersion === 'number' &&
      Number.isInteger(clientVersion) &&
      clientVersion !== currentDbVersion
    ) {
      const err = new Error('CONFLICT_VERSION');
      (err as unknown as { statusCode: number }).statusCode = 409;
      throw err;
    }

    const updatedRows = await tx
      .update(userStates)
      .set({
        stateJson,
        version: currentDbVersion + 1,
        updatedAt: new Date(),
      })
      .where(and(eq(userStates.userId, user.id), eq(userStates.version, currentDbVersion)))
      .returning();

    if (updatedRows.length === 0) {
      const err = new Error('CONFLICT_VERSION');
      (err as unknown as { statusCode: number }).statusCode = 409;
      throw err;
    }

    return updatedRows[0];
  });
}

export async function listCommunityPosts(limitOrUid?: number | string, explicitUid?: string) {
  const database = requireDb();
  const uid = typeof limitOrUid === 'string' ? limitOrUid : explicitUid;
  const limit = typeof limitOrUid === 'number' ? Math.min(100, Math.max(1, limitOrUid)) : 30;
  const posts = await database
    .select()
    .from(communityPosts)
    .orderBy(desc(communityPosts.createdAt))
    .limit(limit);

  if (!uid) {
    return posts.map((p) => ({ ...p, userLiked: false, likedByMe: false }));
  }

  const userRows = await database.select().from(users).where(eq(users.uid, uid)).limit(1);
  if (userRows.length === 0) {
    return posts.map((p) => ({ ...p, userLiked: false, likedByMe: false }));
  }

  const likes = await database
    .select()
    .from(communityLikes)
    .where(eq(communityLikes.userId, userRows[0].id));

  const likedPostIds = new Set(likes.map((l) => l.postId));

  return posts.map((p) => ({
    ...p,
    userLiked: likedPostIds.has(p.id), likedByMe: likedPostIds.has(p.id),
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
  const database = requireDb();
  const user = await getOrCreateUser(params.uid, params.email, params.displayName);
  const inserted = await database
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

export async function setPostLike(uid: string, email: string, displayName: string, postId: number, liked: boolean): Promise<{likes:number;likedByMe:boolean}|null> {
  const database = requireDb();
  const user = await getOrCreateUser(uid,email,displayName);
  return database.transaction(async tx => {
    const [post] = await tx.select().from(communityPosts).where(eq(communityPosts.id,postId)).for('update');
    if (!post) return null;
    const changed = liked
      ? await tx.insert(communityLikes).values({userId:user.id,postId}).onConflictDoNothing().returning()
      : await tx.delete(communityLikes).where(and(eq(communityLikes.userId,user.id),eq(communityLikes.postId,postId))).returning();
    const likes = Math.max(0,post.likes + (changed.length ? (liked ? 1 : -1) : 0));
    if (changed.length) await tx.update(communityPosts).set({likes}).where(eq(communityPosts.id,postId));
    return {likes,likedByMe:liked};
  });
}

export async function deleteUserAccountData(uid: string) {
  const database = requireDb();
  const userRows = await database.select().from(users).where(eq(users.uid, uid)).limit(1);
  if (userRows.length > 0) {
    const userId = userRows[0].id;
    await database.transaction(async (tx) => {
      const removed = await tx.delete(communityLikes).where(eq(communityLikes.userId, userId)).returning();
      for (const like of removed) await tx.update(communityPosts).set({likes:sql`GREATEST(0, ${communityPosts.likes} - 1)`}).where(eq(communityPosts.id,like.postId));
      await tx.delete(userStates).where(eq(userStates.userId, userId));
      await tx.delete(communityPosts).where(eq(communityPosts.userId, userId));
      await tx.delete(users).where(eq(users.id, userId));
    });
  }

  if (adminAuth) {
    try {
      await adminAuth.deleteUser(uid);
    } catch (err: unknown) {
      const code = (err as { code?: string }).code;
      if (code !== 'auth/user-not-found') {
        throw err;
      }
    }
  }

  return true;
}
