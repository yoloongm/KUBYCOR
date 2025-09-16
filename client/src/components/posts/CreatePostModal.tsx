import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { FileUpload } from "./FileUpload";
import { VoiceRecorder } from "./VoiceRecorder";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Pen, Image, Mic, Shield, X } from "lucide-react";

interface CreatePostModalProps {
  open: boolean;
  onClose: () => void;
}

export function CreatePostModal({ open, onClose }: CreatePostModalProps) {
  const [postType, setPostType] = useState<"text" | "image" | "voice">("text");
  const [formData, setFormData] = useState({
    communityId: "",
    title: "",
    content: "",
    hashtags: "",
    mediaFile: null as File | null,
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: communities = [] } = useQuery({
    queryKey: ["/api/communities"],
  });

  const createPostMutation = useMutation({
    mutationFn: async (data: any) => {
      const formDataToSend = new FormData();
      formDataToSend.append("type", postType || "text");
      formDataToSend.append("communityId", data.communityId === "main" ? "" : (data.communityId || ""));
      formDataToSend.append("title", data.title || "");
      formDataToSend.append("content", data.content || "");
      formDataToSend.append("hashtags", data.hashtags || "");
      
      if (data.mediaFile) {
        formDataToSend.append("media", data.mediaFile);
      }

      return await apiRequest("POST", "/api/posts", formDataToSend);
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Your post has been created successfully!",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/posts"] });
      onClose();
      resetForm();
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
        description: error.message || "Failed to create post",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({
      communityId: "",
      title: "",
      content: "",
      hashtags: "",
      mediaFile: null,
    });
    setPostType("text");
  };

  const handleSubmit = () => {
    if (!formData.content && !formData.mediaFile) {
      toast({
        title: "Error",
        description: "Please add some content to your post",
        variant: "destructive",
      });
      return;
    }

    createPostMutation.mutate(formData);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="modal-create-post">
        <DialogHeader className="pb-4">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-xl font-semibold">
              Create Anonymous Post
            </DialogTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              data-testid="button-close-modal"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          {/* Community Selection */}
          <div>
            <label className="block text-sm font-medium text-card-foreground mb-2">
              Post to Community
            </label>
            <Select
              value={formData.communityId}
              onValueChange={(value) =>
                setFormData({ ...formData, communityId: value })
              }
            >
              <SelectTrigger data-testid="select-community">
                <SelectValue placeholder="Select a community" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="main">Main Hub</SelectItem>
                {communities
                  .filter((community: any) => community.id && community.id !== "")
                  .map((community: any) => (
                    <SelectItem key={community.id} value={community.id}>
                      {community.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>

          {/* Post Type Tabs */}
          <Tabs value={postType} onValueChange={(value: any) => setPostType(value)}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="text" data-testid="tab-text">
                <Pen className="h-4 w-4 mr-2" />
                Text
              </TabsTrigger>
              <TabsTrigger value="image" data-testid="tab-image">
                <Image className="h-4 w-4 mr-2" />
                Photo
              </TabsTrigger>
              <TabsTrigger value="voice" data-testid="tab-voice">
                <Mic className="h-4 w-4 mr-2" />
                Voice
              </TabsTrigger>
            </TabsList>

            {/* Text Post Content */}
            <TabsContent value="text" className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-card-foreground mb-2">
                  Title (Optional)
                </label>
                <Input
                  type="text"
                  placeholder="Give your post a title..."
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  data-testid="input-title"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-card-foreground mb-2">
                  Your Story
                </label>
                <Textarea
                  rows={6}
                  placeholder="Share your thoughts anonymously. Remember, this is a safe space..."
                  value={formData.content}
                  onChange={(e) =>
                    setFormData({ ...formData, content: e.target.value })
                  }
                  className="resize-none"
                  data-testid="textarea-content"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-card-foreground mb-2">
                  Hashtags (Optional)
                </label>
                <Input
                  type="text"
                  placeholder="#mentalhealth #support #confession"
                  value={formData.hashtags}
                  onChange={(e) =>
                    setFormData({ ...formData, hashtags: e.target.value })
                  }
                  data-testid="input-hashtags"
                />
              </div>
            </TabsContent>

            {/* Photo Post Content */}
            <TabsContent value="image" className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-card-foreground mb-2">
                  Upload Photo
                </label>
                <FileUpload
                  onFileSelect={(file) =>
                    setFormData({ ...formData, mediaFile: file })
                  }
                  accept="image/*"
                  data-testid="upload-image"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-card-foreground mb-2">
                  Caption
                </label>
                <Textarea
                  rows={4}
                  placeholder="Add a caption to your photo..."
                  value={formData.content}
                  onChange={(e) =>
                    setFormData({ ...formData, content: e.target.value })
                  }
                  className="resize-none"
                  data-testid="textarea-caption"
                />
              </div>
            </TabsContent>

            {/* Voice Post Content */}
            <TabsContent value="voice" className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-card-foreground mb-2">
                  Voice Recording
                </label>
                <VoiceRecorder
                  onRecordingComplete={(file) =>
                    setFormData({ ...formData, mediaFile: file })
                  }
                  data-testid="recorder-voice"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-card-foreground mb-2">
                  Description (Optional)
                </label>
                <Textarea
                  rows={3}
                  placeholder="Add a brief description of your voice message..."
                  value={formData.content}
                  onChange={(e) =>
                    setFormData({ ...formData, content: e.target.value })
                  }
                  className="resize-none"
                  data-testid="textarea-description"
                />
              </div>
            </TabsContent>
          </Tabs>

          {/* Privacy Notice */}
          <Card className="bg-muted/50">
            <CardContent className="p-4">
              <div className="flex items-start space-x-3">
                <Shield className="h-5 w-5 text-accent mt-1" />
                <div>
                  <h4 className="font-medium text-card-foreground mb-1">
                    Privacy Protected
                  </h4>
                  <p className="text-sm text-muted-foreground">
                    Your post will be completely anonymous. No personal information 
                    will be shared or stored with your content.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-4 border-t border-border">
          <Button
            variant="ghost"
            onClick={onClose}
            data-testid="button-cancel"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={createPostMutation.isPending}
            className="bg-primary text-primary-foreground hover:bg-primary/90"
            data-testid="button-submit"
          >
            {createPostMutation.isPending ? "Posting..." : "Post Anonymously"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
