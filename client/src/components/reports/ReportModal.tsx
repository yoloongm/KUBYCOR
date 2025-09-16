import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Flag, X } from "lucide-react";

interface ReportModalProps {
  open: boolean;
  onClose: () => void;
  postId?: string;
  commentId?: string;
}

const REPORT_TYPES = [
  { value: "harassment", label: "Harassment or Bullying" },
  { value: "hate_speech", label: "Hate Speech" },
  { value: "violence", label: "Violence or Threats" },
  { value: "spam", label: "Spam or Repetitive Content" },
  { value: "inappropriate_content", label: "Inappropriate Content" },
  { value: "suicide_threat", label: "Suicide or Self-Harm Threat" },
  { value: "self_harm", label: "Self-Harm Content" },
  { value: "doxxing", label: "Doxxing or Personal Information" },
  { value: "phone_number", label: "Phone Number Sharing" },
  { value: "other", label: "Other" },
];

export function ReportModal({ open, onClose, postId, commentId }: ReportModalProps) {
  const [reportType, setReportType] = useState("");
  const [reason, setReason] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const submitReportMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest("POST", "/api/reports", data);
    },
    onSuccess: () => {
      toast({
        title: "Report Submitted",
        description: "Thank you for helping keep our community safe. We'll review your report promptly.",
      });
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
        description: error.message || "Failed to submit report",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setReportType("");
    setReason("");
  };

  const handleSubmit = () => {
    if (!reportType) {
      toast({
        title: "Error",
        description: "Please select a reason for reporting",
        variant: "destructive",
      });
      return;
    }

    if (reportType === "other" && !reason.trim()) {
      toast({
        title: "Error",
        description: "Please provide additional details for your report",
        variant: "destructive",
      });
      return;
    }

    const reportData: any = {
      type: reportType,
      reason: reason.trim() || undefined,
    };

    if (postId) {
      reportData.postId = postId;
    }

    if (commentId) {
      reportData.commentId = commentId;
    }

    submitReportMutation.mutate(reportData);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-lg" data-testid="modal-report">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Flag className="h-5 w-5 text-warning" />
              <DialogTitle className="text-xl font-semibold">
                Report Content
              </DialogTitle>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              data-testid="button-close-report"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-6">
          <p className="text-sm text-muted-foreground">
            Help us keep the community safe by reporting content that violates our guidelines. 
            All reports are reviewed by our moderation team.
          </p>

          <div className="space-y-4">
            <Label className="text-base font-medium">
              Why are you reporting this content?
            </Label>
            <RadioGroup
              value={reportType}
              onValueChange={setReportType}
              className="space-y-3"
            >
              {REPORT_TYPES.map((type) => (
                <div key={type.value} className="flex items-center space-x-2">
                  <RadioGroupItem
                    value={type.value}
                    id={type.value}
                    data-testid={`radio-report-${type.value}`}
                  />
                  <Label
                    htmlFor={type.value}
                    className="text-sm font-normal cursor-pointer flex-1"
                  >
                    {type.label}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          <div className="space-y-2">
            <Label htmlFor="reason" className="text-base font-medium">
              Additional Details {reportType === "other" ? "(Required)" : "(Optional)"}
            </Label>
            <Textarea
              id="reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Please provide any additional context that might help our moderation team..."
              rows={4}
              className="resize-none"
              data-testid="textarea-report-reason"
            />
          </div>

          {reportType === "suicide_threat" && (
            <div className="bg-warning/10 border border-warning/20 rounded-lg p-4">
              <div className="flex items-start space-x-2">
                <Flag className="h-5 w-5 text-warning mt-0.5 flex-shrink-0" />
                <div className="text-sm">
                  <p className="font-medium text-card-foreground mb-1">
                    Crisis Intervention
                  </p>
                  <p className="text-muted-foreground">
                    If you or someone you know is in immediate danger, please contact 
                    emergency services or the National Suicide Prevention Lifeline at{" "}
                    <a href="tel:988" className="text-primary font-medium underline">
                      988
                    </a>.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-4 border-t border-border">
          <Button
            variant="ghost"
            onClick={onClose}
            data-testid="button-cancel-report"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={submitReportMutation.isPending || !reportType}
            className="bg-warning text-warning-foreground hover:bg-warning/90"
            data-testid="button-submit-report"
          >
            {submitReportMutation.isPending ? "Submitting..." : "Submit Report"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
