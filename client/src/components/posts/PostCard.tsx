import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { VoteButtons } from "./VoteButtons";
import { ReportModal } from "@/components/reports/ReportModal";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { formatDistanceToNow } from "date-fns";
import { User, MessageCircle, Share, Flag, MoreHorizontal, Play, Pause, Volume2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

interface PostCardProps {
  post: any;
}

export function PostCard({ post }: PostCardProps) {
  const [showReportModal, setShowReportModal] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audio, setAudio] = useState<HTMLAudioElement | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const sharePostMutation = useMutation({
    mutationFn: async () => {
      if (navigator.share) {
        await navigator.share({
          title: post.title || "Anonymous Post",
          text: post.content,
          url: window.location.href,
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast({
          title: "Link Copied",
          description: "Post link copied to clipboard",
        });
      }
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to share post",
        variant: "destructive",
      });
    },
  });

  const handleVoicePlayback = () => {
    if (!post.mediaUrl || post.type !== "voice") return;

    if (audio) {
      if (isPlaying) {
        audio.pause();
        setIsPlaying(false);
      } else {
        audio.play();
        setIsPlaying(true);
      }
    } else {
      const newAudio = new Audio(post.mediaUrl);
      newAudio.addEventListener("ended", () => setIsPlaying(false));
      newAudio.addEventListener("error", () => {
        toast({
          title: "Error",
          description: "Failed to load audio",
          variant: "destructive",
        });
      });
      setAudio(newAudio);
      newAudio.play();
      setIsPlaying(true);
    }
  };

  const formatHashtags = (hashtags: string[]) => {
    if (!hashtags || hashtags.length === 0) return null;
    return hashtags.map((tag, index) => (
      <span key={index} className="text-primary hover:underline cursor-pointer">
        #{tag}{index < hashtags.length - 1 ? " " : ""}
      </span>
    ));
  };

  return (
    <Card className="post-card shadow-sm" data-testid={`card-post-${post.id}`}>
      <CardContent className="p-4">
        {/* Post Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 bg-primary rounded-full flex items-center justify-center">
              <User className="h-4 w-4 text-primary-foreground" />
            </div>
            <div>
              <span className="text-sm font-medium text-card-foreground">
                Anonymous_User
              </span>
              <div className="flex items-center space-x-2 text-xs text-muted-foreground">
                <span>in {post.community?.name || "Main Hub"}</span>
                <span>•</span>
                <span data-testid={`text-post-time-${post.id}`}>
                  {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
                </span>
              </div>
            </div>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" data-testid={`button-post-menu-${post.id}`}>
                <MoreHorizontal className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem
                onClick={() => setShowReportModal(true)}
                data-testid={`button-report-${post.id}`}
              >
                <Flag className="h-4 w-4 mr-2" />
                Report Post
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        {/* Post Content */}
        <div className="mb-4">
          {post.title && (
            <h3 className="text-lg font-semibold text-card-foreground mb-2" data-testid={`text-post-title-${post.id}`}>
              {post.title}
            </h3>
          )}
          
          {post.content && (
            <p className="text-card-foreground leading-relaxed mb-3" data-testid={`text-post-content-${post.id}`}>
              {post.content}
            </p>
          )}

          {/* Hashtags */}
          {post.hashtags && post.hashtags.length > 0 && (
            <div className="mb-3 text-sm" data-testid={`text-post-hashtags-${post.id}`}>
              {formatHashtags(post.hashtags)}
            </div>
          )}

          {/* Media Content */}
          {post.type === "image" && post.mediaUrl && (
            <img
              src={post.mediaUrl}
              alt="Post image"
              className="w-full rounded-lg object-cover max-h-96"
              data-testid={`img-post-media-${post.id}`}
            />
          )}

          {post.type === "voice" && post.mediaUrl && (
            <div className="bg-muted rounded-lg p-4 flex items-center space-x-4" data-testid={`player-voice-${post.id}`}>
              <Button
                onClick={handleVoicePlayback}
                className="w-12 h-12 bg-accent rounded-full hover:bg-accent/90"
                data-testid={`button-play-voice-${post.id}`}
              >
                {isPlaying ? (
                  <Pause className="h-5 w-5 text-accent-foreground" />
                ) : (
                  <Play className="h-5 w-5 text-accent-foreground" />
                )}
              </Button>
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-1">
                  <span className="text-sm font-medium text-card-foreground">
                    Voice Message
                  </span>
                </div>
                <div className="w-full bg-border rounded-full h-2">
                  <div className="bg-accent h-2 rounded-full w-1/3"></div>
                </div>
              </div>
              <Button variant="ghost" size="icon">
                <Volume2 className="h-4 w-4 text-muted-foreground" />
              </Button>
            </div>
          )}
        </div>

        {/* Post Actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-6">
            {/* Voting */}
            <VoteButtons post={post} />
            
            {/* Comments */}
            <Button
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-accent"
              data-testid={`button-comments-${post.id}`}
            >
              <MessageCircle className="h-4 w-4 mr-2" />
              <span className="text-sm">{post.commentCount || 0} comments</span>
            </Button>

            {/* Share */}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => sharePostMutation.mutate()}
              className="text-muted-foreground hover:text-primary"
              data-testid={`button-share-${post.id}`}
            >
              <Share className="h-4 w-4 mr-2" />
              <span className="text-sm">Share</span>
            </Button>
          </div>
        </div>
      </CardContent>

      {/* Report Modal */}
      <ReportModal
        open={showReportModal}
        onClose={() => setShowReportModal(false)}
        postId={post.id}
      />
    </Card>
  );
}
