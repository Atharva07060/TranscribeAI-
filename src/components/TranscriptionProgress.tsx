import React, { useState, useEffect } from 'react';
import { Loader2, Sparkles, CheckCircle2, ShieldCheck, Cpu, Mic } from 'lucide-react';

interface TranscriptionProgressProps {
  mediaTitle?: string;
  targetLanguage?: string;
}

export const TranscriptionProgress: React.FC<TranscriptionProgressProps> = ({
  mediaTitle,
  targetLanguage = 'Auto-Detect'
}) => {
  const [progress, setProgress] = useState(12);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  const steps = [
    { title: 'Ingesting Media Stream', desc: 'Parsing video/audio binary frames and validating audio bitrate...' },
    { title: 'Gemini 3.6 Multimodal Audio Reasoning', desc: 'Running Gemini neural audio model for acoustic speech recognition...' },
    { title: 'Speaker Diarization & Timestamp Alignment', desc: 'Detecting speaker transitions and generating timestamp vectors...' },
    { title: 'Multilingual Processing & Insights Generation', desc: `Formulating subtitle blocks and translating into ${targetLanguage}...` }
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 92) return 92;
        const next = prev + Math.floor(Math.random() * 8) + 3;
        
        if (next > 30 && currentStepIndex === 0) setCurrentStepIndex(1);
        if (next > 60 && currentStepIndex === 1) setCurrentStepIndex(2);
        if (next > 80 && currentStepIndex === 2) setCurrentStepIndex(3);

        return next;
      });
    }, 1200);

    return () => clearInterval(timer);
  }, [currentStepIndex]);

  return (
    <div className="w-full max-w-2xl mx-auto my-12 p-8 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl text-center space-y-6">
      <div className="relative w-20 h-20 mx-auto flex items-center justify-center">
        <div className="absolute inset-0 rounded-full border-4 border-indigo-100 dark:border-indigo-950" />
        <div 
          className="absolute inset-0 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin" 
        />
        <Sparkles className="w-8 h-8 text-indigo-600 dark:text-indigo-400 animate-pulse" />
      </div>

      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-3 py-1 rounded-full border border-indigo-200/50 dark:border-indigo-800/50 mb-2">
          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Processing with Gemini 3.6 Flash
        </span>
        <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
          Transcribing & Analyzing Media
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-md mx-auto truncate">
          {mediaTitle || 'Video Media Stream'}
        </p>
      </div>

      {/* Progress Bar */}
      <div className="space-y-2 max-w-md mx-auto">
        <div className="flex justify-between text-xs font-semibold text-slate-600 dark:text-slate-400">
          <span>{steps[currentStepIndex].title}</span>
          <span>{progress}%</span>
        </div>
        <div className="w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden p-0.5 border border-slate-200 dark:border-slate-700">
          <div 
            className="h-full bg-gradient-to-r from-indigo-600 via-indigo-500 to-violet-500 rounded-full transition-all duration-500 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-[11px] text-slate-400 dark:text-slate-500 italic">
          {steps[currentStepIndex].desc}
        </p>
      </div>

      {/* Step checklist */}
      <div className="grid grid-cols-2 gap-2 max-w-md mx-auto text-left pt-2">
        {steps.map((step, idx) => (
          <div 
            key={idx}
            className={`p-2.5 rounded-xl border text-xs flex items-center gap-2 transition-all ${
              idx <= currentStepIndex
                ? 'bg-indigo-50/50 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800 text-indigo-950 dark:text-indigo-200'
                : 'bg-slate-50 dark:bg-slate-800/30 border-slate-200 dark:border-slate-800 text-slate-400'
            }`}
          >
            {idx < currentStepIndex ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0" />
            ) : idx === currentStepIndex ? (
              <Loader2 className="w-4 h-4 text-indigo-600 dark:text-indigo-400 animate-spin flex-shrink-0" />
            ) : (
              <div className="w-4 h-4 rounded-full border border-slate-300 dark:border-slate-700 flex-shrink-0" />
            )}
            <span className="font-semibold text-[11px] truncate">{step.title}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
