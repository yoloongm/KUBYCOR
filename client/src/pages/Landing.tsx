import { useState, useEffect } from "react";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { TermsModal } from "@/components/legal/TermsModal";
import { PrivacyModal } from "@/components/legal/PrivacyModal";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { 
  BookOpen, 
  Shield, 
  Users, 
  MessageCircle, 
  Heart, 
  Bot,
  Lock,
  Eye,
  Trash2 
} from "lucide-react";

export default function Landing() {
  const { user, isAuthenticated, isLoading } = useAuth();
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const { toast } = useToast();

  const acceptLegalMutation = useMutation({
    mutationFn: async (type: 'terms' | 'privacy') => {
      return await apiRequest("POST", "/api/auth/accept-legal", { type });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Legal document accepted. Welcome to Dear Diary!",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to accept legal document",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if (isAuthenticated && user?.requiresLegalAcceptance) {
      if (!user.hasAcceptedTerms) {
        setShowTermsModal(true);
      } else if (!user.hasAcceptedPrivacy) {
        setShowPrivacyModal(true);
      }
    }
  }, [isAuthenticated, user]);

  const handleTermsAccept = () => {
    setAcceptedTerms(true);
    setShowTermsModal(false);
    acceptLegalMutation.mutate('terms');
    
    if (!user?.hasAcceptedPrivacy && !acceptedPrivacy) {
      setShowPrivacyModal(true);
    }
  };

  const handlePrivacyAccept = () => {
    setAcceptedPrivacy(true);
    setShowPrivacyModal(false);
    acceptLegalMutation.mutate('privacy');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary/5 to-accent/5" data-testid="page-landing">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-background/95 backdrop-blur-sm border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center">
            {/* Logo */}
            <div className="flex items-center justify-center space-x-3 mb-8">
              <div className="w-16 h-16 bg-primary rounded-2xl flex items-center justify-center">
                <BookOpen className="h-8 w-8 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-4xl font-bold text-foreground" data-testid="text-hero-title">
                  Dear Diary
                </h1>
                <p className="text-lg text-muted-foreground">Anonymous Social Platform</p>
              </div>
            </div>

            {/* Hero Content */}
            <div className="max-w-3xl mx-auto mb-12">
              <h2 className="text-3xl md:text-5xl font-bold text-foreground mb-6 leading-tight">
                Share Your Story <br />
                <span className="text-primary">Completely Anonymous</span>
              </h2>
              <p className="text-xl text-muted-foreground mb-8 leading-relaxed">
                A safe space to share your thoughts, experiences, and connect with others 
                while maintaining complete anonymity. Your privacy is our priority.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <Button
                  onClick={() => window.location.href = "/api/login"}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 px-8 py-3 text-lg"
                  data-testid="button-get-started"
                >
                  Get Started
                </Button>
                <Button
                  variant="outline"
                  onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
                  className="px-8 py-3 text-lg"
                  data-testid="button-learn-more"
                >
                  Learn More
                </Button>
              </div>
            </div>

            {/* Trust Badges */}
            <div className="flex flex-wrap justify-center gap-4 text-sm text-muted-foreground">
              <div className="flex items-center space-x-2">
                <Shield className="h-4 w-4 text-accent" />
                <span>100% Anonymous</span>
              </div>
              <div className="flex items-center space-x-2">
                <Lock className="h-4 w-4 text-success" />
                <span>Privacy Protected</span>
              </div>
              <div className="flex items-center space-x-2">
                <Trash2 className="h-4 w-4 text-warning" />
                <span>Auto-Delete in 7 Days</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-foreground mb-4">
              Why Choose Dear Diary?
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              We've built the safest anonymous platform with powerful features 
              to support mental health and community building.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Anonymous Posting */}
            <Card className="hover:shadow-lg transition-shadow">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Eye className="h-6 w-6 text-primary" />
                </div>
                <h3 className="text-xl font-semibold text-card-foreground mb-3">
                  Completely Anonymous
                </h3>
                <p className="text-muted-foreground">
                  Share text, photos, and voice messages without revealing your identity. 
                  No personal data is ever linked to your posts.
                </p>
              </CardContent>
            </Card>

            {/* AI Moderation */}
            <Card className="hover:shadow-lg transition-shadow">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-accent/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Shield className="h-6 w-6 text-accent" />
                </div>
                <h3 className="text-xl font-semibold text-card-foreground mb-3">
                  AI-Powered Safety
                </h3>
                <p className="text-muted-foreground">
                  Advanced AI moderation blocks harmful content while providing 
                  crisis support and mental health resources when needed.
                </p>
              </CardContent>
            </Card>

            {/* Communities */}
            <Card className="hover:shadow-lg transition-shadow">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-success/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Users className="h-6 w-6 text-success" />
                </div>
                <h3 className="text-xl font-semibold text-card-foreground mb-3">
                  Supportive Communities
                </h3>
                <p className="text-muted-foreground">
                  Join topic-specific communities for mental health, confessions, 
                  support, and more. Connect with others who understand.
                </p>
              </CardContent>
            </Card>

            {/* AI Companion */}
            <Card className="hover:shadow-lg transition-shadow">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-secondary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Bot className="h-6 w-6 text-secondary" />
                </div>
                <h3 className="text-xl font-semibold text-card-foreground mb-3">
                  AI Companion
                </h3>
                <p className="text-muted-foreground">
                  Chat privately with our AI companion for emotional support 
                  and guidance. Available 24/7 when you need someone to listen.
                </p>
              </CardContent>
            </Card>

            {/* Voting System */}
            <Card className="hover:shadow-lg transition-shadow">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-warning/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Heart className="h-6 w-6 text-warning" />
                </div>
                <h3 className="text-xl font-semibold text-card-foreground mb-3">
                  Community Driven
                </h3>
                <p className="text-muted-foreground">
                  Upvote helpful content, engage through comments, and help 
                  create a supportive environment for everyone.
                </p>
              </CardContent>
            </Card>

            {/* Auto-Delete */}
            <Card className="hover:shadow-lg transition-shadow">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-destructive/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                  <Trash2 className="h-6 w-6 text-destructive" />
                </div>
                <h3 className="text-xl font-semibold text-card-foreground mb-3">
                  Privacy by Design
                </h3>
                <p className="text-muted-foreground">
                  All posts automatically delete after 7 days. Your privacy is 
                  protected with zero data retention beyond necessity.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Safety Section */}
      <section className="py-16 bg-muted/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <Card className="bg-warning/10 border-warning">
              <CardContent className="p-8">
                <div className="flex items-start space-x-4">
                  <Heart className="h-8 w-8 text-warning mt-1 flex-shrink-0" />
                  <div>
                    <h3 className="text-2xl font-bold text-card-foreground mb-4">
                      Mental Health Support
                    </h3>
                    <p className="text-muted-foreground mb-4 leading-relaxed">
                      If you're struggling with thoughts of self-harm or suicide, please know 
                      that help is available. You don't have to face this alone.
                    </p>
                    <div className="flex flex-wrap gap-4">
                      <Badge variant="outline" className="text-base px-4 py-2">
                        <a href="tel:988" className="flex items-center space-x-2">
                          <span>🆘</span>
                          <span>National Suicide Prevention Lifeline: 988</span>
                        </a>
                      </Badge>
                      <Badge variant="outline" className="text-base px-4 py-2">
                        <span>📱 Crisis Text Line: Text HOME to 741741</span>
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-card border-t border-border py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-4">
            <p className="text-sm text-muted-foreground max-w-2xl mx-auto">
              <strong>Disclaimer:</strong> Dear Diary is not liable for user issues or mental 
              health crises. This platform is not a substitute for professional mental health care. 
              In emergencies, please contact trusted contacts or call 988.
            </p>
            <div className="flex justify-center space-x-6 text-sm text-muted-foreground">
              <button
                onClick={() => setShowPrivacyModal(true)}
                className="hover:text-primary transition-colors"
                data-testid="link-privacy-policy"
              >
                Privacy Policy
              </button>
              <button
                onClick={() => setShowTermsModal(true)}
                className="hover:text-primary transition-colors"
                data-testid="link-terms-of-service"
              >
                Terms of Service
              </button>
            </div>
          </div>
        </div>
      </footer>

      {/* Legal Modals */}
      <TermsModal
        open={showTermsModal}
        onAccept={handleTermsAccept}
      />
      
      <PrivacyModal
        open={showPrivacyModal}
        onAccept={handlePrivacyAccept}
      />
    </div>
  );
}
