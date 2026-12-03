import { and, desc, eq, sql } from 'drizzle-orm';
import { adminAuth, hasAdminServiceCredentials } from '../lib/firebase-admin.ts';
import { db } from './index.ts';
import { communityLikes, communityPosts, userStates, users } from './schema.ts';

export const postLikes = communityLikes;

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

  if (!Number.isSafeInteger(clientVersion) || clientVersion < 0) {
    throw new Error('Versão de estado obrigatória e inválida.');
  }
  if (clientVersion > 0) {
    const existingUser = await database
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);
    if (existingUser.length === 0) {
      return null;
    }
  }

  const user = await getOrCreateUser(uid, email, displayName);

  return database.transaction(async (tx) => {
    const existing = await tx
      .select()
      .from(userStates)
      .where(eq(userStates.userId, user.id))
      .limit(1);

    if (existing.length === 0) {
      if (typeof clientVersion === 'number' && clientVersion > 0) {
        return null;
      }
      const inserted = await tx
        .insert(userStates)
        .values({
          userId: user.id,
          stateJson,
          version: 1,
          updatedAt: new Date(),
        })
        .onConflictDoNothing({ target: userStates.userId })
        .returning();
      return inserted[0] ?? null;
    }

    const currentDbVersion = existing[0].version;
    if (
      typeof clientVersion === 'number' &&
      Number.isInteger(clientVersion) &&
      clientVersion !== currentDbVersion
    ) {
      return null;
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

    return updatedRows[0] ?? null;
  });
}

export async function listCommunityPosts(limitOrUid?: number | string, maybeUid?: string) {
  const database = requireDb();
  let limit = 30;
  let uid: string | undefined = undefined;

  if (typeof limitOrUid === 'number') {
    limit = limitOrUid;
    uid = maybeUid;
  } else if (typeof limitOrUid === 'string') {
    uid = limitOrUid;
  }

  const posts = await database
    .select()
    .from(communityPosts)
    .orderBy(desc(communityPosts.createdAt))
    .limit(limit);

  if (!uid) {
    return posts.map((p) => ({ ...p, userLiked: false }));
  }

  const userRows = await database.select().from(users).where(eq(users.uid, uid)).limit(1);
  if (userRows.length === 0) {
    return posts.map((p) => ({ ...p, userLiked: false }));
  }

  const likes = await database
    .select()
    .from(communityLikes)
    .where(eq(communityLikes.userId, userRows[0].id));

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

export async function setPostLike(
  uid: string,
  email: string,
  displayName: string,
  postId: number,
  desiredState?: boolean
): Promise<{ likes: number; userLiked: boolean } | null> {
  const database = requireDb();
  const user = await getOrCreateUser(uid, email, displayName);

  return database.transaction(async (tx) => {
    const postRows = await tx
      .select()
      .from(communityPosts)
      .where(eq(communityPosts.id, postId))
      .limit(1);

    if (postRows.length === 0) {
      return null;
    }

    let liked = false;
    if (desiredState === true) {
      const inserted = await tx
        .insert(communityLikes)
        .values({ userId: user.id, postId })
        .onConflictDoNothing()
        .returning();
      if (inserted.length > 0) {
        await tx
          .update(communityPosts)
          .set({ likes: sql`${communityPosts.likes} + 1` })
          .where(eq(communityPosts.id, postId));
      }
      liked = true;
    } else if (desiredState === false) {
      const deleted = await tx
        .delete(communityLikes)
        .where(and(eq(communityLikes.userId, user.id), eq(communityLikes.postId, postId)))
        .returning();
      if (deleted.length > 0) {
        await tx
          .update(communityPosts)
          .set({ likes: sql`GREATEST(0, ${communityPosts.likes} - 1)` })
          .where(eq(communityPosts.id, postId));
      }
      liked = false;
    } else {
      const deleted = await tx
        .delete(communityLikes)
        .where(and(eq(communityLikes.userId, user.id), eq(communityLikes.postId, postId)))
        .returning();

      if (deleted.length > 0) {
        await tx
          .update(communityPosts)
          .set({ likes: sql`GREATEST(0, ${communityPosts.likes} - 1)` })
          .where(eq(communityPosts.id, postId));
        liked = false;
      } else {
        const inserted = await tx
          .insert(communityLikes)
          .values({ userId: user.id, postId })
          .onConflictDoNothing()
          .returning();
        if (inserted.length > 0) {
          await tx
            .update(communityPosts)
            .set({ likes: sql`${communityPosts.likes} + 1` })
            .where(eq(communityPosts.id, postId));
        }
        liked = true;
      }
    }

    const updatedPost = await tx
      .select()
      .from(communityPosts)
      .where(eq(communityPosts.id, postId))
      .limit(1);

    return {
      likes: updatedPost[0]?.likes ?? 0,
      userLiked: liked,
    };
  });
}

export const togglePostLike = setPostLike;

export async function deleteUserAccountData(uid: string) {
  const database = requireDb();
  const userRows = await database.select().from(users).where(eq(users.uid, uid)).limit(1);
  if (userRows.length > 0) {
    const userId = userRows[0].id;
    await database.transaction(async (tx) => {
      const deletedLikes = await tx
        .delete(communityLikes)
        .where(eq(communityLikes.userId, userId))
        .returning({ postId: communityLikes.postId });
      for (const like of deletedLikes) {
        await tx
          .update(communityPosts)
          .set({ likes: sql`GREATEST(0, ${communityPosts.likes} - 1)` })
          .where(eq(communityPosts.id, like.postId));
      }
      await tx.delete(userStates).where(eq(userStates.userId, userId));
      await tx.delete(communityPosts).where(eq(communityPosts.userId, userId));
      await tx.delete(users).where(eq(users.id, userId));
    });
  }

  if (adminAuth && hasAdminServiceCredentials) {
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
