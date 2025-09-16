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
  async moderateContent(content: string, type: 'text' | 'image' = 'text'): Promise<ModerationResult> {
    try {
      // Check for phone numbers
      const phoneNumberDetected = phoneRegex.test(content);
      
      // Basic keyword filtering
      const containsHarmfulKeywords = harmfulKeywords.some(keyword => 
        content.toLowerCase().includes(keyword.toLowerCase())
      );

      // Suicide risk detection
      const suicideKeywords = ['suicide', 'kill myself', 'end my life', 'want to die', 'self harm'];
      const suicideRisk = suicideKeywords.some(keyword => 
        content.toLowerCase().includes(keyword.toLowerCase())
      );

      let aiResult: any = null;

      // Use OpenAI for detailed moderation
      if (type === 'text') {
        const response = await openai.chat.completions.create({
          model: DEFAULT_MODEL_STR,
          messages: [
            {
              role: "system",
              content: `You are a content moderation AI for an anonymous social media platform focused on mental health support. 
                       Analyze content for: harassment, hate speech, violence, spam, inappropriate content, suicide threats, 
                       self-harm, doxxing, phone numbers, and harmful content.
                       
                       Respond with JSON: {
                         "blocked": boolean,
                         "reason": string,
                         "severity": "low|medium|high|critical",
                         "categories": string[],
                         "suicide_risk": boolean
                       }`
            },
            {
              role: "user",
              content: content
            }
          ],
          response_format: { type: "json_object" },
        });

        aiResult = JSON.parse(response.choices[0].message.content || '{}');
      }

      // Determine if content should be blocked
      const isBlocked = phoneNumberDetected || 
                       containsHarmfulKeywords || 
                       aiResult?.blocked || 
                       suicideRisk;

      let reason = '';
      let severity: 'low' | 'medium' | 'high' | 'critical' = 'low';
      let categories: string[] = [];

      if (phoneNumberDetected) {
        reason = 'Phone number detected - potential doxxing';
        severity = 'high';
        categories.push('doxxing');
      }

      if (suicideRisk) {
        reason = 'Suicide risk detected';
        severity = 'critical';
        categories.push('suicide_threat');
      }

      if (aiResult) {
        reason = aiResult.reason || reason;
        severity = aiResult.severity || severity;
        categories = [...categories, ...(aiResult.categories || [])];
      }

      return {
        isBlocked,
        reason,
        severity,
        categories: [...new Set(categories)],
        suicideRisk,
        phoneNumberDetected,
      };

    } catch (error) {
      console.error('AI Moderation error:', error);
      
      // Fallback to basic filtering if AI fails
      const phoneNumberDetected = phoneRegex.test(content);
      const containsHarmfulKeywords = harmfulKeywords.some(keyword => 
        content.toLowerCase().includes(keyword.toLowerCase())
      );
      const suicideRisk = ['suicide', 'kill myself', 'end my life'].some(keyword => 
        content.toLowerCase().includes(keyword.toLowerCase())
      );

      return {
        isBlocked: phoneNumberDetected || containsHarmfulKeywords || suicideRisk,
        reason: 'Content flagged by safety filters',
        severity: suicideRisk ? 'critical' : 'medium',
        categories: [],
        suicideRisk,
        phoneNumberDetected,
      };
    }
  }

  async generateChatResponse(messages: any[], userId: string): Promise<ChatResponse> {
    try {
      // Check if user needs immediate intervention
      const lastMessage = messages[messages.length - 1]?.content || '';
      const moderationResult = await this.moderateContent(lastMessage);

      if (moderationResult.suicideRisk) {
        return {
          message: `I'm really concerned about what you've shared. Your life has value and there are people who want to help. Please reach out to:

🆘 **National Suicide Prevention Lifeline: 988**
🆘 **Crisis Text Line: Text HOME to 741741**

You don't have to go through this alone. Would you like to talk about what's making you feel this way? I'm here to listen.`,
          requiresIntervention: true,
          supportResources: [
            'National Suicide Prevention Lifeline: 988',
            'Crisis Text Line: Text HOME to 741741',
            'International Association for Suicide Prevention: https://www.iasp.info/resources/Crisis_Centres/',
          ],
        };
      }

      // Try Anthropic API first
      try {
        const response = await anthropic.messages.create({
          model: DEFAULT_ANTHROPIC_MODEL,
          max_tokens: 1024,
          system: `You are a compassionate AI companion for users on an anonymous mental health support platform. 
                  Your role is to:
                  - Listen with empathy and without judgment
                  - Provide gentle emotional support
                  - Encourage users to seek professional help when appropriate
                  - Never provide medical advice or diagnose
                  - Be supportive but maintain boundaries
                  - If someone expresses suicidal thoughts, immediately direct them to crisis resources
                  
                  Keep responses warm, understanding, and encouraging. Focus on validation and coping strategies.`,
          messages: messages.map(msg => ({
            role: msg.role === 'user' ? 'user' : 'assistant',
            content: msg.content,
          })),
        });

        return {
          message: response.content[0].text,
          requiresIntervention: false,
        };
      } catch (apiError) {
        console.error('Anthropic API error:', apiError);
        // Fall through to fallback responses
      }

    } catch (error) {
      console.error('AI Chat error:', error);
    }

    // Fallback responses when APIs are unavailable
    return this.generateFallbackResponse(messages);
  }

  private generateFallbackResponse(messages: any[]): ChatResponse {
    const lastMessage = messages[messages.length - 1]?.content?.toLowerCase() || '';
    
    // Pattern-based responses
    if (lastMessage.includes('sad') || lastMessage.includes('depressed')) {
      return {
        message: "I hear that you're feeling sad. That's a valid emotion, and it's okay to feel this way. Sometimes talking about what's making you sad can help. What's been weighing on your mind lately?",
        requiresIntervention: false,
      };
    }
    
    if (lastMessage.includes('anxious') || lastMessage.includes('worry') || lastMessage.includes('stressed')) {
      return {
        message: "Anxiety can feel overwhelming. You're brave for reaching out. Try taking a few deep breaths with me - in for 4 counts, hold for 4, out for 4. What's causing you to feel anxious right now?",
        requiresIntervention: false,
      };
    }
    
    if (lastMessage.includes('lonely') || lastMessage.includes('alone')) {
      return {
        message: "Feeling lonely is painful, but you're not alone in feeling this way. Many people experience loneliness, and it doesn't reflect your worth. I'm here with you right now. What would help you feel more connected?",
        requiresIntervention: false,
      };
    }
    
    if (lastMessage.includes('thank') || lastMessage.includes('help')) {
      return {
        message: "You're very welcome. I'm glad I could be here for you. Remember, reaching out for support shows real strength. How are you feeling now?",
        requiresIntervention: false,
      };
    }
    
    // Default supportive response
    const supportiveResponses = [
      "I'm here to listen. Your feelings are valid, and you don't have to go through this alone. What's on your mind today?",
      "Thank you for sharing with me. It takes courage to open up. How can I best support you right now?",
      "I hear you, and I want you to know that your experiences matter. Would you like to tell me more about what you're going through?",
      "You've taken a positive step by reaching out. I'm here to listen without judgment. What would be most helpful for you to talk about?",
    ];
    
    const randomIndex = Math.floor(Math.random() * supportiveResponses.length);
    
    return {
      message: supportiveResponses[randomIndex],
      requiresIntervention: false,
    };
  }
}

export const aiModerationService = new AIModerationService();
