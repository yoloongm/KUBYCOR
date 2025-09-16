import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "wouter";
import { Bot, Users, TrendingUp } from "lucide-react";
import { AiCompanion } from "@/components/chat/AiCompanion";
import { useState } from "react";

export function Sidebar() {
  const { user } = useAuth();
  const [showAiChat, setShowAiChat] = useState(false);

  const { data: communities = [] } = useQuery({
    queryKey: ["/api/communities"],
  });

  const { data: userStats = {} } = useQuery({
    queryKey: ["/api/user/stats"],
    retry: false,
  });

  return (
    <aside className="space-y-6">
      {/* User Quick Info */}
      <Card className="shadow-sm" data-testid="card-user-info">
        <CardContent className="p-4">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center">
              <Users className="h-6 w-6 text-primary-foreground" />
            </div>
            <div>
              <h3 className="font-semibold text-card-foreground">Welcome!</h3>
              <p className="text-sm text-muted-foreground" data-testid="text-username">
                {user?.firstName || "Anonymous User"}
              </p>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Posts</span>
              <span className="text-card-foreground font-medium" data-testid="text-user-posts">
                {userStats.posts || 0}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Karma</span>
              <span className="text-success font-medium" data-testid="text-user-karma">
                +{userStats.karma || 0}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Popular Communities */}
      <Card className="shadow-sm" data-testid="card-communities">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center space-x-2">
            <TrendingUp className="h-4 w-4" />
            <span>Popular Communities</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="space-y-3">
            {communities.slice(0, 5).map((community: any) => (
              <Link
                key={community.id}
                href={`/community/${community.id}`}
                className="flex items-center justify-between hover:bg-muted/50 p-2 rounded-lg transition-colors"
                data-testid={`link-community-${community.id}`}
              >
                <div className="flex items-center space-x-2">
                  <div className="w-6 h-6 bg-accent rounded-full"></div>
                  <span className="text-sm font-medium text-card-foreground">
                    {community.name}
                  </span>
                </div>
                <span className="text-xs text-muted-foreground">
                  {community.memberCount || 0}
                </span>
              </Link>
            ))}
          </div>
          <Button variant="link" className="w-full mt-4 text-primary p-0">
            <Link href="/communities" data-testid="link-all-communities">
              View All Communities
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* AI Companion */}
      <Card className="shadow-sm" data-testid="card-ai-companion">
        <CardContent className="p-4">
          <div className="flex items-center space-x-2 mb-3">
            <Bot className="h-5 w-5 text-accent" />
            <h3 className="font-semibold text-card-foreground">AI Companion</h3>
          </div>
          <p className="text-sm text-muted-foreground mb-3">
            Need someone to talk to? Our AI is here to listen.
          </p>
          <Button
            onClick={() => setShowAiChat(true)}
            className="w-full bg-accent text-accent-foreground hover:bg-accent/90"
            data-testid="button-start-chat"
          >
            Start Chat
          </Button>
        </CardContent>
      </Card>

      {/* AI Chat Modal */}
      <AiCompanion open={showAiChat} onClose={() => setShowAiChat(false)} />
    </aside>
  );
}
