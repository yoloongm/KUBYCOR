import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { ChevronUp, ChevronDown } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

interface VoteButtonsProps {
  post: any;
}

export function VoteButtons({ post }: VoteButtonsProps) {
  const { isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: userVote } = useQuery({
    queryKey: ["/api/posts", post.id, "vote"],
    enabled: isAuthenticated,
    retry: false,
  });

  const voteMutation = useMutation({
    mutationFn: async (isUpvote: boolean) => {
      return await apiRequest("POST", `/api/posts/${post.id}/vote`, {
        isUpvote,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/posts", post.id, "vote"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: error.message || "Failed to vote",
        variant: "destructive",
      });
    },
  });

  const removeVoteMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("DELETE", `/api/posts/${post.id}/vote`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
      queryClient.invalidateQueries({ queryKey: ["/api/posts", post.id, "vote"] });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/api/login";
        }, 500);
        return;
      }
      toast({
        title: "Error",
        description: error.message || "Failed to remove vote",
        variant: "destructive",
      });
    },
  });

  const handleVote = (isUpvote: boolean) => {
    if (!isAuthenticated) {
      toast({
        title: "Login Required",
        description: "Please log in to vote on posts",
        variant: "destructive",
      });
      return;
    }

    if (userVote && userVote.isUpvote === isUpvote) {
      // Remove vote if clicking the same vote type
      removeVoteMutation.mutate();
    } else {
      // Cast or change vote
      voteMutation.mutate(isUpvote);
    }
  };

  const netVotes = (post.upvotes || 0) - (post.downvotes || 0);
  const isUpvoted = userVote?.isUpvote === true;
  const isDownvoted = userVote?.isUpvote === false;

  return (
    <div className="flex items-center space-x-1" data-testid={`vote-buttons-${post.id}`}>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => handleVote(true)}
        disabled={voteMutation.isPending || removeVoteMutation.isPending}
        className={`vote-btn p-2 rounded hover:bg-success/10 transition-colors ${
          isUpvoted ? "text-success bg-success/10" : "text-muted-foreground hover:text-success"
        }`}
        data-testid={`button-upvote-${post.id}`}
      >
        <ChevronUp className="h-5 w-5" />
      </Button>

      <span
        className={`text-sm font-medium px-3 min-w-[40px] text-center ${
          netVotes > 0
            ? "text-success"
            : netVotes < 0
            ? "text-destructive"
            : "text-muted-foreground"
        }`}
        data-testid={`text-vote-count-${post.id}`}
      >
        {netVotes > 0 ? "+" : ""}{netVotes}
      </span>

      <Button
        variant="ghost"
        size="sm"
        onClick={() => handleVote(false)}
        disabled={voteMutation.isPending || removeVoteMutation.isPending}
        className={`vote-btn p-2 rounded hover:bg-destructive/10 transition-colors ${
          isDownvoted ? "text-destructive bg-destructive/10" : "text-muted-foreground hover:text-destructive"
        }`}
        data-testid={`button-downvote-${post.id}`}
      >
        <ChevronDown className="h-5 w-5" />
      </Button>
    </div>
  );
}
