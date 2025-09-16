import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { formatDistanceToNow } from "date-fns";
import { 
  Shield, 
  AlertTriangle, 
  Users, 
  Clock, 
  CheckCircle, 
  XCircle,
  FileText,
  Activity
} from "lucide-react";

export function AdminPanel() {
  const [selectedReport, setSelectedReport] = useState<any>(null);
  const [resolveNotes, setResolveNotes] = useState("");
  const [banDuration, setBanDuration] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: reports = [], isLoading: reportsLoading } = useQuery({
    queryKey: ["/api/admin/reports"],
    retry: false,
  });

  const { data: logs = [], isLoading: logsLoading } = useQuery({
    queryKey: ["/api/admin/logs"],
    retry: false,
  });

  const resolveReportMutation = useMutation({
    mutationFn: async ({ reportId, notes }: { reportId: string; notes?: string }) => {
      return await apiRequest("POST", `/api/admin/reports/${reportId}/resolve`, { notes });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Report resolved successfully",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/reports"] });
      setSelectedReport(null);
      setResolveNotes("");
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
        description: error.message || "Failed to resolve report",
        variant: "destructive",
      });
    },
  });

  const banUserMutation = useMutation({
    mutationFn: async ({ userId, duration }: { userId: string; duration: number }) => {
      return await apiRequest("POST", `/api/admin/users/${userId}/ban`, { duration });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "User banned successfully",
      });
      setBanDuration("");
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
        description: error.message || "Failed to ban user",
        variant: "destructive",
      });
    },
  });

  const moderatePostMutation = useMutation({
    mutationFn: async ({ postId, reason }: { postId: string; reason: string }) => {
      return await apiRequest("POST", `/api/admin/posts/${postId}/moderate`, { reason });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Post moderated successfully",
      });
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
        description: error.message || "Failed to moderate post",
        variant: "destructive",
      });
    },
  });

  const getReportTypeColor = (type: string) => {
    switch (type) {
      case "suicide_threat":
      case "self_harm":
        return "bg-destructive text-destructive-foreground";
      case "harassment":
      case "hate_speech":
      case "violence":
        return "bg-warning text-warning-foreground";
      case "doxxing":
      case "phone_number":
        return "bg-secondary text-secondary-foreground";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const getBanDurationMs = (duration: string) => {
    switch (duration) {
      case "1min":
        return 60 * 1000;
      case "1hour":
        return 60 * 60 * 1000;
      case "1day":
        return 24 * 60 * 60 * 1000;
      case "1week":
        return 7 * 24 * 60 * 60 * 1000;
      case "1month":
        return 30 * 24 * 60 * 60 * 1000;
      default:
        return 0;
    }
  };

  const pendingReports = reports.filter((r: any) => !r.isResolved);
  const resolvedReports = reports.filter((r: any) => r.isResolved);

  return (
    <div className="space-y-6" data-testid="admin-panel">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="h-5 w-5 text-warning" />
              <div>
                <p className="text-sm text-muted-foreground">Pending Reports</p>
                <p className="text-2xl font-bold" data-testid="stat-pending-reports">
                  {pendingReports.length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <CheckCircle className="h-5 w-5 text-success" />
              <div>
                <p className="text-sm text-muted-foreground">Resolved Today</p>
                <p className="text-2xl font-bold" data-testid="stat-resolved-reports">
                  {resolvedReports.length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Users className="h-5 w-5 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">Active Users</p>
                <p className="text-2xl font-bold" data-testid="stat-active-users">
                  {/* This would come from a real API */}
                  0
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center space-x-2">
              <Activity className="h-5 w-5 text-accent" />
              <div>
                <p className="text-sm text-muted-foreground">Actions Today</p>
                <p className="text-2xl font-bold" data-testid="stat-actions-today">
                  {logs.length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="reports" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="reports" data-testid="tab-reports">
            Reports Management
          </TabsTrigger>
          <TabsTrigger value="logs" data-testid="tab-logs">
            Admin Logs
          </TabsTrigger>
        </TabsList>

        <TabsContent value="reports" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Reports List */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <AlertTriangle className="h-5 w-5" />
                  <span>Pending Reports</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <ScrollArea className="h-96">
                  {reportsLoading ? (
                    <div className="p-4 text-center text-muted-foreground">
                      Loading reports...
                    </div>
                  ) : pendingReports.length === 0 ? (
                    <div className="p-4 text-center text-muted-foreground">
                      No pending reports
                    </div>
                  ) : (
                    <div className="space-y-2 p-2">
                      {pendingReports.map((report: any) => (
                        <Card
                          key={report.id}
                          className={`cursor-pointer transition-colors hover:bg-muted/50 ${
                            selectedReport?.id === report.id ? "bg-muted" : ""
                          }`}
                          onClick={() => setSelectedReport(report)}
                          data-testid={`report-${report.id}`}
                        >
                          <CardContent className="p-3">
                            <div className="flex items-center justify-between mb-2">
                              <Badge className={getReportTypeColor(report.type)}>
                                {report.type.replace("_", " ")}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                {formatDistanceToNow(new Date(report.createdAt), {
                                  addSuffix: true,
                                })}
                              </span>
                            </div>
                            <p className="text-sm text-card-foreground line-clamp-2">
                              {report.reason || "No additional details provided"}
                            </p>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>

            {/* Report Details */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <FileText className="h-5 w-5" />
                  <span>Report Details</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {selectedReport ? (
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-medium mb-2">Report Type</h4>
                      <Badge className={getReportTypeColor(selectedReport.type)}>
                        {selectedReport.type.replace("_", " ")}
                      </Badge>
                    </div>

                    <div>
                      <h4 className="font-medium mb-2">Reason</h4>
                      <p className="text-sm text-muted-foreground bg-muted rounded p-2">
                        {selectedReport.reason || "No additional details provided"}
                      </p>
                    </div>

                    <div>
                      <h4 className="font-medium mb-2">Reported Content</h4>
                      <div className="bg-muted rounded p-2 text-sm">
                        {selectedReport.post ? (
                          <div>
                            <p className="font-medium mb-1">Post: {selectedReport.post.title}</p>
                            <p className="text-muted-foreground line-clamp-3">
                              {selectedReport.post.content}
                            </p>
                          </div>
                        ) : selectedReport.comment ? (
                          <div>
                            <p className="font-medium mb-1">Comment</p>
                            <p className="text-muted-foreground line-clamp-3">
                              {selectedReport.comment.content}
                            </p>
                          </div>
                        ) : (
                          <p className="text-muted-foreground">Content not available</p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <h4 className="font-medium mb-2">Resolution Notes</h4>
                        <Textarea
                          value={resolveNotes}
                          onChange={(e) => setResolveNotes(e.target.value)}
                          placeholder="Add notes about how this report was handled..."
                          rows={3}
                          data-testid="textarea-resolve-notes"
                        />
                      </div>

                      <div className="flex space-x-2">
                        <Button
                          onClick={() =>
                            resolveReportMutation.mutate({
                              reportId: selectedReport.id,
                              notes: resolveNotes,
                            })
                          }
                          disabled={resolveReportMutation.isPending}
                          className="bg-success text-success-foreground hover:bg-success/90"
                          data-testid="button-resolve-report"
                        >
                          {resolveReportMutation.isPending ? "Resolving..." : "Resolve Report"}
                        </Button>

                        {selectedReport.postId && (
                          <Button
                            onClick={() =>
                              moderatePostMutation.mutate({
                                postId: selectedReport.postId,
                                reason: `Moderated due to report: ${selectedReport.type}`,
                              })
                            }
                            disabled={moderatePostMutation.isPending}
                            variant="outline"
                            className="border-warning text-warning hover:bg-warning/10"
                            data-testid="button-moderate-post"
                          >
                            Moderate Post
                          </Button>
                        )}
                      </div>
                    </div>

                    {/* User Ban Section */}
                    {selectedReport.post?.userId && (
                      <div className="border-t pt-4">
                        <h4 className="font-medium mb-3">User Actions</h4>
                        <div className="flex items-center space-x-2">
                          <Select
                            value={banDuration}
                            onValueChange={setBanDuration}
                          >
                            <SelectTrigger className="w-32">
                              <SelectValue placeholder="Ban duration" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="1min">1 minute</SelectItem>
                              <SelectItem value="1hour">1 hour</SelectItem>
                              <SelectItem value="1day">1 day</SelectItem>
                              <SelectItem value="1week">1 week</SelectItem>
                              <SelectItem value="1month">1 month</SelectItem>
                            </SelectContent>
                          </Select>

                          <Button
                            onClick={() =>
                              banUserMutation.mutate({
                                userId: selectedReport.post.userId,
                                duration: getBanDurationMs(banDuration),
                              })
                            }
                            disabled={!banDuration || banUserMutation.isPending}
                            variant="destructive"
                            data-testid="button-ban-user"
                          >
                            {banUserMutation.isPending ? "Banning..." : "Ban User"}
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <FileText className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>Select a report to view details</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="logs" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Activity className="h-5 w-5" />
                <span>Recent Admin Actions</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-96">
                {logsLoading ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Loading admin logs...
                  </div>
                ) : logs.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No admin actions recorded
                  </div>
                ) : (
                  <div className="space-y-2">
                    {logs.map((log: any) => (
                      <Card key={log.id} className="bg-muted/30">
                        <CardContent className="p-3">
                          <div className="flex items-center justify-between mb-2">
                            <Badge variant="outline">
                              {log.action.replace("_", " ")}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {formatDistanceToNow(new Date(log.createdAt), {
                                addSuffix: true,
                              })}
                            </span>
                          </div>
                          <div className="text-sm">
                            <p className="font-medium">
                              Admin: {log.adminId}
                            </p>
                            {log.targetType && log.targetId && (
                              <p className="text-muted-foreground">
                                Target: {log.targetType} ({log.targetId.slice(0, 8)}...)
                              </p>
                            )}
                            {log.details && (
                              <p className="text-muted-foreground text-xs mt-1">
                                Details: {JSON.stringify(log.details)}
                              </p>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
