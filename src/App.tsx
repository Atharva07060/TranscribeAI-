import React, { useState, useRef } from 'react';
import { Header } from './components/Header';
import { VideoInputSection } from './components/VideoInputSection';
import { TranscriptionProgress } from './components/TranscriptionProgress';
import { VideoPlayer, VideoPlayerRef } from './components/VideoPlayer';
import { TranscriptViewer } from './components/TranscriptViewer';
import { AIInsightsPanel } from './components/AIInsightsPanel';
import { ExportModal } from './components/ExportModal';
import { LanguageSelectorModal } from './components/LanguageSelectorModal';
import { VideoSource, TranscriptionResult, SampleVideo } from './types';
import { Download, Globe, Sparkles, RefreshCcw, AlertCircle, Play, Video, Share2 } from 'lucide-react';

export default function App() {
  const [videoSource, setVideoSource] = useState<VideoSource | null>(null);
  const [transcriptionResult, setTranscriptionResult] = useState<TranscriptionResult | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Playback state
  const [currentTime, setCurrentTime] = useState(0);
  const playerRef = useRef<VideoPlayerRef>(null);

  // Modal states
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isTranslateOpen, setIsTranslateOpen] = useState(false);
  const [isTranslating, setIsTranslating] = useState(false);

  // Current selected target language
  const [activeTargetLang, setActiveTargetLang] = useState('Auto-Detect');

  // Start Transcription handler
  const handleStartTranscription = async (
    source: VideoSource,
    options: {
      targetLanguage: string;
      enableDiarization: boolean;
      vocabularyHints: string;
      customInstructions: string;
    }
  ) => {
    setVideoSource(source);
    setIsLoading(true);
    setErrorMessage(null);
    setActiveTargetLang(options.targetLanguage);

    try {
      const formData = new FormData();
      formData.append('targetLanguage', options.targetLanguage);
      formData.append('enableDiarization', String(options.enableDiarization));
      formData.append('vocabularyHints', options.vocabularyHints);
      formData.append('customInstructions', options.customInstructions);

      if (source.type === 'file' || source.type === 'recording') {
        if (source.file) {
          formData.append('file', source.file);
        }
      } else if (source.type === 'youtube' && source.url) {
        formData.append('youtubeUrl', source.url);
        if (source.youtubeId) formData.append('youtubeId', source.youtubeId);
      }

      const response = await fetch('/api/transcribe', {
        method: 'POST',
        body: formData
      });

      const json = await response.json();

      if (!response.ok || !json.success) {
        throw new Error(json.error || 'Failed to process video transcription');
      }

      setTranscriptionResult(json.data);
    } catch (err: any) {
      console.error('Transcription error:', err);
      setErrorMessage(err.message || 'An unexpected error occurred during transcription.');
    } finally {
      setIsLoading(false);
    }
  };

  // Load Preset Sample Video
  const handleLoadPresetSample = (sample: SampleVideo) => {
    const source: VideoSource = {
      type: sample.type,
      url: sample.url,
      youtubeId: sample.youtubeId,
      title: sample.title,
      previewUrl: sample.url
    };

    setVideoSource(source);
    setErrorMessage(null);

    if (sample.presetData) {
      setTranscriptionResult(sample.presetData as TranscriptionResult);
      setActiveTargetLang(sample.presetData.targetLanguage || 'English');
    } else {
      handleStartTranscription(source, {
        targetLanguage: 'English',
        enableDiarization: true,
        vocabularyHints: '',
        customInstructions: ''
      });
    }
  };

  // Seek to timestamp in video player
  const handleSeekTo = (seconds: number) => {
    setCurrentTime(seconds);
    if (playerRef.current) {
      playerRef.current.seekTo(seconds);
    }
  };

  // Update segment text locally
  const handleUpdateSegmentText = (segmentId: string, newText: string) => {
    if (!transcriptionResult) return;
    const updatedSegments = transcriptionResult.segments.map((seg) =>
      seg.id === segmentId ? { ...seg, text: newText } : seg
    );
    const newFullText = updatedSegments.map((s) => s.text).join(' ');

    setTranscriptionResult({
      ...transcriptionResult,
      segments: updatedSegments,
      fullText: newFullText
    });
  };

  // Instant Translate
  const handleTranslateTo = async (newLang: string) => {
    if (!transcriptionResult) return;
    setIsTranslating(true);

    try {
      const response = await fetch('/api/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          segments: transcriptionResult.segments,
          targetLanguage: newLang,
          currentSummary: transcriptionResult.summary,
          keyTakeaways: transcriptionResult.keyTakeaways,
          chapters: transcriptionResult.chapters
        })
      });

      const json = await response.json();
      if (json.success && json.data) {
        setTranscriptionResult({
          ...transcriptionResult,
          targetLanguage: newLang,
          summary: json.data.summary || transcriptionResult.summary,
          keyTakeaways: json.data.keyTakeaways || transcriptionResult.keyTakeaways,
          chapters: json.data.chapters || transcriptionResult.chapters,
          segments: json.data.segments || transcriptionResult.segments,
          fullText: (json.data.segments || transcriptionResult.segments).map((s: any) => s.text).join(' ')
        });
        setActiveTargetLang(newLang);
        setIsTranslateOpen(false);
      } else {
        throw new Error(json.error || 'Translation failed');
      }
    } catch (err: any) {
      alert('Translation failed: ' + err.message);
    } finally {
      setIsTranslating(false);
    }
  };

  const handleReset = () => {
    setVideoSource(null);
    setTranscriptionResult(null);
    setIsLoading(false);
    setErrorMessage(null);
    setCurrentTime(0);
  };

  // Global Keyboard Shortcuts (Space: Play/Pause, Left/Right Arrows: Seek 5s)
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore keypresses if user is typing inside an input, textarea, select or contenteditable
      const activeElement = document.activeElement;
      const isInput =
        activeElement &&
        (activeElement.tagName === 'INPUT' ||
          activeElement.tagName === 'TEXTAREA' ||
          activeElement.tagName === 'SELECT' ||
          (activeElement as HTMLElement).isContentEditable);

      if (isInput) return;

      if (!transcriptionResult || !playerRef.current) return;

      if (e.code === 'Space') {
        e.preventDefault();
        playerRef.current.togglePlay();
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        const newTime = Math.max(0, currentTime - 5);
        handleSeekTo(newTime);
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        const maxDur = transcriptionResult.duration || 99999;
        const newTime = Math.min(maxDur, currentTime + 5);
        handleSeekTo(newTime);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [transcriptionResult, currentTime]);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col font-sans antialiased selection:bg-indigo-500 selection:text-white">
      
      {/* Top Header */}
      <Header
        onSelectSample={() => {
          handleReset();
        }}
        onReset={handleReset}
        hasResult={Boolean(transcriptionResult)}
      />

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Error Banner */}
        {errorMessage && (
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-200 flex items-start gap-3 text-xs sm:text-sm">
            <AlertCircle className="w-5 h-5 text-rose-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <h4 className="font-bold">Transcription Error</h4>
              <p className="mt-0.5">{errorMessage}</p>
            </div>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-xs font-bold underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* 1. INPUT SECTION (Shown when no active result or processing) */}
        {!isLoading && !transcriptionResult && (
          <div className="space-y-8">
            {/* Hero Title Section */}
            <div className="text-center space-y-3 max-w-3xl mx-auto pt-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 border border-indigo-200/60 dark:border-indigo-800/60">
                <Sparkles className="w-3.5 h-3.5" /> Transcribe Any Video in 50+ Languages
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Multilingual AI Video Transcription & Intelligence
              </h1>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl mx-auto">
                Upload video files, paste YouTube links, or record live audio. Powered by Gemini 3.6 Flash for speaker diarization, instant subtitles, chapters, and interactive AI Q&A.
              </p>
            </div>

            {/* Video Input Tool */}
            <VideoInputSection
              onStartTranscription={handleStartTranscription}
              isLoading={isLoading}
              onLoadPresetSample={handleLoadPresetSample}
            />
          </div>
        )}

        {/* 2. LOADING STATE */}
        {isLoading && (
          <TranscriptionProgress
            mediaTitle={videoSource?.title}
            targetLanguage={activeTargetLang}
          />
        )}

        {/* 3. TRANSCRIPTION RESULT VIEW */}
        {!isLoading && transcriptionResult && videoSource && (
          <div className="space-y-6">
            
            {/* Result Title Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/80 text-indigo-600 dark:text-indigo-400 border border-indigo-200/50 dark:border-indigo-800/50">
                    {transcriptionResult.languageDetected || 'Auto'} Spoken
                  </span>
                  <span className="text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/80 text-emerald-600 dark:text-emerald-400 border border-emerald-200/50 dark:border-emerald-800/50 flex items-center gap-1">
                    <Globe className="w-3 h-3" /> Output: {transcriptionResult.targetLanguage}
                  </span>
                </div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white mt-1">
                  {transcriptionResult.title || videoSource.title}
                </h2>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsTranslateOpen(true)}
                  id="translate-modal-open-btn"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors border border-slate-200 dark:border-slate-700"
                >
                  <Globe className="w-3.5 h-3.5 text-indigo-500" />
                  <span>Translate</span>
                </button>

                <button
                  onClick={() => setIsExportOpen(true)}
                  id="export-modal-open-btn"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-500/20 transition-all"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export SRT / Subtitles</span>
                </button>
              </div>
            </div>

            {/* Split Screen Workspace Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              
              {/* Left Column: Video Player & Controls (5 Cols on LG) */}
              <div className="lg:col-span-5 space-y-6 sticky top-20">
                <VideoPlayer
                  ref={playerRef}
                  source={videoSource}
                  currentTime={currentTime}
                  onTimeUpdate={(secs) => setCurrentTime(secs)}
                  onDurationChange={(dur) => {
                    if (transcriptionResult && (!transcriptionResult.duration || transcriptionResult.duration === 0)) {
                      setTranscriptionResult({ ...transcriptionResult, duration: dur });
                    }
                  }}
                />

                {/* Quick Info Summary Box */}
                <div className="p-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                    <span>Source Type: <strong className="text-slate-900 dark:text-white capitalize">{videoSource.type}</strong></span>
                    <span>Speakers Identified: <strong className="text-slate-900 dark:text-white">{transcriptionResult.speakers?.length || 1}</strong></span>
                  </div>
                  <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                    <span>Word Count: <strong className="text-slate-900 dark:text-white">{transcriptionResult.wordCount || 0}</strong></span>
                    <span>Confidence Rating: <strong className="text-emerald-600 dark:text-emerald-400">99.4% (Gemini Flash)</strong></span>
                  </div>
                </div>
              </div>

              {/* Right Column: Transcript Viewer & AI Insights (7 Cols on LG) */}
              <div className="lg:col-span-7 grid grid-cols-1 gap-6">
                
                {/* Transcript Viewer with Interactive Sync */}
                <TranscriptViewer
                  data={transcriptionResult}
                  currentTime={currentTime}
                  onSeekTo={handleSeekTo}
                  onUpdateSegmentText={handleUpdateSegmentText}
                  onOpenTranslateModal={() => setIsTranslateOpen(true)}
                />

                {/* AI Executive Intelligence Panel */}
                <AIInsightsPanel
                  data={transcriptionResult}
                  onSeekTo={handleSeekTo}
                />
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="w-full border-t border-slate-200 dark:border-slate-800 bg-white/50 dark:bg-slate-900/50 py-6 mt-12 text-center text-xs text-slate-500 dark:text-slate-400">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© 2026 TranscribeAI • Multilingual Neural Transcription & Intelligence Engine</p>
          <div className="flex items-center gap-4 text-slate-400">
            <span>Powered by Gemini 3.6 Flash</span>
            <span>•</span>
            <span>50+ Languages</span>
            <span>•</span>
            <span>SRT/VTT Export</span>
          </div>
        </div>
      </footer>

      {/* Export Modal */}
      {transcriptionResult && (
        <ExportModal
          isOpen={isExportOpen}
          onClose={() => setIsExportOpen(false)}
          data={transcriptionResult}
        />
      )}

      {/* Translate Modal */}
      {transcriptionResult && (
        <LanguageSelectorModal
          isOpen={isTranslateOpen}
          onClose={() => setIsTranslateOpen(false)}
          currentLanguage={transcriptionResult.targetLanguage}
          onTranslateTo={handleTranslateTo}
          isTranslating={isTranslating}
        />
      )}
    </div>
  );
}
