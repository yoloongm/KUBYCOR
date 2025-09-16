import { useState, useRef, useEffect } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card, CardContent } from "@/components/ui/card";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Bot, User, Send, X, AlertTriangle, Phone } from "lucide-react";

interface AiCompanionProps {
  open: boolean;
  onClose: () => void;
}

export function AiCompanion({ open, onClose }: AiCompanionProps) {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState<any[]>([]);
  const { toast } = useToast();
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const { data: chatSession } = useQuery({
    queryKey: ["/api/chat"],
    enabled: open,
    retry: false,
    staleTime: 0,
    refetchOnMount: true,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (messageText: string) => {
      return await apiRequest("POST", "/api/chat", { message: messageText });
    },
    onSuccess: (data) => {
      setMessages(data.session.messages || []);
      
      if (data.response.requiresIntervention) {
        toast({
          title: "Crisis Support Available",
          description: "If you're in crisis, please reach out to the National Suicide Prevention Lifeline: 988",
          variant: "destructive",
        });
      }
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
        description: error.message || "Failed to send message",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if (chatSession && chatSession.messages && Array.isArray(chatSession.messages)) {
      setMessages(chatSession.messages);
    } else {
      setMessages([]);
    }
  }, [chatSession]);

  useEffect(() => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  }, [messages]);

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open]);

  const handleSendMessage = () => {
    if (!message.trim()) return;

    const userMessage = {
      role: 'user',
      content: message,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    sendMessageMutation.mutate(message);
    setMessage("");
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatMessage = (content: string) => {
    // Convert **text** to bold
    return content.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl h-[600px] flex flex-col" data-testid="modal-ai-chat">
        <DialogHeader className="flex-shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Bot className="h-6 w-6 text-accent" />
              <DialogTitle className="text-xl font-semibold">AI Companion</DialogTitle>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              data-testid="button-close-chat"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        {/* Crisis Warning Banner */}
        <Card className="bg-warning/10 border-warning flex-shrink-0">
          <CardContent className="p-3">
            <div className="flex items-start space-x-2">
              <AlertTriangle className="h-5 w-5 text-warning mt-0.5 flex-shrink-0" />
              <div className="text-sm">
                <p className="font-medium text-card-foreground mb-1">
                  Crisis Support Available 24/7
                </p>
                <p className="text-muted-foreground">
                  If you're having thoughts of self-harm, please call{" "}
                  <a href="tel:988" className="text-primary font-medium underline">
                    988
                  </a>{" "}
                  for immediate help.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Messages Area */}
        <ScrollArea ref={scrollAreaRef} className="flex-1 p-2" data-testid="chat-messages">
          <div className="space-y-4">
            {messages.length === 0 && (
              <div className="text-center py-8">
                <Bot className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold text-card-foreground mb-2">
                  AI Companion - Currently Out of Order
                </h3>
                <p className="text-muted-foreground text-sm mb-4">
                  Our AI companion is temporarily unavailable for maintenance. We're working to get it back online soon.
                </p>
                <div className="bg-accent/10 border border-accent/20 rounded-lg p-4">
                  <p className="text-sm text-card-foreground font-medium mb-2">
                    Support Development
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Want to help support the development and maintenance of this platform? 
                    You can contribute via Cash App: <span className="font-semibold text-accent">$Ischicki</span>
                  </p>
                </div>
              </div>
            )}

            {messages.map((msg, index) => (
              <div
                key={index}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                data-testid={`message-${index}`}
              >
                <div
                  className={`flex max-w-[80%] ${
                    msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                      msg.role === 'user'
                        ? 'bg-primary ml-2'
                        : 'bg-accent mr-2'
                    }`}
                  >
                    {msg.role === 'user' ? (
                      <User className="h-4 w-4 text-primary-foreground" />
                    ) : (
                      <Bot className="h-4 w-4 text-accent-foreground" />
                    )}
                  </div>
                  <div
                    className={`rounded-lg px-4 py-2 ${
                      msg.role === 'user'
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    <div
                      className="text-sm leading-relaxed"
                      dangerouslySetInnerHTML={{
                        __html: formatMessage(msg.content),
                      }}
                    />
                    {msg.requiresIntervention && (
                      <div className="mt-2 p-2 bg-destructive/10 rounded border border-destructive/20">
                        <div className="flex items-center space-x-2 text-destructive">
                          <Phone className="h-4 w-4" />
                          <span className="text-xs font-medium">
                            Crisis resources provided
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}

            {sendMessageMutation.isPending && (
              <div className="flex justify-start">
                <div className="flex max-w-[80%]">
                  <div className="w-8 h-8 bg-accent rounded-full flex items-center justify-center mr-2 flex-shrink-0">
                    <Bot className="h-4 w-4 text-accent-foreground" />
                  </div>
                  <div className="bg-muted rounded-lg px-4 py-2">
                    <div className="flex items-center space-x-2 text-muted-foreground">
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-pulse"></div>
                        <div className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-pulse delay-75"></div>
                        <div className="w-2 h-2 bg-muted-foreground/50 rounded-full animate-pulse delay-150"></div>
                      </div>
                      <span className="text-xs">AI is typing...</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Input Area */}
        <div className="flex-shrink-0 border-t border-border pt-4">
          <div className="flex space-x-2">
            <Input
              ref={inputRef}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="AI companion temporarily unavailable..."
              className="flex-1"
              disabled={true}
              data-testid="input-chat-message"
            />
            <Button
              onClick={handleSendMessage}
              disabled={true}
              className="bg-primary text-primary-foreground hover:bg-primary/90"
              data-testid="button-send-message"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground mt-2 text-center">
            AI companion is currently out of order. Support development: Cash App $Ischicki
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
