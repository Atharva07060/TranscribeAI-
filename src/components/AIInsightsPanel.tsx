import React, { useState } from 'react';
import { 
  Sparkles, 
  FileText, 
  ListChecks, 
  Bookmark, 
  MessageSquare, 
  BarChart3, 
  Send, 
  Loader2, 
  CheckCircle2, 
  Tag, 
  Smile, 
  Meh, 
  Frown,
  Play
} from 'lucide-react';
import { TranscriptionResult, ChatMessage } from '../types';

interface AIInsightsPanelProps {
  data: TranscriptionResult;
  onSeekTo: (seconds: number) => void;
}

export const AIInsightsPanel: React.FC<AIInsightsPanelProps> = ({ data, onSeekTo }) => {
  const [activeTab, setActiveTab] = useState<'summary' | 'chapters' | 'chat' | 'analytics'>('summary');
  
  // Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      sender: 'assistant',
      text: `Hello! I have fully analyzed "${data.title}". Ask me anything about the discussion, key decisions, speaker quotes, or specific timestamps!`,
      timestamp: 'Just now'
    }
  ]);
  const [inputMsg, setInputMsg] = useState('');
  const [isSending, setIsSending] = useState(false);

  const handleSendChat = async (queryText?: string) => {
    const textToSend = queryText || inputMsg;
    if (!textToSend.trim() || isSending) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setChatMessages((prev) => [...prev, userMsg]);
    if (!queryText) setInputMsg('');
    setIsSending(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          transcript: data,
          messages: [...chatMessages, userMsg],
          message: textToSend
        })
      });

      const resData = await response.json();
      if (resData.success && resData.reply) {
        setChatMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            sender: 'assistant',
            text: resData.reply,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }
        ]);
      } else {
        throw new Error(resData.error || 'Failed to get answer');
      }
    } catch (err: any) {
      setChatMessages((prev) => [
        ...prev,
        {
          id: (Date.now() + 1).toString(),
          sender: 'assistant',
          text: 'Apologies, I encountered an issue processing your request. Please try again.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        }
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const renderSentimentIcon = () => {
    if (data.sentiment === 'positive') return <Smile className="w-4 h-4 text-emerald-500" />;
    if (data.sentiment === 'negative') return <Frown className="w-4 h-4 text-rose-500" />;
    return <Meh className="w-4 h-4 text-amber-500" />;
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xl overflow-hidden flex flex-col h-full">
      
      {/* Header Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 p-2 gap-1.5 overflow-x-auto">
        <button
          onClick={() => setActiveTab('summary')}
          id="tab-insights-summary"
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === 'summary'
              ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200/80 dark:border-slate-700'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Executive Summary</span>
        </button>

        <button
          onClick={() => setActiveTab('chapters')}
          id="tab-insights-chapters"
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === 'chapters'
              ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200/80 dark:border-slate-700'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Bookmark className="w-3.5 h-3.5" />
          <span>Chapters ({data.chapters?.length || 0})</span>
        </button>

        <button
          onClick={() => setActiveTab('chat')}
          id="tab-insights-chat"
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === 'chat'
              ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200/80 dark:border-slate-700'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <MessageSquare className="w-3.5 h-3.5 text-violet-500" />
          <span>Ask AI Chat</span>
        </button>

        <button
          onClick={() => setActiveTab('analytics')}
          id="tab-insights-analytics"
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === 'analytics'
              ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm border border-slate-200/80 dark:border-slate-700'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5 text-emerald-500" />
          <span>Analytics</span>
        </button>
      </div>

      {/* Tab Panels Body */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5 max-h-[600px]">
        
        {/* TAB 1: EXECUTIVE SUMMARY */}
        {activeTab === 'summary' && (
          <div className="space-y-5 text-xs sm:text-sm">
            {/* Summary Box */}
            <div className="p-4 rounded-xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-800/60 space-y-2">
              <h4 className="font-bold text-indigo-950 dark:text-indigo-200 text-xs uppercase tracking-wider flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" /> AI Executive Summary
              </h4>
              <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                {data.summary || 'No summary available.'}
              </p>
            </div>

            {/* Key Takeaways */}
            {data.keyTakeaways && data.keyTakeaways.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <ListChecks className="w-4 h-4 text-emerald-500" /> Key Takeaways
                </h4>
                <ul className="space-y-2">
                  {data.keyTakeaways.map((point, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 text-slate-700 dark:text-slate-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                      <span className="leading-snug">{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Action Items */}
            {data.actionItems && data.actionItems.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-indigo-500" /> Action Items & Follow-ups
                </h4>
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 space-y-1.5">
                  {data.actionItems.map((action, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                      <div className="w-1.5 h-1.5 rounded-full bg-indigo-500" />
                      <span>{action}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: CHAPTERS */}
        {activeTab === 'chapters' && (
          <div className="space-y-3">
            {!data.chapters || data.chapters.length === 0 ? (
              <p className="text-center py-8 text-slate-400 text-xs">No chapters detected.</p>
            ) : (
              data.chapters.map((chap, idx) => (
                <div
                  key={idx}
                  onClick={() => onSeekTo(chap.seconds)}
                  className="group cursor-pointer p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-800/40 hover:border-indigo-500 dark:hover:border-indigo-500 transition-all hover:shadow-md"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <h5 className="font-bold text-slate-900 dark:text-white text-xs group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                      {chap.title}
                    </h5>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-mono font-bold text-[11px] border border-indigo-200/50 dark:border-indigo-800/50">
                      <Play className="w-2.5 h-2.5 fill-current" /> {chap.timestamp}
                    </span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 text-xs leading-relaxed">
                    {chap.summary}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 3: AI CHAT */}
        {activeTab === 'chat' && (
          <div className="flex flex-col h-full min-h-[380px] justify-between space-y-3">
            {/* Quick Prompt Suggestions */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-[10px]">
              <button
                onClick={() => handleSendChat('Summarize key decisions from this video')}
                className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-600 transition-colors whitespace-nowrap border border-slate-200 dark:border-slate-700"
              >
                💡 Key Decisions
              </button>
              <button
                onClick={() => handleSendChat('What are the main topics discussed?')}
                className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-600 transition-colors whitespace-nowrap border border-slate-200 dark:border-slate-700"
              >
                📌 Main Topics
              </button>
            </div>

            {/* Messages Container */}
            <div className="flex-1 space-y-3 overflow-y-auto max-h-[300px] p-2 bg-slate-50/50 dark:bg-slate-950/50 rounded-xl border border-slate-200/60 dark:border-slate-800">
              {chatMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.sender === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] p-3 rounded-2xl text-xs leading-relaxed shadow-sm ${
                      msg.sender === 'user'
                        ? 'bg-indigo-600 text-white rounded-tr-none'
                        : 'bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 rounded-tl-none'
                    }`}
                  >
                    {msg.text}
                  </div>
                  <span className="text-[9px] text-slate-400 mt-0.5 px-1">{msg.timestamp}</span>
                </div>
              ))}

              {isSending && (
                <div className="flex items-center gap-2 text-xs text-indigo-600 dark:text-indigo-400 p-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Analyzing transcript...</span>
                </div>
              )}
            </div>

            {/* Input Form */}
            <div className="flex items-center gap-2 pt-2">
              <input
                type="text"
                placeholder="Ask AI anything about the video..."
                value={inputMsg}
                onChange={(e) => setInputMsg(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSendChat()}
                id="ask-ai-chat-input"
                className="flex-1 px-3.5 py-2 text-xs bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              />
              <button
                onClick={() => handleSendChat()}
                disabled={isSending || !inputMsg.trim()}
                id="send-chat-btn"
                className="p-2.5 rounded-xl bg-indigo-600 text-white hover:bg-indigo-700 disabled:bg-slate-300 dark:disabled:bg-slate-800 transition-colors shadow-sm"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* TAB 4: ANALYTICS & KEYWORDS */}
        {activeTab === 'analytics' && (
          <div className="space-y-4 text-xs">
            {/* Stats Cards */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-slate-400 text-[10px] uppercase font-bold">Overall Sentiment</span>
                <div className="flex items-center gap-1.5 text-slate-900 dark:text-white font-bold capitalize">
                  {renderSentimentIcon()}
                  <span>{data.sentiment || 'Neutral'}</span>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-1">
                <span className="text-slate-400 text-[10px] uppercase font-bold">Estimated Pace</span>
                <div className="text-slate-900 dark:text-white font-bold">
                  {Math.round((data.wordCount || 300) / (data.duration ? data.duration / 60 : 2))} words / min
                </div>
              </div>
            </div>

            {/* Keyword Tags */}
            {data.keywords && data.keywords.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-indigo-500" /> Prominent Topics & Entities
                </h4>
                <div className="flex flex-wrap gap-2">
                  {data.keywords.map((kw, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 border border-indigo-200/50 dark:border-indigo-800/50 font-medium text-[11px]"
                    >
                      #{kw}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
