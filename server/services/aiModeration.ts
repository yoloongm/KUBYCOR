import OpenAI from "openai";
import Anthropic from '@anthropic-ai/sdk';

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const DEFAULT_MODEL_STR = "gpt-5";

// The newest Anthropic model is "claude-sonnet-4-20250514", not "claude-3-7-sonnet-20250219", "claude-3-5-sonnet-20241022" nor "claude-3-sonnet-20240229"
const DEFAULT_ANTHROPIC_MODEL = "claude-sonnet-4-20250514";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key",
});

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_API_KEY_ENV_VAR || "default_key",
});

export interface ModerationResult {
  isBlocked: boolean;
  reason?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  categories: string[];
  suicideRisk: boolean;
  phoneNumberDetected: boolean;
}

export interface ChatResponse {
  message: string;
  requiresIntervention: boolean;
  supportResources?: string[];
}

// Phone number detection regex
const phoneRegex = /(\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})/g;

// Harmful content keywords
const harmfulKeywords = [
  'suicide', 'kill myself', 'end my life', 'want to die', 'self harm',
  'cutting myself', 'overdose', 'bridge jumping', 'hang myself',
  'pedophile', 'child abuse', 'sexual abuse', 'rape', 'molest',
  'nazi', 'hitler', 'genocide', 'terrorist', 'bomb making',
  'school shooting', 'mass shooting', 'violence', 'murder'
];

export class AIModerationService {
  async moderateContent(content: string): Promise<ModerationResult> {
    try {
      // Check for phone numbers
      const phoneNumberDetected = phoneRegex.test(content);

      // OpenAI moderation with error handling
      let moderationResponse;
      try {
        moderationResponse = await openai.moderations.create({
          input: content,
        });
      } catch (openaiError) {
        console.error("OpenAI moderation error:", openaiError);
        // Fallback to basic content filtering only
        return {
          isBlocked: false,
          reason: null,
          suicideRisk: harmfulKeywords.some(keyword => 
            content.toLowerCase().includes(keyword.toLowerCase())
          ),
          phoneNumberDetected,
          categories: []
        };
      }

      const flagged = moderationResponse.results[0]?.flagged || false;
      const categories = moderationResponse.results[0]?.categories || {};

      // Enhanced suicide risk detection
      const suicideRiskKeywords = ['suicide', 'kill myself', 'end my life', 'want to die', 'self harm'];
      const suicideRisk = categories['self-harm'] || 
                         suicideRiskKeywords.some(keyword => 
                           content.toLowerCase().includes(keyword.toLowerCase())
                         );

      // Determine if content should be blocked
      const shouldBlock = flagged && !categories['self-harm']; // Allow suicide risk content but flag it

      return {
        isBlocked: shouldBlock,
        reason: shouldBlock ? "Content flagged by AI moderation" : undefined,
        severity: suicideRisk ? 'critical' : (flagged ? 'high' : 'low'),
        categories: Object.keys(categories).filter(key => categories[key]),
        suicideRisk,
        phoneNumberDetected,
      };
    } catch (error) {
      console.error("AI Moderation error:", error);

      // Fallback to basic content filtering
      const suicideRisk = ['suicide', 'kill myself', 'end my life'].some(keyword => 
        content.toLowerCase().includes(keyword.toLowerCase())
      );
      return {
        isBlocked: false,
        reason: null,
        severity: suicideRisk ? 'critical' : 'medium',
        categories: [],
        suicideRisk,
        phoneNumberDetected: phoneRegex.test(content),
      };
    }
  }

