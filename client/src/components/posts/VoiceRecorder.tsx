import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Mic, Square, Play, Pause, Trash2 } from "lucide-react";

interface VoiceRecorderProps {
  onRecordingComplete: (file: File | null) => void;
}

export function VoiceRecorder({ onRecordingComplete }: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      chunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        setRecordedBlob(blob);
        setAudioUrl(URL.createObjectURL(blob));
        
        // Convert to File
        const file = new File([blob], `recording-${Date.now()}.webm`, {
          type: "audio/webm",
        });
        onRecordingComplete(file);

        // Stop all tracks
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      // Start timer
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);

    } catch (error) {
      console.error("Error starting recording:", error);
      alert("Failed to start recording. Please check your microphone permissions.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const playRecording = () => {
    if (!audioUrl) return;

    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        audioRef.current.play();
        setIsPlaying(true);
      }
    } else {
      const audio = new Audio(audioUrl);
      audioRef.current = audio;
      
      audio.addEventListener("ended", () => {
        setIsPlaying(false);
      });
      
      audio.addEventListener("error", (e) => {
        console.error("Audio playback error:", e);
        setIsPlaying(false);
      });

      audio.play();
      setIsPlaying(true);
    }
  };

  const deleteRecording = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    
    setRecordedBlob(null);
    setAudioUrl(null);
    setIsPlaying(false);
    setRecordingTime(0);
    onRecordingComplete(null);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  if (recordedBlob) {
    return (
      <Card className="bg-muted/50" data-testid="card-recorded-audio">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-accent rounded-full flex items-center justify-center">
                <Mic className="h-5 w-5 text-accent-foreground" />
              </div>
              <div>
                <p className="text-sm font-medium text-card-foreground">
                  Voice Recording
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatTime(recordingTime)}
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="icon"
              onClick={deleteRecording}
              className="text-muted-foreground hover:text-destructive"
              data-testid="button-delete-recording"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
          
          <div className="flex items-center space-x-3">
            <Button
              onClick={playRecording}
              className="bg-accent text-accent-foreground hover:bg-accent/90"
              data-testid="button-play-recording"
            >
              {isPlaying ? (
                <Pause className="h-4 w-4 mr-2" />
              ) : (
                <Play className="h-4 w-4 mr-2" />
              )}
              {isPlaying ? "Pause" : "Play"}
            </Button>
            
            <div className="flex-1 bg-border rounded-full h-2">
              <div className="bg-accent h-2 rounded-full w-1/3"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-muted/50" data-testid="card-voice-recorder">
      <CardContent className="p-6 text-center">
        <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${
          isRecording ? "bg-secondary animate-pulse" : "bg-accent"
        }`}>
          <Mic className={`text-2xl ${
            isRecording ? "text-secondary-foreground" : "text-accent-foreground"
          }`} />
        </div>
        
        <h3 className="text-card-foreground font-medium mb-2">
          {isRecording ? "Recording..." : "Ready to Record"}
        </h3>
        
        {isRecording && (
          <p className="text-muted-foreground text-sm mb-4">
            {formatTime(recordingTime)}
          </p>
        )}
        
        <p className="text-muted-foreground text-sm mb-4">
          {isRecording
            ? "Tap the button below to stop recording"
            : "Tap the button below to start recording your voice message"
          }
        </p>
        
        <Button
          onClick={isRecording ? stopRecording : startRecording}
          className={`px-6 py-3 font-medium transition-colors ${
            isRecording
              ? "bg-secondary text-secondary-foreground hover:bg-secondary/90"
              : "bg-accent text-accent-foreground hover:bg-accent/90"
          }`}
          data-testid={isRecording ? "button-stop-recording" : "button-start-recording"}
        >
          {isRecording ? (
            <>
              <Square className="h-4 w-4 mr-2" />
              Stop Recording
            </>
          ) : (
            <>
              <Mic className="h-4 w-4 mr-2" />
              Start Recording
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
