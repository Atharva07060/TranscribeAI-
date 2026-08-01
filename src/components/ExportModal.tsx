import React, { useState } from 'react';
import { Download, X, Copy, Check, FileCode, FileText, Sparkles } from 'lucide-react';
import { TranscriptionResult } from '../types';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: TranscriptionResult;
}

export const ExportModal: React.FC<ExportModalProps> = ({ isOpen, onClose, data }) => {
  const [format, setFormat] = useState<'srt' | 'vtt' | 'txt' | 'json' | 'md'>('srt');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  // Format Helpers
  const formatSrtTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    const millis = Math.floor((seconds % 1) * 1000);
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')},${millis.toString().padStart(3, '0')}`;
  };

  const generateExportContent = () => {
    if (format === 'srt') {
      return data.segments.map((seg, idx) => {
        return `${idx + 1}\n${formatSrtTime(seg.startTime)} --> ${formatSrtTime(seg.endTime)}\n[${seg.speaker}] ${seg.text}\n`;
      }).join('\n');
    }

    if (format === 'vtt') {
      return `WEBVTT\n\n` + data.segments.map((seg, idx) => {
        return `${idx + 1}\n${formatSrtTime(seg.startTime).replace(',', '.')} --> ${formatSrtTime(seg.endTime).replace(',', '.')}\n<v ${seg.speaker}>${seg.text}\n`;
      }).join('\n');
    }

    if (format === 'txt') {
      return data.segments.map((seg) => `[${seg.speaker}] ${seg.text}`).join('\n\n');
    }

    if (format === 'json') {
      return JSON.stringify(data, null, 2);
    }

    if (format === 'md') {
      return `# ${data.title}\n\n` +
        `**Spoken Language**: ${data.languageDetected}\n` +
        `**Target Language**: ${data.targetLanguage}\n\n` +
        `## Executive Summary\n${data.summary}\n\n` +
        `## Key Takeaways\n${(data.keyTakeaways || []).map((kt) => `- ${kt}`).join('\n')}\n\n` +
        `## Transcript\n` +
        data.segments.map((seg) => `* **[${seg.speaker}]**: ${seg.text}`).join('\n');
    }

    return '';
  };

  const exportContent = generateExportContent();

  const handleDownload = () => {
    const blob = new Blob([exportContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${data.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.${format}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(exportContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-xl overflow-hidden p-6 space-y-5">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">Export Transcript</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Download subtitles, markdown report, or text</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Format Selectors */}
        <div className="grid grid-cols-5 gap-2">
          {[
            { id: 'srt', label: '.SRT', icon: FileCode, desc: 'Subtitles' },
            { id: 'vtt', label: '.VTT', icon: FileCode, desc: 'Web VTT' },
            { id: 'txt', label: '.TXT', icon: FileText, desc: 'Plain Text' },
            { id: 'md', label: '.MD', icon: Sparkles, desc: 'Markdown' },
            { id: 'json', label: '.JSON', icon: FileCode, desc: 'Data' }
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setFormat(item.id as any)}
              className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-1 ${
                format === item.id
                  ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-500 text-indigo-600 dark:text-indigo-400 font-bold shadow-sm'
                  : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
              }`}
            >
              <item.icon className="w-4 h-4" />
              <span className="text-xs font-bold">{item.label}</span>
              <span className="text-[9px] text-slate-400">{item.desc}</span>
            </button>
          ))}
        </div>

        {/* Preview Codebox */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
            Export Preview
          </label>
          <div className="p-3 bg-slate-950 text-slate-300 font-mono text-xs rounded-xl max-h-48 overflow-y-auto whitespace-pre border border-slate-800">
            {exportContent}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied!' : 'Copy Text'}</span>
          </button>

          <button
            onClick={handleDownload}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-md shadow-indigo-500/20 transition-all"
          >
            <Download className="w-4 h-4" />
            <span>Download {format.toUpperCase()} File</span>
          </button>
        </div>
      </div>
    </div>
  );
};