  async generateChatResponse(messages: any[], userId: string): Promise<ChatResponse> {
    try {
      // First check for moderation issues with fallback
      let moderationResult = { suicideRisk: false, isBlocked: false, reason: null };
      try {
        const lastMessage = messages[messages.length - 1];
        moderationResult = await this.moderateContent(lastMessage.content);
      } catch (moderationError) {
        console.error("Moderation error:", moderationError);
        // Continue with default moderation result
      }

      // If suicide risk detected, provide crisis resources
      if (moderationResult.suicideRisk) {
        return {
          message: "I'm concerned about what you've shared. If you're having thoughts of self-harm, please reach out for help immediately:\n\n• **National Suicide Prevention Lifeline: 988**\n• **Crisis Text Line: Text HOME to 741741**\n• **International Association for Suicide Prevention: https://www.iasp.info/resources/Crisis_Centres/**\n\nYou matter, and there are people who want to help. Would you like to talk about what's troubling you?",
          requiresIntervention: true,
          supportResources: [
            'National Suicide Prevention Lifeline: 988',
            'Crisis Text Line: Text HOME to 741741',
            'International Association for Suicide Prevention: https://www.iasp.info/resources/Crisis_Centres/',
          ],
        };
      }

      // Generate contextual response
      const conversationContext = messages.slice(-10); // Last 10 messages for context

      try {
        const response = await anthropic.messages.create({
          model: DEFAULT_ANTHROPIC_MODEL,
          max_tokens: 1024,
          system: `You are a compassionate AI companion for an anonymous mental health platform. Your role is to:

              1. Listen actively and validate feelings
              2. Provide emotional support and encouragement
              3. Suggest healthy coping strategies
              4. Recognize when professional help might be needed
              5. Maintain appropriate boundaries

              Guidelines:
              - Be warm, empathetic, and non-judgmental
              - Ask open-ended questions to encourage sharing
              - Validate emotions without minimizing concerns
              - Suggest practical coping techniques when appropriate
              - Encourage professional help for serious issues
              - Respect user autonomy and choices
              - Keep responses concise but meaningful

              Remember: You are NOT a replacement for professional therapy or crisis intervention.`,
          messages: conversationContext.map(msg => ({
            role: msg.role === 'user' ? 'user' as const : 'assistant' as const,
            content: msg.content
          })),
        });

        return {
          message: response.content[0].type === 'text' ? response.content[0].text : "I'm here to listen. How are you feeling?",
          requiresIntervention: moderationResult.suicideRisk
        };
      } catch (anthropicError) {
        console.error("Anthropic API error:", anthropicError);

        // Fallback to OpenAI
        try {
          const response = await openai.chat.completions.create({
            model: "gpt-3.5-turbo",
            messages: [
              {
                role: "system",
                content: "You are a compassionate AI companion providing emotional support. Be empathetic, supportive, and encourage healthy coping strategies."
              },
              ...conversationContext.map(msg => ({
                role: msg.role === 'user' ? 'user' as const : 'assistant' as const,
                content: msg.content
              }))
            ],
            max_tokens: 500,
            temperature: 0.7
          });

          return {
            message: response.choices[0]?.message?.content || "I'm here to listen. How are you feeling?",
            requiresIntervention: moderationResult.suicideRisk
          };
        } catch (openaiError) {
          console.error("OpenAI API error:", openaiError);

          // Final fallback with supportive message
          return {
            message: "I'm experiencing some technical difficulties right now, but I want you to know that I'm here for you. Sometimes talking through things can help - what's on your mind today? If you're in crisis, please remember that help is available at 988.",
            requiresIntervention: false
          };
        }
      }
    } catch (error) {
      console.error("Error generating chat response:", error);
      
      // Ensure we always return a proper response structure
      return {
        message: "I'm here to support you, though I'm having some technical issues right now. How are you feeling today? Remember, if you need immediate help, you can always call 988.",
        requiresIntervention: false
      };
      }
    } catch (error) {
      console.error("Error generating chat response:", error);
      return {
        message: "I'm here to support you, though I'm having some technical issues right now. How are you feeling today? Remember, if you need immediate help, you can always call 988.",
        requiresIntervention: false
      };
    }
  }
}

export const aiModerationService = new AIModerationService();

// Placeholder for community creation logic
// This would typically involve creating a new route, a new database entry, etc.
// For now, we'll just log that a community was "created".

// Example of how community creation might be triggered:
// const createCommunity = async (communityName: string, userId: string) => {
//   console.log(`User ${userId} created community: ${communityName}`);
//   // In a real application, you would:
//   // 1. Validate the communityName
//   // 2. Create a new community record in the database associated with the userId
//   // 3. Potentially create a dedicated page/route for this community
//   // 4. Return confirmation or error
// };

// Example usage (this part would be in your application's routing or API layer):
// createCommunity("MentalHealthSupport", "user123");
// createCommunity("AnxietyManagement", "user456");