"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Mic, Square, Pause, Play, Trash2, Send, AlertCircle } from "lucide-react";
import { createAudioRecorder, formatDuration, validateAudioFile } from "@/lib/audioUtils";

interface VoiceRecorderProps {
  onSendVoiceMessage: (blob: Blob, duration: number) => Promise<void>;
  disabled?: boolean;
}

export default function VoiceRecorder({
  onSendVoiceMessage,
  disabled = false,
}: VoiceRecorderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [duration, setDuration] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const recorderRef = useRef<Awaited<ReturnType<typeof createAudioRecorder>> | null>(null);
  const durationIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioPlayRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    return () => {
      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }
    };
  }, []);

  const handleStartRecording = async () => {
    try {
      setError(null);
      const recorder = await createAudioRecorder();
      recorderRef.current = recorder;

      await recorder.start();
      setIsRecording(true);
      setRecordedBlob(null);
      setDuration(0);

      // Update duration every 100ms
      durationIntervalRef.current = setInterval(() => {
        setDuration(recorder.getDuration());
      }, 100);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to start recording";
      setError(message);
      setIsRecording(false);
    }
  };

  const handleStopRecording = async () => {
    try {
      if (!recorderRef.current) return;

      if (durationIntervalRef.current) {
        clearInterval(durationIntervalRef.current);
      }

      // Get final duration BEFORE stopping (while recording is still active)
      const finalDuration = recorderRef.current.getDuration();
      console.log('[VoiceRecorder] Stopping recording, tracked duration:', finalDuration);
      
      const blob = await recorderRef.current.stop();
      console.log('[VoiceRecorder] Recording stopped, blob size:', blob.size, 'MIME type:', blob.type);

      // Validate audio file
      const validation = validateAudioFile(blob);
      console.log('[VoiceRecorder] Validation result:', validation);
      
      if (!validation.valid) {
        setError(validation.error || "Invalid audio file");
        setIsRecording(false);
        return;
      }

      // Extra validation: check if we have actual audio data
      if (blob.size === 0) {
        setError("Recording is empty. Please record again.");
        setIsRecording(false);
        return;
      }

      // Use the tracked duration, ensuring it's valid (minimum 100ms)
      const usedDuration = Math.max(finalDuration, 100);
      console.log('[VoiceRecorder] Using duration:', usedDuration);

      setRecordedBlob(blob);
      setDuration(usedDuration);
      setIsRecording(false);
      setIsPaused(false);
      setError(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to stop recording";
      console.error('[VoiceRecorder] Error:', message, err);
      setError(message);
      setIsRecording(false);
    }
  };

  const handlePauseResume = async () => {
    if (!recorderRef.current) return;

    try {
      setError(null);
      if (isPaused) {
        recorderRef.current.resume();
        setIsPaused(false);

        // Resume duration tracking
        durationIntervalRef.current = setInterval(() => {
          if (recorderRef.current) {
            setDuration(recorderRef.current.getDuration());
          }
        }, 100);
      } else {
        recorderRef.current.pause();
        setIsPaused(true);

        if (durationIntervalRef.current) {
          clearInterval(durationIntervalRef.current);
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to pause/resume recording";
      setError(message);
    }
  };

  const handleDiscardRecording = () => {
    setRecordedBlob(null);
    setDuration(0);
    setError(null);
    setIsPaused(false);
  };

  const handleSendRecording = async () => {
    console.log('[VoiceRecorder] Send clicked. blob:', recordedBlob?.size, 'duration:', duration);
    
    if (!recordedBlob) {
      setError("No recording available. Please record again.");
      console.warn('[VoiceRecorder] No blob');
      return;
    }

    if (recordedBlob.size === 0) {
      setError("Recording is empty. Please record again.");
      console.warn('[VoiceRecorder] Empty blob');
      return;
    }

    // Ensure we have a valid duration
    const validDuration = Math.max(duration, 100);
    console.log('[VoiceRecorder] Sending with duration:', validDuration);

    setIsLoading(true);
    try {
      setError(null);
      await onSendVoiceMessage(recordedBlob, validDuration);
      console.log('[VoiceRecorder] Message sent successfully');
      handleDiscardRecording();
      setIsOpen(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to send voice message";
      console.error('[VoiceRecorder] Send error:', message, err);
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const togglePlayback = async () => {
    if (!recordedBlob || !audioPlayRef.current) return;

    try {
      if (audioPlayRef.current.paused) {
        await audioPlayRef.current.play();
      } else {
        audioPlayRef.current.pause();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Playback failed");
    }
  };

  if (!isOpen) {
    return (
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setIsOpen(true)}
        disabled={disabled}
        className="flex-shrink-0"
        title="Send voice message"
      >
        <Mic className="w-5 h-5" />
      </Button>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-background rounded-lg shadow-lg p-6 w-96 max-w-[90vw]">
        <h2 className="text-lg font-semibold mb-4">Record Voice Message</h2>

        {error && (
          <div className="mb-4 p-3 bg-destructive/10 border border-destructive/20 rounded-lg flex items-start gap-2 text-sm text-destructive">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Recording state */}
        {isRecording && !recordedBlob && (
          <div className="space-y-4 mb-4">
            <div className="flex items-center justify-center gap-3 py-6 bg-muted rounded-lg">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
              <span className="text-sm font-medium">{formatDuration(duration)}</span>
            </div>

            <div className="flex gap-2">
              <Button
                variant={isPaused ? "default" : "secondary"}
                onClick={handlePauseResume}
                size="sm"
              >
                {isPaused ? (
                  <>
                    <Play className="w-4 h-4 mr-2" /> Resume
                  </>
                ) : (
                  <>
                    <Pause className="w-4 h-4 mr-2" /> Pause
                  </>
                )}
              </Button>

              <Button onClick={handleStopRecording} variant="default" size="sm" className="flex-1">
                <Square className="w-4 h-4 mr-2" /> Stop
              </Button>
            </div>
          </div>
        )}

        {/* Playback state */}
        {recordedBlob && !isRecording && (
          <div className="space-y-4 mb-4">
            <div className="p-4 bg-muted rounded-lg">
              <p className="text-xs text-muted-foreground mb-2">Recording ({formatDuration(duration)})</p>
              <audio
                ref={audioPlayRef}
                src={URL.createObjectURL(recordedBlob)}
                onEnded={() => {
                  if (audioPlayRef.current) {
                    audioPlayRef.current.currentTime = 0;
                  }
                }}
                className="hidden"
              />

              <div className="flex items-center gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={togglePlayback}
                  className="px-2"
                >
                  <Play className="w-4 h-4" />
                </Button>
                <span className="text-sm font-medium">{formatDuration(duration)}</span>
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                variant="ghost"
                onClick={handleDiscardRecording}
                size="sm"
                className="flex-1"
              >
                <Trash2 className="w-4 h-4 mr-2" /> Discard
              </Button>

              <Button
                onClick={handleSendRecording}
                disabled={isLoading}
                size="sm"
                className="flex-1"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4 mr-2" /> Send
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {/* Initial state */}
        {!isRecording && !recordedBlob && (
          <div className="space-y-4 mb-4">
            <Button onClick={handleStartRecording} size="lg" className="w-full">
              <Mic className="w-5 h-5 mr-2" /> Start Recording
            </Button>
          </div>
        )}

        {/* Close button */}
        <Button
          variant="ghost"
          onClick={() => {
            setIsOpen(false);
            if (isRecording) {
              handleStopRecording();
            }
            handleDiscardRecording();
          }}
          size="sm"
          className="w-full"
        >
          Close
        </Button>
      </div>
    </div>
  );
}
