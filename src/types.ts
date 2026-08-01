export interface TranscriptionSegment {
  id: string;
  startTime: number; // in seconds
  endTime: number;   // in seconds
  speaker: string;   // e.g. "Speaker 1", "Host", "Alice"
  text: string;
  confidence?: number;
  originalText?: string;
}

export interface Chapter {
  title: string;
  timestamp: string; // "01:23"
  seconds: number;   // 83
  summary: string;
}

export interface TranscriptionResult {
  title: string;
  duration: number; // in seconds
  languageDetected: string;
  targetLanguage: string;
  fullText: string;
  segments: TranscriptionSegment[];
  summary: string;
  keyTakeaways: string[];
  actionItems: string[];
  chapters: Chapter[];
  speakers: string[];
  sentiment: 'positive' | 'neutral' | 'negative' | 'mixed';
  wordCount: number;
  keywords: string[];
}

export type InputType = 'file' | 'youtube' | 'sample' | 'recording';

export interface VideoSource {
  type: InputType;
  url?: string;
  file?: File;
  title: string;
  mimeType?: string;
  youtubeId?: string;
  duration?: number;
  previewUrl?: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
}

export interface SampleVideo {
  id: string;
  title: string;
  category: string;
  durationStr: string;
  durationSec: number;
  thumbnail: string;
  url: string;
  type: 'file' | 'youtube';
  youtubeId?: string;
  description: string;
  presetData?: Partial<TranscriptionResult>;
}
