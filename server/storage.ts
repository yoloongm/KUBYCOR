import {
  users,
  posts,
  communities,
  votes,
  comments,
  reports,
  chatSessions,
  adminLogs,
  communityMembers, // Import communityMembers schema
  type User,
  type UpsertUser,
  type Post,
  type InsertPost,
  type Community,
  type InsertCommunity,
  type Vote,
  type InsertVote,
  type Comment,
  type InsertComment,
  type Report,
  type InsertReport,
  type ChatSession,
  type AdminLog,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, isNull, gte, sql } from "drizzle-orm";

export interface IStorage {
  // User operations (required for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;

  // Auth compliance operations
  updateUserLegalAcceptance(userId: string, type: 'terms' | 'privacy'): Promise<void>;
  checkUserLegalCompliance(userId: string): Promise<boolean>;

  // Community operations
  getCommunities(): Promise<Community[]>;
  getCommunity(id: string): Promise<Community | undefined>;
  createCommunity(community: InsertCommunity): Promise<Community>;
  updateCommunityMemberCount(communityId: string): Promise<void>;

  // Post operations
  getPosts(communityId?: string, limit?: number, offset?: number): Promise<Post[]>;
  getPost(id: string): Promise<Post | undefined>;
  createPost(post: InsertPost & { userId: string }): Promise<Post>;
  deletePost(id: string): Promise<void>;
  moderatePost(id: string, reason: string): Promise<void>;

  // Vote operations
  getUserVote(userId: string, postId: string): Promise<Vote | undefined>;
  upsertVote(vote: InsertVote & { userId: string }): Promise<Vote>;
  removeVote(userId: string, postId: string): Promise<void>;

  // Comment operations
  getComments(postId: string): Promise<Comment[]>;
  createComment(comment: InsertComment & { userId: string }): Promise<Comment>;

  // Report operations
  createReport(report: InsertReport & { reporterId: string }): Promise<Report>;
  getReports(resolved?: boolean): Promise<Report[]>;
  resolveReport(id: string, adminId: string, notes?: string): Promise<void>;

  // Admin operations
  banUser(userId: string, duration: number, adminId: string): Promise<void>;
  unbanUser(userId: string, adminId: string): Promise<void>;
  getAdminLogs(): Promise<AdminLog[]>;
  createAdminLog(adminId: string, action: string, targetType?: string, targetId?: string, details?: any): Promise<void>;

  // Chat operations
  getChatSession(userId: string): Promise<ChatSession | undefined>;
  updateChatSession(userId: string, messages: any[]): Promise<ChatSession>;

  // Cleanup operations
  deleteExpiredPosts(): Promise<number>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserLegalAcceptance(userId: string, type: 'terms' | 'privacy'): Promise<void> {
    const now = new Date();
    if (type === 'terms') {
      await db.update(users)
        .set({ hasAcceptedTerms: true, termsAcceptedAt: now })
        .where(eq(users.id, userId));
    } else {
      await db.update(users)
        .set({ hasAcceptedPrivacy: true, privacyAcceptedAt: now })
        .where(eq(users.id, userId));
    }
  }

  async checkUserLegalCompliance(userId: string): Promise<boolean> {
    const [user] = await db.select({
      hasAcceptedTerms: users.hasAcceptedTerms,
      hasAcceptedPrivacy: users.hasAcceptedPrivacy,
    }).from(users).where(eq(users.id, userId));

    return user?.hasAcceptedTerms && user?.hasAcceptedPrivacy;
  }

  async getCommunities(): Promise<Community[]> {
    return await db.select().from(communities).orderBy(desc(communities.memberCount));
  }

  async getCommunity(id: string): Promise<Community | undefined> {
    const [community] = await db.select().from(communities).where(eq(communities.id, id));
    if (!community) return undefined; // Return undefined if not found

    // Get member count from communityMembers table
    const memberCountResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(communityMembers)
      .where(eq(communityMembers.communityId, id));

    const memberCount = memberCountResult[0]?.count || 0;

    // Update the community's memberCount field with the accurate count
    // This ensures that the cached memberCount is up-to-date
    if (community.memberCount !== memberCount) {
      await db.update(communities)
        .set({ memberCount: memberCount })
        .where(eq(communities.id, id));
    }

    return {
      ...community,
      memberCount: memberCount
    };
  }

