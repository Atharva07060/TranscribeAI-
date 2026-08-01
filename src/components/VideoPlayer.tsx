import React, { useRef, useEffect, useState, useImperativeHandle, forwardRef } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize, FastForward, RotateCcw } from 'lucide-react';
import { VideoSource } from '../types';

interface VideoPlayerProps {
  source: VideoSource;
  currentTime: number;
  onTimeUpdate: (seconds: number) => void;
  onDurationChange?: (durationSec: number) => void;
}

export interface VideoPlayerRef {
  seekTo: (seconds: number) => void;
  play: () => void;
  pause: () => void;
  togglePlay: () => void;
}

export const VideoPlayer = forwardRef<VideoPlayerRef, VideoPlayerProps>(({
  source,
  currentTime,
  onTimeUpdate,
  onDurationChange
}, ref) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [duration, setDuration] = useState(source.duration || 0);

  // Expose seekTo to parent via ref
  useImperativeHandle(ref, () => ({
    seekTo: (seconds: number) => {
      if (source.type === 'youtube' && source.youtubeId) {
        if (iframeRef.current && iframeRef.current.contentWindow) {
          iframeRef.current.contentWindow.postMessage(
            JSON.stringify({ event: 'command', func: 'seekTo', args: [seconds, true] }),
            '*'
          );
          iframeRef.current.contentWindow.postMessage(
            JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
            '*'
          );
          setIsPlaying(true);
        }
      } else if (videoRef.current) {
        videoRef.current.currentTime = seconds;
        videoRef.current.play();
        setIsPlaying(true);
      }
    },
    play: () => {
      if (source.type === 'youtube' && iframeRef.current?.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func: 'playVideo', args: [] }),
          '*'
        );
      } else {
        videoRef.current?.play();
      }
      setIsPlaying(true);
    },
    pause: () => {
      if (source.type === 'youtube' && iframeRef.current?.contentWindow) {
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func: 'pauseVideo', args: [] }),
          '*'
        );
      } else {
        videoRef.current?.pause();
      }
      setIsPlaying(false);
    },
    togglePlay: () => {
      togglePlay();
    }
  }));

  // HTML5 Video Events
  const handleHtml5TimeUpdate = () => {
    if (videoRef.current) {
      onTimeUpdate(videoRef.current.currentTime);
    }
  };

  const handleHtml5LoadedMetadata = () => {
    if (videoRef.current) {
      const dur = videoRef.current.duration;
      setDuration(dur);
      if (onDurationChange) onDurationChange(dur);
    }
  };

  const togglePlay = () => {
    if (source.type === 'youtube') {
      if (iframeRef.current?.contentWindow) {
        const cmd = isPlaying ? 'pauseVideo' : 'playVideo';
        iframeRef.current.contentWindow.postMessage(
          JSON.stringify({ event: 'command', func: cmd, args: [] }),
          '*'
        );
        setIsPlaying(!isPlaying);
      }
    } else if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleRateChange = (rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
  };

  // Format seconds to MM:SS
  const formatTime = (secs: number) => {
    const mins = Math.floor(secs / 60);
    const remainderSecs = Math.floor(secs % 60);
    return `${mins.toString().padStart(2, '0')}:${remainderSecs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="w-full bg-black rounded-2xl overflow-hidden shadow-xl border border-slate-800 relative group">
      
      {/* Media Render Target */}
      <div className="relative aspect-video w-full bg-slate-950 flex items-center justify-center">
        {source.type === 'youtube' && source.youtubeId ? (
          <iframe
            ref={iframeRef}
            src={`https://www.youtube.com/embed/${source.youtubeId}?enablejsapi=1&origin=${window.location.origin}`}
            title={source.title}
            className="w-full h-full border-0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <video
            ref={videoRef}
            src={source.previewUrl || source.url}
            onTimeUpdate={handleHtml5TimeUpdate}
            onLoadedMetadata={handleHtml5LoadedMetadata}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            playsInline
            className="w-full h-full object-contain"
          />
        )}
      </div>

      {/* Player Controls Bar (For HTML5 Media) */}
      {source.type !== 'youtube' && (
        <div className="p-3 bg-slate-900/90 text-white flex items-center justify-between gap-3 text-xs border-t border-slate-800">
          <div className="flex items-center gap-3">
            <button
              onClick={togglePlay}
              className="p-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors"
            >
              {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
            </button>

            <button onClick={toggleMute} className="text-slate-400 hover:text-white">
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>

            <span className="font-mono text-[11px] text-slate-300">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>
          </div>

          {/* Speed Controls */}
          <div className="flex items-center gap-1.5">
            {[0.75, 1, 1.25, 1.5, 2].map((rate) => (
              <button
                key={rate}
                onClick={() => handleRateChange(rate)}
                className={`px-2 py-1 rounded text-[10px] font-bold transition-colors ${
                  playbackRate === rate
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                }`}
              >
                {rate}x
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});

VideoPlayer.displayName = 'VideoPlayer';
