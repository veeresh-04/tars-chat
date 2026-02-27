/**
 * Audio recording and playback utilities
 */

interface AudioRecorderOptions {
  mimeType?: string;
  bitrate?: number;
}

interface RecordingState {
  mediaRecorder: MediaRecorder | null;
  chunks: Blob[];
  startTime: number;
  isRecording: boolean;
}

/**
 * Check if browser supports audio recording
 */
export function isAudioRecordingSupported(): boolean {
  if (typeof window === "undefined") return false;
  return !!(
    navigator.mediaDevices &&
    typeof navigator.mediaDevices.getUserMedia === "function" &&
    typeof MediaRecorder !== "undefined"
  );
}

/**
 * Get supported MIME type for audio recording
 */
export function getSupportedMimeType(): string {
  const types = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/ogg;codecs=opus',
    'audio/ogg',
    'audio/mp4',
    'audio/mp3'
  ];

  for (const type of types) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }

  // Fallback - let browser decide
  return 'audio/webm';
}

/**
 * Create a recorder instance
 */
export async function createAudioRecorder(
  options?: AudioRecorderOptions
): Promise<{
  start: () => Promise<void>;
  stop: () => Promise<Blob>;
  pause: () => void;
  resume: () => void;
  getDuration: () => number;
  isRecording: () => boolean;
  getAudioTracks: () => MediaStreamAudioTrackStats[];
}> {
  try {
    const mimeType = options?.mimeType || getSupportedMimeType();

    // Request microphone access
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });

    const state: RecordingState = {
      mediaRecorder: null,
      chunks: [],
      startTime: 0,
      isRecording: false,
    };

    let pausedTime = 0;
    let pauseStartTime = 0;

    return {
      start: async () => {
        try {
          state.mediaRecorder = new MediaRecorder(stream, { mimeType });
          state.chunks = [];
          state.startTime = Date.now();
          pausedTime = 0;
          pauseStartTime = 0;

          state.mediaRecorder.ondataavailable = (event: BlobEvent) => {
            if (event.data.size > 0) {
              state.chunks.push(event.data);
            }
          };

          state.mediaRecorder.start();
          state.isRecording = true;
        } catch (err) {
          console.error('Failed to start recording:', err);
          throw new Error('Failed to start audio recording');
        }
      },

      stop: async () => {
        return new Promise((resolve, reject) => {
          try {
            if (!state.mediaRecorder) {
              reject(new Error('No active recording'));
              return;
            }

            state.mediaRecorder.onstop = () => {
              state.isRecording = false;
              const mimeType = state.mediaRecorder?.mimeType || 'audio/webm';
              const blob = new Blob(state.chunks, { type: mimeType });
              
              // Clean up stream
              stream.getTracks().forEach(track => track.stop());
              
              if (blob.size === 0) {
                reject(new Error('Recording is empty'));
                return;
              }

              resolve(blob);
            };

            state.mediaRecorder.stop();
          } catch (err) {
            reject(new Error(`Failed to stop recording: ${err instanceof Error ? err.message : 'Unknown error'}`));
          }
        });
      },

      pause: () => {
        if (state.mediaRecorder && state.isRecording) {
          state.mediaRecorder.pause();
          pauseStartTime = Date.now();
        }
      },

      resume: () => {
        if (state.mediaRecorder && state.mediaRecorder.state === 'paused') {
          state.mediaRecorder.resume();
          pausedTime += Date.now() - pauseStartTime;
        }
      },

      getDuration: () => {
        if (!state.isRecording) return 0;
        
        let duration = Date.now() - state.startTime - pausedTime;
        if (pauseStartTime > 0) {
          duration -= Date.now() - pauseStartTime;
        }
        return Math.max(0, duration);
      },

      isRecording: () => state.isRecording,

      getAudioTracks: () => {
        return stream
          .getAudioTracks()
          .map(track => ({
            id: track.id,
            label: track.label,
            enabled: track.enabled,
            readyState: track.readyState,
          } as MediaStreamAudioTrackStats));
      },
    };
  } catch (err) {
    console.error('Error creating audio recorder:', err);
    throw new Error(
      `Audio input not available: ${err instanceof Error ? err.message : 'Unknown error'}`
    );
  }
}

export interface MediaStreamAudioTrackStats {
  id: string;
  label: string;
  enabled: boolean;
  readyState: 'live' | 'ended';
}

/**
 * Convert audio blob to base64
 */
export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result as string;
      // Extract base64 part after comma
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      resolve(base64);
    };
    reader.onerror = () => {
      reject(new Error('Failed to convert blob to base64'));
    };
    reader.readAsDataURL(blob);
  });
}

/**
 * Convert base64 to blob
 */
export function base64ToBlob(base64: string, mimeType: string = 'audio/webm'): Blob {
  try {
    // Handle data URLs
    let binaryString = atob(base64.includes(',') ? base64.split(',')[1] : base64);
    const bytes = new Uint8Array(binaryString.length);
    
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    
    return new Blob([bytes], { type: mimeType });
  } catch (err) {
    console.error('Error converting base64 to blob:', err);
    throw new Error('Failed to convert base64 to audio blob');
  }
}

/**
 * Format duration in seconds to MM:SS
 */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
}

/**
 * Get audio duration from blob
 */
export function getAudioDuration(blob: Blob): Promise<number> {
  return new Promise((resolve, reject) => {
    try {
      const url = URL.createObjectURL(blob);
      const audio = new Audio();
      
      audio.onloadedmetadata = () => {
        URL.revokeObjectURL(url);
        resolve(audio.duration * 1000); // Convert to ms
      };
      
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Failed to load audio metadata'));
      };
      
      audio.src = url;
    } catch (err) {
      reject(new Error(`Audio duration error: ${err instanceof Error ? err.message : 'Unknown error'}`));
    }
  });
}

/**
 * Validate audio file
 */
export function validateAudioFile(blob: Blob): { valid: boolean; error?: string } {
  // Check if blob is empty
  if (blob.size === 0) {
    return { valid: false, error: 'Recording is empty' };
  }

  // Check minimum size (at least 100 bytes = very minimal audio data)
  if (blob.size < 100) {
    return { valid: false, error: 'Recording too short' };
  }

  // Check size (max 10MB)
  if (blob.size > 10 * 1024 * 1024) {
    return { valid: false, error: 'Audio file too large (max 10MB)' };
  }

  // Don't be too strict about MIME types - browsers vary
  // Accept any audio type or empty type (some browsers may not set it properly)
  const validTypes = ['audio/webm', 'audio/ogg', 'audio/mpeg', 'audio/mp4', 'audio/wav', 'audio/x-wav'];
  if (blob.type && !validTypes.some(type => blob.type.startsWith(type))) {
    console.warn('Unexpected audio MIME type:', blob.type, 'Still allowing audio with size', blob.size);
  }

  return { valid: true };
}