  async createCommunity(community: InsertCommunity): Promise<Community> {
    const [newCommunity] = await db.insert(communities).values({
      ...community,
      memberCount: 1 // Creator is the first member
    }).returning();

    // Add the creator as the first member
    await db.insert(communityMembers).values({
      communityId: newCommunity.id,
      userId: community.creatorId, // Assuming creatorId is passed or available
      joinedAt: new Date()
    });

    return newCommunity;
  }

  async updateCommunityMemberCount(communityId: string) {
    const memberCountResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(communityMembers)
      .where(eq(communityMembers.communityId, communityId));

    const memberCount = memberCountResult[0]?.count || 0;

    await db.update(communities)
      .set({ memberCount: memberCount })
      .where(eq(communities.id, communityId));
  }

  async getPosts(communityId?: string, limit = 20, offset = 0): Promise<Post[]> {
    let whereCondition = and(
      eq(posts.isDeleted, false),
      eq(posts.isModerated, false)
    );

    if (communityId) {
      whereCondition = and(whereCondition, eq(posts.communityId, communityId));
    }

    const query = db
      .select({
        id: posts.id,
        userId: posts.userId,
        communityId: posts.communityId,
        type: posts.type,
        title: posts.title,
        content: posts.content,
        mediaUrl: posts.mediaUrl,
        hashtags: posts.hashtags,
        createdAt: posts.createdAt,
        expiresAt: posts.expiresAt,
        isModerated: posts.isModerated,
        upvotes: sql<number>`count(case when ${votes.isUpvote} = true then 1 end)`,
        downvotes: sql<number>`count(case when ${votes.isUpvote} = false then 1 end)`,
        commentCount: sql<number>`count(distinct ${comments.id})`,
        community: {
          id: communities.id,
          name: communities.name,
        },
      })
      .from(posts)
      .leftJoin(votes, eq(posts.id, votes.postId))
      .leftJoin(comments, eq(posts.id, comments.postId))
      .leftJoin(communities, eq(posts.communityId, communities.id))
      .where(whereCondition)
      .groupBy(
        posts.id,
        posts.userId,
        posts.communityId,
        posts.type,
        posts.title,
        posts.content,
        posts.mediaUrl,
        posts.hashtags,
        posts.createdAt,
        posts.expiresAt,
        posts.isModerated,
        communities.id,
        communities.name
      )
      .orderBy(desc(posts.createdAt))
      .limit(limit)
      .offset(offset);

    return await query;
  }

  async getPost(id: string): Promise<Post | undefined> {
    const [post] = await db.select().from(posts).where(eq(posts.id, id));
    return post;
  }

  async createPost(post: InsertPost & { userId: string }): Promise<Post> {
    const [newPost] = await db.insert(posts).values(post).returning();

    // Update community member count if post is in a community and the user is not yet a member
    if (post.communityId) {
      const existingMembership = await db
        .select()
        .from(communityMembers)
        .where(and(
          eq(communityMembers.communityId, post.communityId),
          eq(communityMembers.userId, post.userId)
        ));

      if (existingMembership.length === 0) {
        await db
          .insert(communityMembers)
          .values({
            communityId: post.communityId,
            userId: post.userId,
            joinedAt: new Date()
          });

        // Update the community member count
        await this.updateCommunityMemberCount(post.communityId);
      }
    }

    return newPost;
  }


  async deletePost(id: string): Promise<void> {
    await db.update(posts)
      .set({ isDeleted: true, deletedAt: new Date() })
      .where(eq(posts.id, id));
  }

  async moderatePost(id: string, reason: string): Promise<void> {
    await db.update(posts)
      .set({ isModerated: true, moderationReason: reason })
      .where(eq(posts.id, id));
  }

  async getUserVote(userId: string, postId: string): Promise<Vote | undefined> {
    const [vote] = await db.select().from(votes)
      .where(and(eq(votes.userId, userId), eq(votes.postId, postId)));
    return vote;
  }

  async upsertVote(vote: InsertVote & { userId: string }): Promise<Vote> {
    // Remove existing vote first to handle toggling
    await this.removeVote(vote.userId, vote.postId);

    // Insert new vote
    const [newVote] = await db.insert(votes).values(vote).returning();

    // Update post vote counts
    await this.updatePostVoteCounts(vote.postId);

    return newVote;
  }

  async removeVote(userId: string, postId: string): Promise<void> {
    await db.delete(votes)
      .where(and(eq(votes.userId, userId), eq(votes.postId, postId)));

    await this.updatePostVoteCounts(postId);
  }

