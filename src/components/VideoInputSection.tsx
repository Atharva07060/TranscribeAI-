import React, { useState, useRef, useEffect } from 'react';
import { 
  Upload, 
  Youtube, 
  Mic, 
  Video, 
  Sparkles, 
  Globe, 
  Users, 
  Sliders, 
  FileCheck, 
  CheckCircle2, 
  AlertCircle,
  Play,
  Square,
  RefreshCw,
  Search,
  BookOpen
} from 'lucide-react';
import { VideoSource, InputType, SampleVideo } from '../types';
import { SUPPORTED_LANGUAGES, LanguageOption } from '../data/languages';
import { SAMPLE_VIDEOS } from '../data/samples';

interface VideoInputSectionProps {
  onStartTranscription: (source: VideoSource, options: {
    targetLanguage: string;
    enableDiarization: boolean;
    vocabularyHints: string;
    customInstructions: string;
  }) => void;
  isLoading: boolean;
  onLoadPresetSample?: (sample: SampleVideo) => void;
}

export const VideoInputSection: React.FC<VideoInputSectionProps> = ({
  onStartTranscription,
  isLoading,
  onLoadPresetSample
}) => {
  const [activeTab, setActiveTab] = useState<InputType>('file');

  // File Upload State
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // YouTube State
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [youtubeId, setYoutubeId] = useState<string | null>(null);
  const [youtubeMeta, setYoutubeMeta] = useState<{ title?: string; thumbnail?: string } | null>(null);
  const [isFetchingYt, setIsFetchingYt] = useState(false);

  // Recording State
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [recordedUrl, setRecordedUrl] = useState<string | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const liveVideoRef = useRef<HTMLVideoElement>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<any>(null);

  // Transcription Options State
  const [targetLanguage, setTargetLanguage] = useState<string>('Auto-Detect');
  const [langSearch, setLangSearch] = useState('');
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);
  const [enableDiarization, setEnableDiarization] = useState(true);
  const [vocabularyHints, setVocabularyHints] = useState('');
  const [customInstructions, setCustomInstructions] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Parse YouTube URL on change
  useEffect(() => {
    const trimmed = youtubeUrl.trim();
    if (!trimmed) {
      setYoutubeId(null);
      setYoutubeMeta(null);
      return;
    }

    // Check raw 11-character ID or YouTube link formats
    let extractedId: string | null = null;
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
      extractedId = trimmed;
    } else {
      const regExp = /(?:youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|shorts\/|live\/)([^#&?]{11})/;
      const match = trimmed.match(regExp);
      if (match) {
        extractedId = match[1];
      }
    }

    if (extractedId) {
      setYoutubeId(extractedId);
      setIsFetchingYt(true);

      // Fetch metadata from backend
      fetch('/api/youtube-info', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: youtubeUrl })
      })
        .then((res) => res.json())
        .then((data) => {
          if (data.youtubeId) {
            setYoutubeMeta({
              title: data.title,
              thumbnail: data.thumbnail
            });
          }
        })
        .catch(() => {
          setYoutubeMeta({
            title: `YouTube Video (${extractedId})`,
            thumbnail: `https://img.youtube.com/vi/${extractedId}/hqdefault.jpg`
          });
        })
        .finally(() => setIsFetchingYt(false));
    } else {
      setYoutubeId(null);
      setYoutubeMeta({
        title: `Media Link: ${trimmed}`,
        thumbnail: undefined
      });
    }
  }, [youtubeUrl]);

  // File Change Handler
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setSelectedFile(file);
      setFilePreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      setSelectedFile(file);
      setFilePreviewUrl(URL.createObjectURL(file));
    }
  };

  // Recording Handlers
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });
      mediaStreamRef.current = stream;
      if (liveVideoRef.current) {
        liveVideoRef.current.srcObject = stream;
        liveVideoRef.current.play();
      }

      recordingChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          recordingChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(recordingChunksRef.current, { type: 'video/webm' });
        setRecordedBlob(blob);
        setRecordedUrl(URL.createObjectURL(blob));
        // Stop all stream tracks
        stream.getTracks().forEach((track) => track.stop());
      };

      mediaRecorder.start(1000);
      setIsRecording(true);
      setRecordingSeconds(0);

      timerIntervalRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.error('Error accessing microphone/camera:', err);
      alert('Could not access microphone or camera. Please verify frame permissions.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      clearInterval(timerIntervalRef.current);
    }
  };

  const resetRecording = () => {
    stopRecording();
    setRecordedBlob(null);
    setRecordedUrl(null);
    setRecordingSeconds(0);
  };

  // Language selection filtering
  const filteredLanguages = SUPPORTED_LANGUAGES.filter((l) =>
    l.name.toLowerCase().includes(langSearch.toLowerCase()) ||
    l.nativeName.toLowerCase().includes(langSearch.toLowerCase())
  );

  const selectedLangObj = SUPPORTED_LANGUAGES.find((l) => l.name === targetLanguage) || SUPPORTED_LANGUAGES[0];

  // Submit Handler
  const handleSubmit = () => {
    const options = {
      targetLanguage,
      enableDiarization,
      vocabularyHints,
      customInstructions
    };

    if (activeTab === 'file' && selectedFile) {
      onStartTranscription({
        type: 'file',
        file: selectedFile,
        title: selectedFile.name,
        previewUrl: filePreviewUrl || undefined
      }, options);
    } else if (activeTab === 'youtube' && (youtubeId || youtubeUrl.trim())) {
      onStartTranscription({
        type: 'youtube',
        youtubeId: youtubeId || undefined,
        url: youtubeUrl.trim(),
        title: youtubeMeta?.title || (youtubeId ? `YouTube Video (${youtubeId})` : `Media Link`)
      }, options);
    } else if (activeTab === 'recording' && recordedBlob) {
      const recordedFile = new File([recordedBlob], `Live_Recording_${Date.now()}.webm`, { type: 'video/webm' });
      onStartTranscription({
        type: 'recording',
        file: recordedFile,
        title: `Live Recording (${recordingSeconds}s)`,
        previewUrl: recordedUrl || undefined
      }, options);
    }
  };

  const canSubmit =
    (activeTab === 'file' && selectedFile !== null) ||
    (activeTab === 'youtube' && (youtubeId !== null || youtubeUrl.trim().length > 5)) ||
    (activeTab === 'recording' && recordedBlob !== null);

  return (
    <div className="w-full max-w-5xl mx-auto space-y-6">
      {/* Main Container */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-none overflow-hidden transition-all">
        
        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 p-2 gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('file')}
            id="tab-file-upload"
            className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              activeTab === 'file'
                ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200/80 dark:border-slate-700'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50'
            }`}
          >
            <Upload className="w-4 h-4" />
            <span>Upload File (MP4, MP3, etc.)</span>
          </button>

          <button
            onClick={() => setActiveTab('youtube')}
            id="tab-youtube-link"
            className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              activeTab === 'youtube'
                ? 'bg-white dark:bg-slate-800 text-red-600 dark:text-red-400 shadow-sm border border-slate-200/80 dark:border-slate-700'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50'
            }`}
          >
            <Youtube className="w-4 h-4 text-red-500" />
            <span>YouTube Link</span>
          </button>

          <button
            onClick={() => setActiveTab('recording')}
            id="tab-live-record"
            className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              activeTab === 'recording'
                ? 'bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 shadow-sm border border-slate-200/80 dark:border-slate-700'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50'
            }`}
          >
            <Mic className="w-4 h-4 text-rose-500" />
            <span>Record Live Video/Audio</span>
          </button>

          <button
            onClick={() => setActiveTab('sample')}
            id="tab-samples"
            className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
              activeTab === 'sample'
                ? 'bg-white dark:bg-slate-800 text-emerald-600 dark:text-emerald-400 shadow-sm border border-slate-200/80 dark:border-slate-700'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/50'
            }`}
          >
            <BookOpen className="w-4 h-4 text-emerald-500" />
            <span>Preset Samples</span>
          </button>
        </div>

        {/* Tab Contents */}
        <div className="p-6 sm:p-8">
          
          {/* 1. FILE UPLOAD TAB */}
          {activeTab === 'file' && (
            <div className="space-y-4">
              <input
                ref={fileInputRef}
                type="file"
                accept="video/*,audio/*,.mp4,.webm,.mov,.avi,.mkv,.mp3,.wav,.m4a,.flac,.aac"
                className="hidden"
                onChange={handleFileSelect}
                id="file-input-field"
              />

              <div
                onDragOver={handleDragOver}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                id="file-dropzone"
                className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
                  selectedFile
                    ? 'border-indigo-500 bg-indigo-50/30 dark:bg-indigo-950/20'
                    : 'border-slate-300 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 bg-slate-50/50 dark:bg-slate-800/20'
                }`}
              >
                {selectedFile ? (
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-14 h-14 rounded-2xl bg-indigo-100 dark:bg-indigo-900/50 flex items-center justify-center text-indigo-600 dark:text-indigo-400">
                      <FileCheck className="w-8 h-8" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-base">
                        {selectedFile.name}
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB • {selectedFile.type || 'Media File'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedFile(null);
                        setFilePreviewUrl(null);
                      }}
                      className="text-xs font-semibold text-rose-500 hover:underline mt-2"
                    >
                      Choose Different File
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-16 h-16 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shadow-inner">
                      <Upload className="w-8 h-8" />
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 dark:text-white text-base">
                        Drag and drop your video or audio file here
                      </h4>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Supports MP4, WEBM, MOV, MP3, WAV, M4A, FLAC up to 100MB
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-4 py-2 rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-500/20 hover:bg-indigo-700 transition-colors">
                      Browse Local Files
                    </span>
                  </div>
                )}
              </div>

              {/* Video Preview if file selected */}
              {filePreviewUrl && selectedFile?.type.startsWith('video/') && (
                <div className="mt-4 rounded-xl overflow-hidden bg-black max-h-64 flex justify-center">
                  <video src={filePreviewUrl} controls className="max-h-64 object-contain" />
                </div>
              )}
            </div>
          )}

          {/* 2. YOUTUBE TAB */}
          {activeTab === 'youtube' && (
            <div className="space-y-4">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Paste YouTube Link
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-red-500">
                  <Youtube className="w-5 h-5" />
                </div>
                <input
                  type="url"
                  placeholder="https://www.youtube.com/watch?v=... or https://youtu.be/..."
                  value={youtubeUrl}
                  onChange={(e) => setYoutubeUrl(e.target.value)}
                  id="youtube-url-input"
                  className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              {/* YouTube Preview Card */}
              {youtubeId && (
                <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 flex flex-col sm:flex-row items-center gap-4">
                  <div className="w-full sm:w-44 h-28 rounded-lg overflow-hidden bg-black relative flex-shrink-0">
                    <img
                      src={youtubeMeta?.thumbnail || `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`}
                      alt="YouTube Thumbnail"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg">
                        <Play className="w-5 h-5 fill-white ml-0.5" />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1 text-center sm:text-left flex-1">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/50 px-2 py-0.5 rounded-md border border-red-200/50 dark:border-red-800/50">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Valid YouTube Link Detected
                    </div>
                    <h5 className="font-bold text-slate-900 dark:text-white text-sm line-clamp-2">
                      {youtubeMeta?.title || `YouTube Video ID: ${youtubeId}`}
                    </h5>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      ID: <code className="bg-slate-200 dark:bg-slate-700 px-1 py-0.5 rounded text-[11px]">{youtubeId}</code>
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 3. LIVE RECORDING TAB */}
          {activeTab === 'recording' && (
            <div className="space-y-4 text-center">
              <div className="relative max-w-md mx-auto aspect-video rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 flex items-center justify-center shadow-lg">
                {!recordedUrl ? (
                  <video
                    ref={liveVideoRef}
                    muted
                    playsInline
                    className={`w-full h-full object-cover ${isRecording ? 'block' : 'hidden'}`}
                  />
                ) : (
                  <video
                    src={recordedUrl}
                    controls
                    className="w-full h-full object-cover"
                  />
                )}

                {!isRecording && !recordedUrl && (
                  <div className="p-6 text-slate-400 space-y-2">
                    <Video className="w-12 h-12 mx-auto text-slate-600" />
                    <p className="text-xs">Click Start Recording to record video or audio using your camera and microphone.</p>
                  </div>
                )}

                {isRecording && (
                  <div className="absolute top-3 left-3 bg-red-600/90 text-white text-xs font-bold px-3 py-1 rounded-full flex items-center gap-2 animate-pulse shadow-md">
                    <div className="w-2.5 h-2.5 rounded-full bg-white" />
                    <span>Recording: {Math.floor(recordingSeconds / 60).toString().padStart(2, '0')}:{(recordingSeconds % 60).toString().padStart(2, '0')}</span>
                  </div>
                )}
              </div>

              {/* Controls */}
              <div className="flex items-center justify-center gap-3 pt-2">
                {!isRecording && !recordedBlob && (
                  <button
                    onClick={startRecording}
                    id="start-recording-btn"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 shadow-md shadow-rose-500/20 transition-all"
                  >
                    <Mic className="w-4 h-4" /> Start Recording
                  </button>
                )}

                {isRecording && (
                  <button
                    onClick={stopRecording}
                    id="stop-recording-btn"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-slate-900 dark:bg-white dark:text-slate-900 hover:bg-slate-800 transition-all shadow-md"
                  >
                    <Square className="w-4 h-4 fill-current" /> Stop Recording
                  </button>
                )}

                {recordedBlob && (
                  <button
                    onClick={resetRecording}
                    id="re-record-btn"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Record Again
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 4. PRESET SAMPLES TAB */}
          {activeTab === 'sample' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {SAMPLE_VIDEOS.map((sample) => (
                <div
                  key={sample.id}
                  onClick={() => onLoadPresetSample && onLoadPresetSample(sample)}
                  className="group cursor-pointer rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 hover:border-indigo-500 dark:hover:border-indigo-500 p-3 transition-all hover:shadow-lg flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="relative aspect-video rounded-lg overflow-hidden bg-slate-900">
                      <img
                        src={sample.thumbnail}
                        alt={sample.title}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <span className="absolute bottom-2 right-2 bg-black/80 text-white text-[10px] font-bold px-1.5 py-0.5 rounded">
                        {sample.durationStr}
                      </span>
                    </div>
                    <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded">
                      {sample.category}
                    </span>
                    <h5 className="font-bold text-slate-900 dark:text-white text-xs line-clamp-2">
                      {sample.title}
                    </h5>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                      {sample.description}
                    </p>
                  </div>

                  <div className="mt-3 pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                    <span>Instant Transcribe</span>
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* LANGUAGE & TRANSCRIPTION OPTIONS BAR */}
          {activeTab !== 'sample' && (
            <div className="mt-6 pt-6 border-t border-slate-200 dark:border-slate-800 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                
                {/* Target Language Dropdown */}
                <div className="relative space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-indigo-500" /> Output / Target Language
                    </span>
                    <span className="text-[10px] text-slate-400">50+ Languages Supported</span>
                  </label>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setIsLangDropdownOpen(!isLangDropdownOpen)}
                      id="language-select-trigger"
                      className="w-full flex items-center justify-between px-3.5 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-medium text-slate-900 dark:text-white hover:border-indigo-500 transition-colors"
                    >
                      <span className="flex items-center gap-2">
                        <span className="text-base">{selectedLangObj.flag}</span>
                        <span className="font-semibold">{selectedLangObj.name}</span>
                        <span className="text-slate-400 text-[11px]">({selectedLangObj.nativeName})</span>
                      </span>
                      <Sliders className="w-3.5 h-3.5 text-slate-400" />
                    </button>

                    {/* Dropdown Menu */}
                    {isLangDropdownOpen && (
                      <div className="absolute z-50 mt-1 w-full max-h-60 overflow-y-auto bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl p-2 space-y-1">
                        <div className="relative mb-2">
                          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                          <input
                            type="text"
                            placeholder="Search language..."
                            value={langSearch}
                            onChange={(e) => setLangSearch(e.target.value)}
                            className="w-full pl-8 pr-3 py-1.5 bg-slate-100 dark:bg-slate-900 text-xs rounded-lg border-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white"
                          />
                        </div>

                        {filteredLanguages.map((lang) => (
                          <div
                            key={lang.code}
                            onClick={() => {
                              setTargetLanguage(lang.name);
                              setIsLangDropdownOpen(false);
                            }}
                            className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs cursor-pointer transition-colors ${
                              targetLanguage === lang.name
                                ? 'bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 font-bold'
                                : 'hover:bg-slate-100 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <span>{lang.flag}</span>
                              <span>{lang.name}</span>
                            </span>
                            <span className="text-[10px] text-slate-400">{lang.nativeName}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Speaker Diarization Switch */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-violet-500" /> Speaker Identification
                  </label>
                  <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl">
                    <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
                      Separate speakers (Host, Guest, Speaker 1, etc.)
                    </span>
                    <input
                      type="checkbox"
                      checked={enableDiarization}
                      onChange={(e) => setEnableDiarization(e.target.checked)}
                      id="diarization-checkbox"
                      className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 border-slate-300"
                    />
                  </div>
                </div>
              </div>

              {/* Advanced Options Toggle */}
              <div>
                <button
                  type="button"
                  onClick={() => setShowAdvanced(!showAdvanced)}
                  className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                >
                  <Sliders className="w-3 h-3" />
                  <span>{showAdvanced ? 'Hide Advanced Settings' : 'Show Advanced Settings (Custom Jargon & Hints)'}</span>
                </button>

                {showAdvanced && (
                  <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-800">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Domain Vocabulary / Jargon
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Gemini, Quantum, Microservices, Kubernetes"
                        value={vocabularyHints}
                        onChange={(e) => setVocabularyHints(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                        Custom AI Formatting Prompt
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Format technical terms in uppercase"
                        value={customInstructions}
                        onChange={(e) => setCustomInstructions(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* START TRANSCRIBING BUTTON */}
              <div className="pt-2">
                <button
                  onClick={handleSubmit}
                  disabled={!canSubmit || isLoading}
                  id="start-transcription-btn"
                  className={`w-full py-3.5 px-6 rounded-xl font-bold text-sm text-white shadow-lg transition-all flex items-center justify-center gap-2 ${
                    canSubmit && !isLoading
                      ? 'bg-gradient-to-r from-indigo-600 via-indigo-700 to-violet-600 hover:from-indigo-700 hover:to-violet-700 shadow-indigo-500/25 cursor-pointer hover:scale-[1.01]'
                      : 'bg-slate-300 dark:bg-slate-800 text-slate-500 cursor-not-allowed shadow-none'
                  }`}
                >
                  <Sparkles className="w-5 h-5 fill-white/20" />
                  <span>Start AI Multilingual Transcription</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
