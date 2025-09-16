import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

interface TermsModalProps {
  open: boolean;
  onAccept: () => void;
}

export function TermsModal({ open, onAccept }: TermsModalProps) {
  return (
    <Dialog open={open}>
      <DialogContent className="max-w-4xl max-h-[80vh]" data-testid="modal-terms">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">Terms of Service</DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="h-[60vh] pr-4">
          <div className="space-y-6 text-sm text-muted-foreground">
            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">1. Acceptance of Terms</h3>
              <p>
                By accessing and using Dear Diary ("the Platform"), you accept and agree to be bound by the terms 
                and provision of this agreement. These Terms of Service govern your use of our anonymous social 
                media platform designed for mental health support and community building.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">2. Platform Purpose</h3>
              <p>
                Dear Diary is an anonymous social media platform where users can share stories, voice messages, 
                and photos while maintaining complete anonymity. The platform is designed to provide a safe space 
                for discussing sensitive topics, mental health, and personal experiences.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">3. User Responsibilities</h3>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>You must be at least 13 years old to use this platform</li>
                <li>You agree to use the platform responsibly and respectfully</li>
                <li>You will not share personal information that could identify yourself or others</li>
                <li>You will not post content that violates our community guidelines</li>
                <li>You understand that all posts are anonymous but may be moderated for safety</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">4. Prohibited Content</h3>
              <p className="mb-3">The following types of content are strictly prohibited:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Harassment, bullying, or threatening behavior</li>
                <li>Hate speech, discrimination, or violence</li>
                <li>Spam or repetitive content</li>
                <li>Inappropriate or sexual content</li>
                <li>Content promoting self-harm or suicide (we provide support resources instead)</li>
                <li>Personal information including phone numbers, addresses, or full names</li>
                <li>Illegal activities or content</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">5. Moderation and Safety</h3>
              <p>
                We employ AI-powered content moderation to ensure user safety. Content that violates our guidelines 
                may be automatically blocked or flagged for review. Users expressing thoughts of self-harm or suicide 
                will receive immediate support resources and intervention when appropriate.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">6. Data and Privacy</h3>
              <p>
                While posts are anonymous, we collect minimal data necessary for platform operation. All content is 
                automatically deleted after 7 days. We never store identifying information with your posts. Please 
                review our Privacy Policy for detailed information about data handling.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">7. AI Chat Companion</h3>
              <p>
                Our AI chat companion is provided for emotional support and conversation. It is not a replacement 
                for professional mental health services. The AI may flag concerning content and provide crisis 
                resources when appropriate.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">8. Account Suspension and Bans</h3>
              <p>
                Users who violate these terms may face temporary suspension (1 minute to 1 month) or permanent bans. 
                Repeated violations, doxxing, or severe harassment will result in immediate permanent bans.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">9. Limitation of Liability</h3>
              <p className="text-warning font-semibold">
                IMPORTANT: Dear Diary is not liable for user issues, mental health crises, or harmful content. 
                This platform is not a substitute for professional mental health care. In emergencies, please 
                contact trusted contacts or call the National Suicide Prevention Lifeline at 988.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">10. Changes to Terms</h3>
              <p>
                We reserve the right to modify these terms at any time. Users will be notified of significant 
                changes and required to accept updated terms to continue using the platform.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">11. Contact and Support</h3>
              <p>
                For questions about these terms or platform support, please use our reporting system or contact 
                our admin team through the platform.
              </p>
            </section>
          </div>
        </ScrollArea>

        <div className="flex justify-end pt-4">
          <Button 
            onClick={onAccept} 
            className="bg-primary text-primary-foreground hover:bg-primary/90"
            data-testid="button-accept-terms"
          >
            I Accept the Terms of Service
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