  private async updatePostVoteCounts(postId: string): Promise<void> {
    const upvoteCountResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(votes)
      .where(and(eq(votes.postId, postId), eq(votes.isUpvote, true)));

    const downvoteCountResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(votes)
      .where(and(eq(votes.postId, postId), eq(votes.isUpvote, false)));

    const upvotes = upvoteCountResult[0]?.count || 0;
    const downvotes = downvoteCountResult[0]?.count || 0;

    await db.update(posts)
      .set({
        upvotes: upvotes,
        downvotes: downvotes,
      })
      .where(eq(posts.id, postId));
  }

  async getComments(postId: string): Promise<Comment[]> {
    return await db.select().from(comments)
      .where(and(eq(comments.postId, postId), eq(comments.isDeleted, false)))
      .orderBy(desc(comments.createdAt));
  }

  async createComment(comment: InsertComment & { userId: string }): Promise<Comment> {
    const [newComment] = await db.insert(comments).values(comment).returning();

    // Update comment count on post
    await db.update(posts)
      .set({ commentCount: sql`${posts.commentCount} + 1` })
      .where(eq(posts.id, comment.postId));

    return newComment;
  }

  async createReport(report: InsertReport & { reporterId: string }): Promise<Report> {
    const [newReport] = await db.insert(reports).values(report).returning();
    return newReport;
  }

  async getReports(resolved?: boolean): Promise<Report[]> {
    let query = db.select().from(reports).orderBy(desc(reports.createdAt));

    if (resolved !== undefined) {
      query = db.select().from(reports)
        .where(eq(reports.isResolved, resolved))
        .orderBy(desc(reports.createdAt));
    }

    return await query;
  }

  async resolveReport(id: string, adminId: string, notes?: string): Promise<void> {
    await db.update(reports)
      .set({
        isResolved: true,
        resolvedAt: new Date(),
        resolvedBy: adminId,
        adminNotes: notes,
      })
      .where(eq(reports.id, id));
  }

  async banUser(userId: string, duration: number, adminId: string): Promise<void> {
    const banExpiry = new Date(Date.now() + duration);

    await db.update(users)
      .set({
        isBanned: true,
        banExpiresAt: banExpiry,
      })
      .where(eq(users.id, userId));

    await this.createAdminLog(adminId, 'ban_user', 'user', userId, { duration });
  }

  async unbanUser(userId: string, adminId: string): Promise<void> {
    await db.update(users)
      .set({
        isBanned: false,
        banExpiresAt: null,
      })
      .where(eq(users.id, userId));

    await this.createAdminLog(adminId, 'unban_user', 'user', userId);
  }

  async getAdminLogs(): Promise<AdminLog[]> {
    return await db.select().from(adminLogs).orderBy(desc(adminLogs.createdAt)).limit(100);
  }

  async createAdminLog(adminId: string, action: string, targetType?: string, targetId?: string, details?: any): Promise<void> {
    await db.insert(adminLogs).values({
      adminId,
      action,
      targetType,
      targetId,
      details,
    });
  }

  async getChatSession(userId: string): Promise<ChatSession | undefined> {
    const [session] = await db.select().from(chatSessions)
      .where(eq(chatSessions.userId, userId))
      .orderBy(desc(chatSessions.lastMessageAt));
    return session;
  }

  async updateChatSession(userId: string, messages: any[]): Promise<ChatSession> {
    const existingSession = await this.getChatSession(userId);

    if (existingSession) {
      const [updated] = await db.update(chatSessions)
        .set({
          messages: messages || [],
          lastMessageAt: new Date(),
        })
        .where(eq(chatSessions.id, existingSession.id))
        .returning();
      return updated;
    } else {
      const [newSession] = await db.insert(chatSessions)
        .values({
          userId,
          messages: messages || [],
          lastMessageAt: new Date(),
        })
        .returning();
      return newSession;
    }
  }

  async deleteExpiredPosts(): Promise<number> {
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const expiredPosts = await db.update(posts)
      .set({ isDeleted: true, deletedAt: new Date() })
      .where(and(
        gte(posts.createdAt, sevenDaysAgo),
        eq(posts.isDeleted, false)
      ))
      .returning({ id: posts.id });

    return expiredPosts.length;
  }
}

export const storage = new DatabaseStorage();