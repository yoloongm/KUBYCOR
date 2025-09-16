import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { Header } from "@/components/layout/Header";
import { Sidebar } from "@/components/layout/Sidebar";
import { PostCard } from "@/components/posts/PostCard";
import { CreatePostModal } from "@/components/posts/CreatePostModal";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/hooks/useAuth";
import { Plus, Heart, Phone, AlertTriangle } from "lucide-react";

export default function Home() {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedCommunity, setSelectedCommunity] = useState("");
  const { user } = useAuth();

  const { data: posts = [], isLoading: postsLoading } = useQuery({
    queryKey: ["/api/posts", selectedCommunity],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (selectedCommunity) {
        params.append("community", selectedCommunity);
      }
      const response = await fetch(`/api/posts?${params}`);
      if (!response.ok) throw new Error("Failed to fetch posts");
      return response.json();
    },
  });

  const { data: communities = [] } = useQuery({
    queryKey: ["/api/communities"],
  });

  return (
    <div className="min-h-screen bg-background theme-transition" data-testid="page-home">
      <Header />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar */}
          <div className="lg:col-span-1">
            <Sidebar />
          </div>

          {/* Main Feed */}
          <main className="lg:col-span-3 space-y-6">
            {/* Create Post Card */}
            <Card className="shadow-sm" data-testid="card-create-post">
              <CardContent className="p-4">
                <div className="flex items-center space-x-3 mb-4">
                  <div className="w-10 h-10 bg-muted rounded-full flex items-center justify-center">
                    <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center">
                      <span className="text-xs text-primary-foreground font-bold">A</span>
                    </div>
                  </div>
                  <Button
                    onClick={() => setShowCreateModal(true)}
                    variant="outline"
                    className="flex-1 justify-start bg-muted hover:bg-muted/80 text-muted-foreground"
                    data-testid="button-create-post-prompt"
                  >
                    Share your thoughts anonymously...
                  </Button>
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex space-x-4">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowCreateModal(true)}
                      className="text-muted-foreground hover:text-primary"
                      data-testid="button-add-photo"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Photo
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setShowCreateModal(true)}
                      className="text-muted-foreground hover:text-accent"
                      data-testid="button-add-voice"
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Voice
                    </Button>
                  </div>

                  {/* Community Filter */}
                  <div className="flex items-center space-x-2">
                    <select
                      value={selectedCommunity}
                      onChange={(e) => setSelectedCommunity(e.target.value)}
                      className="text-sm bg-background border border-border rounded px-2 py-1"
                      data-testid="select-community-filter"
                    >
                      <option value="">All Communities</option>
                      {communities
                        .filter((community: any) => community.id && community.id !== "")
                        .map((community: any) => (
                          <option key={community.id} value={community.id}>
                            {community.name}
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Posts Feed */}
            <div className="space-y-6" data-testid="posts-feed">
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
                        <Plus className="h-8 w-8" />
                      </div>
                      <h3 className="text-lg font-semibold mb-2">No Posts Yet</h3>
                      <p className="text-sm mb-4">
                        Be the first to share something in {selectedCommunity ? "this community" : "the main hub"}!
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
                  data-testid="button-load-more"
                >
                  Load More Posts
                </Button>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Floating Action Button */}
      <Button
        onClick={() => setShowCreateModal(true)}
        className="floating-btn w-14 h-14 bg-primary text-primary-foreground rounded-full shadow-lg hover:shadow-xl"
        data-testid="button-floating-create"
      >
        <Plus className="h-6 w-6" />
      </Button>

      {/* Suicide Prevention Footer */}
      <footer className="mt-16 bg-muted/30 border-t border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Card className="bg-warning/10 border-warning">
            <CardContent className="p-4">
              <div className="flex items-center space-x-3">
                <Heart className="h-6 w-6 text-warning flex-shrink-0" />
                <div>
                  <h3 className="font-semibold text-card-foreground mb-1">Need Support?</h3>
                  <p className="text-sm text-muted-foreground">
                    If you're struggling, please reach out. National Suicide Prevention Lifeline:{" "}
                    <a
                      href="tel:988"
                      className="text-primary font-medium hover:underline"
                      data-testid="link-crisis-hotline"
                    >
                      988
                    </a>
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="text-center mt-4 space-y-2">
            <p className="text-xs text-muted-foreground">
              Disclaimer: Dear Diary is not liable for user issues. For emergencies, 
              please contact trusted contacts or call 988.
            </p>
          </div>
        </div>
      </footer>

      {/* Create Post Modal */}
      <CreatePostModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
      />
    </div>
  );
}
