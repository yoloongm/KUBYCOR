export class ContentFilterService {
  private phoneRegex = /(\+?1[-.\s]?)?\(?([0-9]{3})\)?[-.\s]?([0-9]{3})[-.\s]?([0-9]{4})/g;
  private emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  
  private slurs = [
    // Racial slurs
    'nigger', 'nigga', 'spic', 'wetback', 'chink', 'gook', 'kike', 'towelhead',
    // Homophobic slurs  
    'faggot', 'fag', 'dyke', 'tranny',
    // General offensive terms
    'retard', 'retarded', 'mongoloid'
  ];

  private suicideKeywords = [
    'kill myself', 'suicide', 'end my life', 'want to die', 'self harm',
    'cutting myself', 'overdose', 'hang myself', 'jump off', 'slit my wrists'
  ];

  detectPhoneNumbers(text: string): string[] {
    const matches = text.match(this.phoneRegex);
    return matches || [];
  }

  detectEmails(text: string): string[] {
    const matches = text.match(this.emailRegex);
    return matches || [];
  }

  containsSlurs(text: string): boolean {
    const lowerText = text.toLowerCase();
    return this.slurs.some(slur => lowerText.includes(slur));
  }

  detectSuicideRisk(text: string): boolean {
    const lowerText = text.toLowerCase();
    return this.suicideKeywords.some(keyword => lowerText.includes(keyword));
  }

  filterContent(text: string): {
    isBlocked: boolean;
    reasons: string[];
    severity: 'low' | 'medium' | 'high' | 'critical';
    filteredText?: string;
  } {
    const reasons: string[] = [];
    let severity: 'low' | 'medium' | 'high' | 'critical' = 'low';
    let isBlocked = false;

    // Check for phone numbers
    const phoneNumbers = this.detectPhoneNumbers(text);
    if (phoneNumbers.length > 0) {
      reasons.push('Contains phone number(s)');
      severity = 'high';
      isBlocked = true;
    }

    // Check for emails
    const emails = this.detectEmails(text);
    if (emails.length > 0) {
      reasons.push('Contains email address(es)');
      severity = 'medium';
    }

    // Check for slurs
    if (this.containsSlurs(text)) {
      reasons.push('Contains offensive language');
      severity = 'high';
      isBlocked = true;
    }

    // Check for suicide risk
    if (this.detectSuicideRisk(text)) {
      reasons.push('Contains suicide-related content');
      severity = 'critical';
      // Don't block but flag for intervention
    }

    return {
      isBlocked,
      reasons,
      severity,
      filteredText: isBlocked ? '[Content Removed]' : text,
    };
  }

  cleanContent(text: string): string {
    let cleaned = text;
    
    // Remove phone numbers
    cleaned = cleaned.replace(this.phoneRegex, '[PHONE REMOVED]');
    
    // Remove emails
    cleaned = cleaned.replace(this.emailRegex, '[EMAIL REMOVED]');
    
    // Replace slurs with asterisks
    this.slurs.forEach(slur => {
      const regex = new RegExp(slur, 'gi');
      cleaned = cleaned.replace(regex, '*'.repeat(slur.length));
    });

    return cleaned;
  }
}

export const contentFilterService = new ContentFilterService();
