import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";

interface PrivacyModalProps {
  open: boolean;
  onAccept: () => void;
}

export function PrivacyModal({ open, onAccept }: PrivacyModalProps) {
  return (
    <Dialog open={open}>
      <DialogContent className="max-w-4xl max-h-[80vh]" data-testid="modal-privacy">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">Privacy Policy</DialogTitle>
        </DialogHeader>
        
        <ScrollArea className="h-[60vh] pr-4">
          <div className="space-y-6 text-sm text-muted-foreground">
            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">1. Information We Collect</h3>
              <p className="mb-3">
                Dear Diary is designed with privacy as our core principle. We collect minimal information necessary 
                for platform operation:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong>Account Information:</strong> Email address for authentication only</li>
                <li><strong>Anonymous Posts:</strong> Text, images, and voice messages (no identifying data linked)</li>
                <li><strong>Usage Data:</strong> Basic analytics for platform improvement (anonymized)</li>
                <li><strong>AI Chat Data:</strong> Conversation history for continuity (automatically deleted)</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">2. What We Don't Collect</h3>
              <p className="mb-3">We explicitly do NOT collect:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Real names or identifying information</li>
                <li>Location data or IP address tracking</li>
                <li>Social media profiles or contacts</li>
                <li>Browsing history or external activity</li>
                <li>Device fingerprinting or tracking cookies</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">3. Anonymity Protection</h3>
              <p>
                All posts are completely anonymous. We use advanced technical measures to ensure that posts cannot 
                be traced back to individual users. No identifying information is stored with your content. Even 
                administrators cannot see who posted what content.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">4. Data Retention</h3>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong>Posts:</strong> Automatically deleted after 7 days</li>
                <li><strong>AI Chat Sessions:</strong> Deleted when you close the chat</li>
                <li><strong>Account Data:</strong> Retained only while account is active</li>
                <li><strong>Moderation Logs:</strong> Kept for 30 days for safety purposes</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">5. AI and Content Moderation</h3>
              <p>
                We use AI services (OpenAI and Anthropic) to moderate content and provide chat support. These services 
                process content but do not receive identifying information. All AI processing is done with anonymized 
                data and is subject to strict data protection agreements.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">6. Safety and Crisis Intervention</h3>
              <p>
                When our AI detects suicide risk or self-harm content, we may:
              </p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Provide immediate crisis resources and support information</li>
                <li>Flag content for priority review (still anonymous)</li>
                <li>Connect users with professional crisis intervention services</li>
              </ul>
              <p className="mt-3">
                This is done to protect user safety while maintaining anonymity.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">7. Legal Compliance</h3>
              <p>
                We may disclose information only when required by law enforcement with valid legal orders, and only 
                to the extent necessary. We will challenge overly broad requests and notify users when legally permitted.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">8. Third-Party Services</h3>
              <p className="mb-3">We use minimal third-party services:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li><strong>Authentication:</strong> Replit Auth for secure login</li>
                <li><strong>AI Services:</strong> OpenAI and Anthropic for moderation and chat</li>
                <li><strong>Hosting:</strong> Secure cloud infrastructure</li>
              </ul>
              <p className="mt-3">
                All third-party services are bound by strict privacy agreements and cannot access identifying data.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">9. User Rights</h3>
              <p className="mb-3">You have the right to:</p>
              <ul className="list-disc list-inside space-y-2 ml-4">
                <li>Delete your account at any time</li>
                <li>Request information about data we have (minimal)</li>
                <li>Report privacy concerns through our reporting system</li>
                <li>Use the platform completely anonymously</li>
              </ul>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">10. Security Measures</h3>
              <p>
                We implement industry-standard security measures including encryption, secure authentication, 
                regular security audits, and strict access controls. Our infrastructure is designed with privacy 
                by design principles.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">11. International Users</h3>
              <p>
                Dear Diary is accessible globally. We comply with major privacy regulations including GDPR, CCPA, 
                and other applicable data protection laws.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">12. Children's Privacy</h3>
              <p>
                Users under 13 are not permitted. For users 13-17, we provide additional privacy protections and 
                require parental guidance for mental health resources.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">13. Policy Updates</h3>
              <p>
                We will notify users of any privacy policy changes and require acceptance of significant updates. 
                Your continued use constitutes acceptance of minor updates.
              </p>
            </section>

            <section>
              <h3 className="text-lg font-semibold text-foreground mb-3">14. Contact Information</h3>
              <p>
                For privacy concerns or questions, please contact us through the platform's reporting system or 
                admin panel.
              </p>
            </section>
          </div>
        </ScrollArea>

        <div className="flex justify-end pt-4">
          <Button 
            onClick={onAccept} 
            className="bg-primary text-primary-foreground hover:bg-primary/90"
            data-testid="button-accept-privacy"
          >
            I Accept the Privacy Policy
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
