import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/layout/Header";
import { PostCard } from "@/components/posts/PostCard";
import { CreatePostModal } from "@/components/posts/CreatePostModal";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { Link } from "wouter";
import { 
  ArrowLeft, 
  Users, 
  MessageCircle, 
  Plus, 
  TrendingUp,
  Calendar 
} from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function Community() {
  const { id } = useParams();
  const [showCreateModal, setShowCreateModal] = useState(false);

  const { data: community, isLoading: communityLoading } = useQuery({
    queryKey: ["/api/communities", id],
    queryFn: async () => {
      const response = await fetch(`/api/communities/${id}`);
      if (!response.ok) throw new Error("Failed to fetch community");
      return response.json();
    },
    enabled: !!id,
  });

  const { data: posts = [], isLoading: postsLoading } = useQuery({
    queryKey: ["/api/posts", id],
    queryFn: async () => {
      const response = await fetch(`/api/posts?community=${id}`);
      if (!response.ok) throw new Error("Failed to fetch posts");
      return response.json();
    },
    enabled: !!id,
  });

  if (communityLoading) {
    return (
      <div className="min-h-screen bg-background" data-testid="page-community-loading">
        <Header />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="animate-pulse">
            <div className="h-8 bg-muted rounded w-32 mb-6"></div>
            <div className="h-64 bg-muted rounded mb-6"></div>
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-48 bg-muted rounded"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!community) {
    return (
      <div className="min-h-screen bg-background" data-testid="page-community-not-found">
        <Header />
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Card>
            <CardContent className="p-8 text-center">
              <h2 className="text-2xl font-bold text-card-foreground mb-4">
                Community Not Found
              </h2>
              <p className="text-muted-foreground mb-6">
                The community you're looking for doesn't exist or has been removed.
              </p>
              <Link href="/">
                <Button className="bg-primary text-primary-foreground hover:bg-primary/90">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Home
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" data-testid="page-community">
      <Header />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Back Navigation */}
        <div className="mb-6">
          <Link href="/">
            <Button variant="ghost" className="text-muted-foreground hover:text-foreground">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Home
            </Button>
          </Link>
        </div>

        {/* Community Header */}
        <Card className="mb-8" data-testid="card-community-info">
          <CardHeader>
            {community.bannerUrl && (
              <div className="w-full h-32 bg-muted rounded-lg mb-4 overflow-hidden">
                <img
                  src={community.bannerUrl}
                  alt={`${community.name} banner`}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-3 mb-3">
                  <CardTitle className="text-2xl font-bold" data-testid="text-community-name">
                    {community.name}
                  </CardTitle>
                  <Badge variant="secondary">
                    <Users className="h-3 w-3 mr-1" />
                    {community.memberCount || 0} members
                  </Badge>
                </div>
                
                {community.description && (
                  <p className="text-muted-foreground leading-relaxed mb-4" data-testid="text-community-description">
                    {community.description}
                  </p>
                )}

                <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                  <div className="flex items-center space-x-1">
                    <Calendar className="h-4 w-4" />
                    <span>
                      Created {formatDistanceToNow(new Date(community.createdAt), { addSuffix: true })}
                    </span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <MessageCircle className="h-4 w-4" />
                    <span>{posts.length} posts</span>
                  </div>
                </div>
              </div>

              <Button
                onClick={() => setShowCreateModal(true)}
                className="bg-primary text-primary-foreground hover:bg-primary/90"
                data-testid="button-create-community-post"
              >
                <Plus className="h-4 w-4 mr-2" />
                Create Post
              </Button>
            </div>
          </CardHeader>
        </Card>

        {/* Community Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <Users className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-sm text-muted-foreground">Members</p>
                  <p className="text-lg font-semibold" data-testid="stat-community-members">
                    {community.memberCount || 0}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <MessageCircle className="h-5 w-5 text-accent" />
                <div>
                  <p className="text-sm text-muted-foreground">Posts</p>
                  <p className="text-lg font-semibold" data-testid="stat-community-posts">
                    {posts.length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <TrendingUp className="h-5 w-5 text-success" />
                <div>
                  <p className="text-sm text-muted-foreground">Activity</p>
                  <p className="text-lg font-semibold text-success">
                    Active
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Posts Feed */}
        <div className="space-y-6" data-testid="community-posts-feed">
          {postsLoading ? (
            <div className="space-y-6">
              {[...Array(3)].map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardContent className="p-4">
                    <div className="flex items-center space-x-3 mb-4">
                      <div className="w-8 h-8 bg-muted rounded-full"></div>
                      <div className="flex-1">
                        <div className="h-4 bg-muted rounded w-32 mb-2"></div>
                        <div className="h-3 bg-muted rounded w-24"></div>
                      </div>
                    </div>
                    <div className="space-y-2 mb-4">
                      <div className="h-4 bg-muted rounded w-3/4"></div>
                      <div className="h-4 bg-muted rounded w-full"></div>
                      <div className="h-4 bg-muted rounded w-2/3"></div>
                    </div>
                    <div className="flex space-x-4">
                      <div className="h-8 bg-muted rounded w-16"></div>
                      <div className="h-8 bg-muted rounded w-20"></div>
                      <div className="h-8 bg-muted rounded w-16"></div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : posts.length === 0 ? (
            <Card className="text-center py-12">
              <CardContent>
                <div className="text-muted-foreground">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <MessageCircle className="h-8 w-8" />
                  </div>
                  <h3 className="text-lg font-semibold mb-2">No Posts Yet</h3>
                  <p className="text-sm mb-4">
                    Be the first to share something in {community.name}!
                  </p>
                  <Button
                    onClick={() => setShowCreateModal(true)}
                    className="bg-primary text-primary-foreground hover:bg-primary/90"
                  >
                    Create First Post
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            posts.map((post: any) => (
              <PostCard key={post.id} post={post} />
            ))
          )}
        </div>

        {/* Load More */}
        {posts.length > 0 && (
          <div className="flex justify-center py-6">
            <Button
              variant="outline"
              className="px-8"
              data-testid="button-load-more-community-posts"
            >
              Load More Posts
            </Button>
          </div>
        )}
      </div>

      {/* Floating Action Button */}
      <Button
        onClick={() => setShowCreateModal(true)}
        className="floating-btn w-14 h-14 bg-primary text-primary-foreground rounded-full shadow-lg hover:shadow-xl"
        data-testid="button-floating-create-community-post"
      >
        <Plus className="h-6 w-6" />
      </Button>

      {/* Create Post Modal */}
      <CreatePostModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
      />
    </div>
  );
}
