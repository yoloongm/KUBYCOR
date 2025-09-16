import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { aiModerationService } from "./services/aiModeration";
import { contentFilterService } from "./services/contentFilter";
import { upload, serveUploads } from "./middleware/fileUpload";
import { 
  insertPostSchema, 
  insertCommentSchema, 
  insertReportSchema, 
  insertVoteSchema,
  insertCommunitySchema 
} from "@shared/schema";
import cron from 'node-cron';

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Serve uploaded files
  app.use(serveUploads);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Check legal compliance
      const isCompliant = await storage.checkUserLegalCompliance(userId);
      
      res.json({ 
        ...user, 
        requiresLegalAcceptance: !isCompliant 
      });
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Legal compliance routes
  app.post('/api/auth/accept-legal', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { type } = req.body;

      if (!['terms', 'privacy'].includes(type)) {
        return res.status(400).json({ message: "Invalid legal document type" });
      }

      await storage.updateUserLegalAcceptance(userId, type);
      res.json({ success: true });
    } catch (error) {
      console.error("Error updating legal acceptance:", error);
      res.status(500).json({ message: "Failed to update legal acceptance" });
    }
  });

  // Community routes
  app.get('/api/communities', async (req, res) => {
    try {
      const communities = await storage.getCommunities();
      res.json(communities);
    } catch (error) {
      console.error("Error fetching communities:", error);
      res.status(500).json({ message: "Failed to fetch communities" });
    }
  });

  app.get('/api/communities/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const community = await storage.getCommunity(id);
      if (!community) {
        return res.status(404).json({ message: "Community not found" });
      }
      res.json(community);
    } catch (error) {
      console.error("Error fetching community:", error);
      res.status(500).json({ message: "Failed to fetch community" });
    }
  });

  app.post('/api/communities', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const communityData = insertCommunitySchema.parse({
        ...req.body,
        creatorId: userId
      });
      const community = await storage.createCommunity(communityData);
      
      // Log admin action
      await storage.createAdminLog(userId, 'create_community', 'community', community.id);
      
      res.json(community);
    } catch (error) {
      console.error("Error creating community:", error);
      res.status(500).json({ message: "Failed to create community" });
    }
  });

  // Post routes
  app.get('/api/posts', async (req, res) => {
    try {
      const { community, limit = '20', offset = '0' } = req.query;
      const posts = await storage.getPosts(
        community as string, 
        parseInt(limit as string), 
        parseInt(offset as string)
      );
      res.json(posts);
    } catch (error) {
      console.error("Error fetching posts:", error);
      res.status(500).json({ message: "Failed to fetch posts" });
    }
  });

  app.post('/api/posts', isAuthenticated, upload.single('media'), async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      
      // Check if user is banned
      const user = await storage.getUser(userId);
      if (user?.isBanned && user.banExpiresAt && user.banExpiresAt > new Date()) {
        return res.status(403).json({ message: "User is banned" });
      }

      // Parse and validate post data
      const postData = {
        ...req.body,
        type: req.body.type || "text", // Ensure type is always set
        communityId: req.body.communityId || null, // Handle empty community ID
        hashtags: req.body.hashtags ? req.body.hashtags.split(',').map((tag: string) => tag.trim()).filter(Boolean) : []
      };
      
      const validatedPost = insertPostSchema.parse(postData);
      
      // Add media URL if file was uploaded
      if (req.file) {
        validatedPost.mediaUrl = `/uploads/${req.file.filename}`;
      }

      // Content moderation with error handling
      const contentToModerate = `${validatedPost.title || ''} ${validatedPost.content || ''}`;
      let moderationResult = { isBlocked: false, reason: null, phoneNumberDetected: false, suicideRisk: false };
      
      try {
        moderationResult = await aiModerationService.moderateContent(contentToModerate);
      } catch (moderationError) {
        console.error("Moderation service error:", moderationError);
        // Continue with post creation but without moderation
      }

      if (moderationResult.isBlocked) {
        return res.status(400).json({ 
          message: "Content blocked by moderation", 
          reason: moderationResult.reason 
        });
      }

      // Create post
      const post = await storage.createPost({ ...validatedPost, userId });

      // Auto-report if phone number detected
      if (moderationResult.phoneNumberDetected) {
        await storage.createReport({
          postId: post.id,
          type: 'phone_number',
          reason: 'Automatically detected phone number',
          reporterId: 'system'
        });
      }

      // Handle suicide risk
      if (moderationResult.suicideRisk) {
        await storage.createReport({
          postId: post.id,
          type: 'suicide_threat',
          reason: 'Automatically detected suicide risk',
          reporterId: 'system'
        });
      }

      res.json(post);
    } catch (error) {
      console.error("Error creating post:", error);
      res.status(500).json({ message: "Failed to create post" });
    }
  });

  // Vote routes
  app.get('/api/posts/:postId/vote', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { postId } = req.params;
      
      const vote = await storage.getUserVote(userId, postId);
      res.json(vote);
    } catch (error) {
      console.error("Error fetching vote:", error);
      res.status(500).json({ message: "Failed to fetch vote" });
    }
  });

  app.post('/api/posts/:postId/vote', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { postId } = req.params;
      
      const voteData = insertVoteSchema.parse({ ...req.body, postId });
      const vote = await storage.upsertVote({ ...voteData, userId });
      
      res.json(vote);
    } catch (error) {
      console.error("Error voting:", error);
      res.status(500).json({ message: "Failed to vote" });
    }
  });

  app.delete('/api/posts/:postId/vote', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { postId } = req.params;
      
      await storage.removeVote(userId, postId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error removing vote:", error);
      res.status(500).json({ message: "Failed to remove vote" });
    }
  });

  // Comment routes
  app.get('/api/posts/:postId/comments', async (req, res) => {
    try {
      const { postId } = req.params;
      const comments = await storage.getComments(postId);
      res.json(comments);
    } catch (error) {
      console.error("Error fetching comments:", error);
      res.status(500).json({ message: "Failed to fetch comments" });
    }
  });

  app.post('/api/posts/:postId/comments', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { postId } = req.params;
      
      const commentData = insertCommentSchema.parse({ ...req.body, postId });
      
      // Content moderation
      const moderationResult = await aiModerationService.moderateContent(commentData.content);
      
      if (moderationResult.isBlocked) {
        return res.status(400).json({ 
          message: "Comment blocked by moderation", 
          reason: moderationResult.reason 
        });
      }

      const comment = await storage.createComment({ ...commentData, userId });
      res.json(comment);
    } catch (error) {
      console.error("Error creating comment:", error);
      res.status(500).json({ message: "Failed to create comment" });
    }
  });

  // Report routes
  app.post('/api/reports', isAuthenticated, async (req: any, res) => {
    try {
      const reporterId = req.user.claims.sub;
      const reportData = insertReportSchema.parse(req.body);
      
      const report = await storage.createReport({ ...reportData, reporterId });
      res.json(report);
    } catch (error) {
      console.error("Error creating report:", error);
      res.status(500).json({ message: "Failed to create report" });
    }
  });

  // AI Chat routes
  app.get('/api/chat', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const session = await storage.getChatSession(userId);
      res.json(session || { id: userId, messages: [] });
    } catch (error) {
      console.error("Error fetching chat session:", error);
      res.status(500).json({ message: "Failed to fetch chat session" });
    }
  });

  app.post('/api/chat', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { message } = req.body;

      // Get existing session
      const existingSession = await storage.getChatSession(userId);
      const messages = Array.isArray(existingSession?.messages) ? existingSession.messages : [];

      // Add user message
      messages.push({ role: 'user', content: message, timestamp: new Date() });

      // Get AI response with error handling
      let aiResponse;
      try {
        aiResponse = await aiModerationService.generateChatResponse(messages, userId);
        
        // Ensure aiResponse has the correct structure
        if (!aiResponse || typeof aiResponse.message !== 'string') {
          throw new Error('Invalid AI response structure');
        }
      } catch (aiError) {
        console.error("AI chat error:", aiError);
        aiResponse = {
          message: "I'm here to support you, though I'm having some technical issues right now. How are you feeling today? Remember, if you need immediate help, you can always call 988.",
          requiresIntervention: false
        };
      }
      
      // Add AI message
      messages.push({ 
        role: 'assistant', 
        content: aiResponse.message, 
        timestamp: new Date(),
        requiresIntervention: aiResponse.requiresIntervention 
      });

      // Update session
      const session = await storage.updateChatSession(userId, messages);

      res.json({
        session,
        response: aiResponse
      });
    } catch (error) {
      console.error("Error in chat:", error);
      res.status(500).json({ message: "Failed to process chat message" });
    }
  });

  // Admin routes
  app.get('/api/admin/reports', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { resolved } = req.query;
      const reports = await storage.getReports(resolved === 'true' ? true : resolved === 'false' ? false : undefined);
      res.json(reports);
    } catch (error) {
      console.error("Error fetching admin reports:", error);
      res.status(500).json({ message: "Failed to fetch reports" });
    }
  });

  app.post('/api/admin/reports/:reportId/resolve', isAuthenticated, async (req: any, res) => {
    try {
      const adminId = req.user.claims.sub;
      const user = await storage.getUser(adminId);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { reportId } = req.params;
      const { notes } = req.body;

      await storage.resolveReport(reportId, adminId, notes);
      await storage.createAdminLog(adminId, 'resolve_report', 'report', reportId, { notes });

      res.json({ success: true });
    } catch (error) {
      console.error("Error resolving report:", error);
      res.status(500).json({ message: "Failed to resolve report" });
    }
  });

  app.post('/api/admin/users/:userId/ban', isAuthenticated, async (req: any, res) => {
    try {
      const adminId = req.user.claims.sub;
      const user = await storage.getUser(adminId);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { userId } = req.params;
      const { duration } = req.body; // Duration in milliseconds

      await storage.banUser(userId, duration, adminId);
      res.json({ success: true });
    } catch (error) {
      console.error("Error banning user:", error);
      res.status(500).json({ message: "Failed to ban user" });
    }
  });

  app.post('/api/admin/posts/:postId/moderate', isAuthenticated, async (req: any, res) => {
    try {
      const adminId = req.user.claims.sub;
      const user = await storage.getUser(adminId);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const { postId } = req.params;
      const { reason } = req.body;

      await storage.moderatePost(postId, reason);
      await storage.createAdminLog(adminId, 'moderate_post', 'post', postId, { reason });

      res.json({ success: true });
    } catch (error) {
      console.error("Error moderating post:", error);
      res.status(500).json({ message: "Failed to moderate post" });
    }
  });

  app.get('/api/admin/logs', isAuthenticated, async (req: any, res) => {
    try {
      const user = await storage.getUser(req.user.claims.sub);
      if (!user?.isAdmin) {
        return res.status(403).json({ message: "Admin access required" });
      }

      const logs = await storage.getAdminLogs();
      res.json(logs);
    } catch (error) {
      console.error("Error fetching admin logs:", error);
      res.status(500).json({ message: "Failed to fetch admin logs" });
    }
  });

  // Scheduled cleanup job - runs daily at midnight
  cron.schedule('0 0 * * *', async () => {
    try {
      console.log('Running scheduled post cleanup...');
      const deletedCount = await storage.deleteExpiredPosts();
      console.log(`Deleted ${deletedCount} expired posts`);
    } catch (error) {
      console.error('Error in scheduled cleanup:', error);
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
