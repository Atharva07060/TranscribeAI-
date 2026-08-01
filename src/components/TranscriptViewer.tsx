import React, { useState, useMemo } from 'react';
import { 
  Play, 
  Search, 
  User, 
  Edit3, 
  Copy, 
  Check, 
  Sparkles, 
  Filter, 
  FileText, 
  Clock, 
  Code2, 
  AlignLeft,
  Volume2
} from 'lucide-react';
import { TranscriptionSegment, TranscriptionResult } from '../types';

interface TranscriptViewerProps {
  data: TranscriptionResult;
  currentTime: number;
  onSeekTo: (seconds: number) => void;
  onUpdateSegmentText: (segmentId: string, newText: string) => void;
  onOpenTranslateModal: () => void;
}

type ViewMode = 'segments' | 'speakers' | 'paragraphs' | 'srt' | 'vtt';

export const TranscriptViewer: React.FC<TranscriptViewerProps> = ({
  data,
  currentTime,
  onSeekTo,
  onUpdateSegmentText,
  onOpenTranslateModal
}) => {
  const [viewMode, setViewMode] = useState<ViewMode>('segments');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSpeaker, setSelectedSpeaker] = useState<string>('All');
  const [editingSegmentId, setEditingSegmentId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [copied, setCopied] = useState(false);

  // Active segment detection based on current player time
  const activeSegmentId = useMemo(() => {
    const found = data.segments.find(
      (seg) => currentTime >= seg.startTime && currentTime <= seg.endTime + 0.5
    );
    return found ? found.id : null;
  }, [currentTime, data.segments]);

  // Filtered segments
  const filteredSegments = useMemo(() => {
    return data.segments.filter((seg) => {
      const matchesSearch = seg.text.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            seg.speaker.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesSpeaker = selectedSpeaker === 'All' || seg.speaker === selectedSpeaker;
      return matchesSearch && matchesSpeaker;
    });
  }, [data.segments, searchQuery, selectedSpeaker]);

  // Format seconds to SRT time format: HH:MM:SS,mmm
  const formatSrtTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const millis = Math.floor((seconds % 1) * 1000);
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')},${millis.toString().padStart(3, '0')}`;
  };

  // Format seconds to display MM:SS
  const formatDisplayTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Generate SRT text string
  const srtContent = useMemo(() => {
    return data.segments.map((seg, idx) => {
      return `${idx + 1}\n${formatSrtTime(seg.startTime)} --> ${formatSrtTime(seg.endTime)}\n[${seg.speaker}] ${seg.text}\n`;
    }).join('\n');
  }, [data.segments]);

  // Generate WebVTT text string
  const vttContent = useMemo(() => {
    return `WEBVTT\n\n` + data.segments.map((seg, idx) => {
      return `${idx + 1}\n${formatSrtTime(seg.startTime).replace(',', '.')} --> ${formatSrtTime(seg.endTime).replace(',', '.')}\n<v ${seg.speaker}>${seg.text}\n`;
    }).join('\n');
  }, [data.segments]);

  // Copy to clipboard
  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Start Editing Segment
  const startEditing = (seg: TranscriptionSegment) => {
    setEditingSegmentId(seg.id);
    setEditingText(seg.text);
  };

  const saveEditing = (segId: string) => {
    if (editingText.trim()) {
      onUpdateSegmentText(segId, editingText);
    }
    setEditingSegmentId(null);
  };

  // Highlight search term in text
  const renderHighlightedText = (text: string) => {
    if (!searchQuery.trim()) return text;
    const query = searchQuery.trim();
    const parts = text.split(new RegExp(`(${query.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, '\\$&')})`, 'gi'));
    return (
      <span>
        {parts.map((part, index) =>
          part.toLowerCase() === query.toLowerCase() ? (
            <mark key={index} className="bg-amber-300 dark:bg-amber-700 dark:text-white px-0.5 rounded font-bold">
              {part}
            </mark>
          ) : (
            part
          )
        )}
      </span>
    );
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xl overflow-hidden flex flex-col h-full">
      
      {/* Top Controls Toolbar */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          
          {/* View Mode Selector Tabs */}
          <div className="flex items-center gap-1 bg-slate-200/60 dark:bg-slate-800 p-1 rounded-xl text-xs font-semibold">
            <button
              onClick={() => setViewMode('segments')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                viewMode === 'segments'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>Timestamped</span>
            </button>

            <button
              onClick={() => setViewMode('speakers')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                viewMode === 'speakers'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              <span>By Speaker</span>
            </button>

            <button
              onClick={() => setViewMode('paragraphs')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                viewMode === 'paragraphs'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <AlignLeft className="w-3.5 h-3.5" />
              <span>Full Text</span>
            </button>

            <button
              onClick={() => setViewMode('srt')}
              className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 ${
                viewMode === 'srt'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>SRT Subtitles</span>
            </button>
          </div>

          {/* Quick Language Switcher & Copy */}
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenTranslateModal}
              id="translate-transcript-btn"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 dark:text-indigo-400 dark:bg-indigo-950/60 dark:hover:bg-indigo-900/80 border border-indigo-200/60 dark:border-indigo-800 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Translate ({data.targetLanguage})</span>
            </button>

            <button
              onClick={() => handleCopy(viewMode === 'srt' ? srtContent : viewMode === 'vtt' ? vttContent : data.fullText)}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors"
              title="Copy to Clipboard"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Search & Speaker Filter Bar (For Segment & Speaker views) */}
        {(viewMode === 'segments' || viewMode === 'speakers') && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
            <div className="relative sm:col-span-2">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search words, phrases, or names..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-8 pr-8 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-xs font-bold"
                  title="Clear search"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Speaker Filter Dropdown */}
            {data.speakers && data.speakers.length > 0 && (
              <select
                value={selectedSpeaker}
                onChange={(e) => setSelectedSpeaker(e.target.value)}
                className="px-3 py-1.5 text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
              >
                <option value="All">All Speakers ({data.speakers.length})</option>
                {data.speakers.map((spk) => (
                  <option key={spk} value={spk}>{spk}</option>
                ))}
              </select>
            )}
          </div>
        )}
      </div>

      {/* Main Transcript Content Area */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-3 max-h-[600px] min-h-[400px]">
        
        {/* VIEW MODE 1: TIMESTAMPED SEGMENTS */}
        {viewMode === 'segments' && (
          <div className="space-y-3">
            {filteredSegments.length === 0 ? (
              <div className="text-center py-12 text-slate-400 text-xs">
                No matching transcript segments found.
              </div>
            ) : (
              filteredSegments.map((seg) => {
                const isActive = activeSegmentId === seg.id;
                const isEditing = editingSegmentId === seg.id;

                return (
                  <div
                    key={seg.id}
                    className={`group p-3.5 rounded-xl border transition-all ${
                      isActive
                        ? 'bg-indigo-50/80 dark:bg-indigo-950/50 border-indigo-500 shadow-md ring-2 ring-indigo-500/20'
                        : 'bg-white dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3 mb-1.5">
                      <div className="flex items-center gap-2">
                        {/* Play Jump Trigger Button */}
                        <button
                          onClick={() => onSeekTo(seg.startTime)}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-mono font-bold transition-colors ${
                            isActive
                              ? 'bg-indigo-600 text-white shadow-sm'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-indigo-600 hover:text-white'
                          }`}
                        >
                          <Play className="w-2.5 h-2.5 fill-current" />
                          <span>{formatDisplayTime(seg.startTime)}</span>
                        </button>

                        {/* Speaker Badge */}
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-700/60 px-2 py-0.5 rounded-md">
                          <User className="w-3 h-3 text-slate-400" />
                          <span>{seg.speaker}</span>
                        </span>

                        {isActive && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 animate-pulse">
                            <Volume2 className="w-3 h-3" /> Playing
                          </span>
                        )}
                      </div>

                      {/* Edit Button */}
                      <button
                        onClick={() => startEditing(seg)}
                        className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-indigo-600 transition-opacity"
                        title="Edit transcript text"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {/* Segment Spoken Text */}
                    {isEditing ? (
                      <div className="mt-2 space-y-2">
                        <textarea
                          value={editingText}
                          onChange={(e) => setEditingText(e.target.value)}
                          className="w-full p-2 text-xs bg-white dark:bg-slate-900 border border-indigo-500 rounded-lg text-slate-900 dark:text-white focus:outline-none"
                          rows={2}
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => setEditingSegmentId(null)}
                            className="px-2.5 py-1 text-[11px] font-semibold text-slate-500 hover:underline"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => saveEditing(seg.id)}
                            className="px-3 py-1 text-[11px] font-bold text-white bg-indigo-600 rounded-md hover:bg-indigo-700"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p 
                        onClick={() => onSeekTo(seg.startTime)}
                        className={`text-xs sm:text-sm leading-relaxed cursor-pointer ${
                          isActive 
                            ? 'font-semibold text-indigo-950 dark:text-indigo-100' 
                            : 'text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        {renderHighlightedText(seg.text)}
                      </p>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* VIEW MODE 2: BY SPEAKER */}
        {viewMode === 'speakers' && (
          <div className="space-y-4">
            {filteredSegments.map((seg) => (
              <div key={seg.id} className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-6 h-6 rounded-full bg-indigo-100 dark:bg-indigo-900 text-indigo-600 dark:text-indigo-300 flex items-center justify-center text-xs font-bold">
                    {seg.speaker.charAt(0)}
                  </div>
                  <span className="font-bold text-xs text-slate-900 dark:text-white">{seg.speaker}</span>
                  <button
                    onClick={() => onSeekTo(seg.startTime)}
                    className="ml-auto text-[11px] font-mono font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                  >
                    [{formatDisplayTime(seg.startTime)}]
                  </button>
                </div>
                <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed pl-8">
                  {renderHighlightedText(seg.text)}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* VIEW MODE 3: FULL PARAGRAPH TEXT */}
        {viewMode === 'paragraphs' && (
          <div className="p-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/20 text-slate-800 dark:text-slate-200 text-xs sm:text-sm leading-relaxed space-y-4 font-sans whitespace-pre-wrap">
            {data.fullText || data.segments.map((s) => s.text).join(' ')}
          </div>
        )}

        {/* VIEW MODE 4: SRT SUBTITLES */}
        {viewMode === 'srt' && (
          <div className="p-4 rounded-xl bg-slate-950 text-slate-300 font-mono text-xs overflow-x-auto whitespace-pre leading-relaxed border border-slate-800 select-all">
            {srtContent}
          </div>
        )}
      </div>

      {/* Bottom Footer Statistics */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-[11px] text-slate-500 dark:text-slate-400 flex items-center justify-between">
        <span>Segments: <strong>{data.segments.length}</strong></span>
        <span>Word Count: <strong>{data.wordCount || data.fullText.split(/\s+/).length} words</strong></span>
        <span>Original Spoken: <strong>{data.languageDetected}</strong></span>
      </div>
    </div>
  );
};
