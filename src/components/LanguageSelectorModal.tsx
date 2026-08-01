import React, { useState } from 'react';
import { Globe, X, Search, Sparkles, Loader2 } from 'lucide-react';
import { SUPPORTED_LANGUAGES } from '../data/languages';

interface LanguageSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLanguage: string;
  onTranslateTo: (targetLanguage: string) => void;
  isTranslating: boolean;
}

export const LanguageSelectorModal: React.FC<LanguageSelectorModalProps> = ({
  isOpen,
  onClose,
  currentLanguage,
  onTranslateTo,
  isTranslating
}) => {
  const [search, setSearch] = useState('');

  if (!isOpen) return null;

  const languages = SUPPORTED_LANGUAGES.filter((l) => l.code !== 'auto');
  const filtered = languages.filter((l) =>
    l.name.toLowerCase().includes(search.toLowerCase()) ||
    l.nativeName.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-lg overflow-hidden p-6 space-y-4">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 dark:text-white text-base">Translate Transcript</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Current: {currentLanguage}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <input
            type="text"
            placeholder="Search language..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-xs bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
          />
        </div>

        {/* Language Grid */}
        <div className="max-h-72 overflow-y-auto grid grid-cols-2 gap-2 p-1">
          {filtered.map((lang) => (
            <button
              key={lang.code}
              disabled={isTranslating}
              onClick={() => onTranslateTo(lang.name)}
              className={`p-2.5 rounded-xl border text-left flex items-center justify-between transition-all ${
                currentLanguage === lang.name
                  ? 'bg-indigo-50 dark:bg-indigo-950/80 border-indigo-500 text-indigo-600 dark:text-indigo-400 font-bold'
                  : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-indigo-400'
              }`}
            >
              <div className="flex items-center gap-2 text-xs">
                <span className="text-base">{lang.flag}</span>
                <div className="truncate">
                  <div className="font-bold truncate">{lang.name}</div>
                  <div className="text-[10px] text-slate-400 truncate">{lang.nativeName}</div>
                </div>
              </div>

              {isTranslating && currentLanguage === lang.name && (
                <Loader2 className="w-4 h-4 text-indigo-600 animate-spin" />
              )}
            </button>
          ))}
        </div>

        {isTranslating && (
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/60 rounded-xl text-xs font-semibold text-indigo-600 dark:text-indigo-300 flex items-center justify-center gap-2">
            <Sparkles className="w-4 h-4 animate-spin" />
            <span>Translating transcript with Gemini AI...</span>
          </div>
        )}
      </div>
    </div>
  );
};
