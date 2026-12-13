import { GoogleGenAI, Modality, type LiveServerMessage, type Session } from "@google/genai";

export type LiveVoiceStatus =
  | "connecting"
  | "listening"
  | "thinking"
  | "speaking"
  | "muted"
  | "ended"
  | "error";

export interface GeminiLiveCallbacks {
  onStatusChange: (status: LiveVoiceStatus) => void;
  onUserTranscript: (text: string) => void;
  onAssistantTranscript: (text: string) => void;
  onError: (message: string) => void;
  onClose: () => void;
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const sub = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...sub);
  }
  return btoa(binary);
}

function float32ToPcm16(float32: Float32Array): Int16Array {
  const pcm16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, float32[i] ?? 0));
    pcm16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  return pcm16;
}

function downsampleTo16k(input: Float32Array, sourceRate: number): Float32Array {
  if (sourceRate === 16000) return input;
  const ratio = sourceRate / 16000;
  const outputLength = Math.max(1, Math.round(input.length / ratio));
  const result = new Float32Array(outputLength);
  for (let i = 0; i < outputLength; i += 1) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    let count = 0;
    for (let j = start; j < end; j += 1) {
      sum += input[j] ?? 0;
      count += 1;
    }
    result[i] = count > 0 ? sum / count : input[start] ?? 0;
  }
  return result;
}

export class GeminiLiveVoiceSession {
  private session: Session | null = null;
  private inputCtx: AudioContext | null = null;
  private outputCtx: AudioContext | null = null;
  private mediaStream: MediaStream | null = null;
  private processorNode: ScriptProcessorNode | null = null;
  private gainNode: GainNode | null = null;
  private analyserNode: AnalyserNode | null = null;
  private nextPlaybackTime = 0;
  private activeSources = new Set<AudioBufferSourceNode>();
  private muted = false;
  private speakerEnabled = true;
  private volume = 0.9;
  private closed = false;
  private callbacks: GeminiLiveCallbacks;

  constructor(callbacks: GeminiLiveCallbacks) {
    this.callbacks = callbacks;
  }

  getAnalyser(): AnalyserNode | null {
    return this.analyserNode;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (!this.closed) {
      this.callbacks.onStatusChange(muted ? "muted" : "listening");
    }
  }

  setSpeakerEnabled(enabled: boolean): void {
    this.speakerEnabled = enabled;
    if (this.gainNode && this.outputCtx) {
      this.gainNode.gain.setValueAtTime(
        enabled ? this.volume : 0,
        this.outputCtx.currentTime
      );
    }
  }

  setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.gainNode && this.outputCtx && this.speakerEnabled) {
      this.gainNode.gain.setValueAtTime(this.volume, this.outputCtx.currentTime);
    }
  }

  private stopQueuedPlayback(): void {
    for (const src of this.activeSources) {
      try {
        src.stop();
      } catch {
        // Ignore already stopped source
      }
    }
    this.activeSources.clear();
    if (this.outputCtx) {
      this.nextPlaybackTime = this.outputCtx.currentTime;
    }
  }

  private schedulePcmPlayback(base64Data: string, mimeType?: string): void {
    if (!this.outputCtx || !this.gainNode || this.closed) return;

    const rateMatch = mimeType?.match(/rate=(\d+)/i);
    const sampleRate = rateMatch ? Number.parseInt(rateMatch[1], 10) : 24000;
    const bytes = base64ToUint8Array(base64Data);
    const int16 = new Int16Array(
      bytes.buffer,
      bytes.byteOffset,
      Math.floor(bytes.byteLength / 2)
    );
    if (int16.length === 0) return;

    const audioBuffer = this.outputCtx.createBuffer(1, int16.length, sampleRate);
    const channelData = audioBuffer.getChannelData(0);
    for (let i = 0; i < int16.length; i += 1) {
      channelData[i] = int16[i] / 32768;
    }

    const source = this.outputCtx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(this.gainNode);

    const startAt = Math.max(this.outputCtx.currentTime, this.nextPlaybackTime);
    this.nextPlaybackTime = startAt + audioBuffer.duration;
    this.activeSources.add(source);

    source.onended = () => {
      this.activeSources.delete(source);
      if (this.activeSources.size === 0 && !this.closed) {
        this.callbacks.onStatusChange(this.muted ? "muted" : "listening");
      }
    };

    source.start(startAt);
    this.callbacks.onStatusChange("speaking");
  }

  async connect(params: {
    ephemeralToken: string;
    model: string;
    voiceName: string;
    systemInstruction: string;
  }): Promise<void> {
    this.callbacks.onStatusChange("connecting");

    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    this.mediaStream = stream;

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

    this.inputCtx = new AudioCtx();
    this.outputCtx = new AudioCtx({ sampleRate: 24000 });
    this.gainNode = this.outputCtx.createGain();
    this.gainNode.gain.value = this.speakerEnabled ? this.volume : 0;

    this.analyserNode = this.inputCtx.createAnalyser();
    this.analyserNode.fftSize = 128;

    const micSource = this.inputCtx.createMediaStreamSource(stream);
    micSource.connect(this.analyserNode);

    // Connect output gain to destination (and a quiet mirror analyser if needed)
    this.gainNode.connect(this.outputCtx.destination);

    const ai = new GoogleGenAI({
      apiKey: params.ephemeralToken,
      httpOptions: { apiVersion: "v1alpha" },
    });

    this.session = await ai.live.connect({
      model: params.model,
      config: {
        responseModalities: [Modality.AUDIO],
        systemInstruction: params.systemInstruction,
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: {
              voiceName: params.voiceName,
            },
          },
        },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
      },
      callbacks: {
        onopen: () => {
          if (!this.closed) {
            this.callbacks.onStatusChange(this.muted ? "muted" : "listening");
          }
        },
        onmessage: (message: LiveServerMessage) => {
          if (this.closed) return;
          const serverContent = message.serverContent;
          if (!serverContent) return;

          if (serverContent.interrupted) {
            this.stopQueuedPlayback();
            this.callbacks.onStatusChange(this.muted ? "muted" : "listening");
          }

          if (serverContent.inputTranscription?.text) {
            this.callbacks.onUserTranscript(serverContent.inputTranscription.text);
            this.callbacks.onStatusChange("thinking");
          }

          if (serverContent.outputTranscription?.text) {
            this.callbacks.onAssistantTranscript(serverContent.outputTranscription.text);
          }

          if (serverContent.modelTurn?.parts) {
            for (const part of serverContent.modelTurn.parts) {
              if (part.inlineData?.data) {
                this.schedulePcmPlayback(
                  part.inlineData.data,
                  part.inlineData.mimeType
                );
              }
            }
          }

          if (serverContent.turnComplete && this.activeSources.size === 0) {
            this.callbacks.onStatusChange(this.muted ? "muted" : "listening");
          }
        },
        onerror: () => {
          if (!this.closed) {
            this.callbacks.onError("Live voice connection encountered an error.");
          }
        },
        onclose: () => {
          if (!this.closed) {
            this.close();
          }
        },
      },
    });

    const processor = this.inputCtx.createScriptProcessor(4096, 1, 1);
    this.processorNode = processor;
    const sampleRate = this.inputCtx.sampleRate;

    processor.onaudioprocess = (event) => {
      if (this.closed || this.muted || !this.session) return;
      const raw = event.inputBuffer.getChannelData(0);
      const resampled = downsampleTo16k(raw, sampleRate);
      const pcm16 = float32ToPcm16(resampled);
      const bytes = new Uint8Array(pcm16.buffer);

      try {
        this.session.sendRealtimeInput({
          audio: {
            data: uint8ArrayToBase64(bytes),
            mimeType: "audio/pcm;rate=16000",
          },
        });
      } catch {
        // Ignore transient send after socket closure
      }
    };

    micSource.connect(processor);
    processor.connect(this.inputCtx.destination);
  }

  sendOpeningPrompt(promptText: string): void {
    if (this.closed || !this.session) return;
    try {
      this.callbacks.onStatusChange("thinking");
      this.session.sendClientContent({
        turns: [{ role: "user", parts: [{ text: promptText }] }],
        turnComplete: true,
      });
    } catch {
      // Ignore transient send error
    }
  }

  close(): void {
    if (this.closed) return;
    this.closed = true;

    this.stopQueuedPlayback();

    if (this.processorNode) {
      this.processorNode.disconnect();
      this.processorNode.onaudioprocess = null;
      this.processorNode = null;
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach((track) => track.stop());
      this.mediaStream = null;
    }

    if (this.session) {
      try {
        this.session.close();
      } catch {
        // Ignore close error
      }
      this.session = null;
    }

    if (this.inputCtx) {
      this.inputCtx.close().catch(() => undefined);
      this.inputCtx = null;
    }

    if (this.outputCtx) {
      this.outputCtx.close().catch(() => undefined);
      this.outputCtx = null;
    }

    this.callbacks.onStatusChange("ended");
    this.callbacks.onClose();
  }
}
