import React, { useRef, useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Play, Pause, RotateCcw, Volume2 } from 'lucide-react';
import { clsx } from 'clsx';

interface AudioPlayerProps {
  src: string;
  autoPlay?: boolean;
  timedMode?: boolean; // Disables pause/restart/seek and shows color feedback
  hasPlayed?: boolean; // External tracking of whether audio has been played (for timed mode)
  onPlay?: () => void;
  onEnded?: () => void;
  className?: string;
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({
  src,
  autoPlay = false,
  timedMode = false,
  hasPlayed = false,
  onPlay,
  onEnded,
  className,
}) => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const formatTime = (seconds: number): string => {
    if (!isFinite(seconds) || isNaN(seconds)) return '0:00';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handlePlay = useCallback(() => {
    if (!audioRef.current) return;
    
    // In timed mode, don't allow play if audio has already been played
    if (timedMode && hasPlayed) return;
    
    // Don't allow pausing in timed mode
    if (timedMode && isPlaying) return;
    
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play().catch((e) => {
        console.error('Playback failed:', e);
        setError('Playback failed. Click to retry.');
      });
      onPlay?.();
    }
  }, [isPlaying, onPlay, timedMode, hasPlayed]);

  const handleRestart = useCallback(() => {
    // Don't allow restart in timed mode
    if (timedMode) return;
    
    if (!audioRef.current) return;
    audioRef.current.currentTime = 0;
    audioRef.current.play().catch(console.error);
    onPlay?.();
  }, [onPlay, timedMode]);

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    // Don't allow seeking in timed mode
    if (timedMode) return;
    
    if (!audioRef.current || !duration) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = x / rect.width;
    audioRef.current.currentTime = percentage * duration;
  };

  // Get color based on progress for timed mode
  const getTimedColor = useCallback((progress: number) => {
    if (progress < 50) return 'bg-primary'; // Green
    if (progress < 75) return 'bg-yellow-400'; // Yellow
    if (progress < 90) return 'bg-orange-500'; // Orange
    return 'bg-red-500'; // Red
  }, []);

  const getTimedBarColor = useCallback((progress: number) => {
    if (progress < 50) return 'bg-primary';
    if (progress < 75) return 'bg-yellow-400';
    if (progress < 90) return 'bg-orange-500';
    return 'bg-red-500';
  }, []);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      setProgress((audio.currentTime / audio.duration) * 100 || 0);
    };

    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
      setIsLoaded(true);
      setError(null);
    };

    const handlePlayState = () => setIsPlaying(true);
    const handlePauseState = () => setIsPlaying(false);
    const handleEndState = () => {
      setIsPlaying(false);
      setProgress(0);
      setCurrentTime(0);
      onEnded?.();
    };

    const handleError = () => {
      setError('Failed to load audio');
      setIsLoaded(false);
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('play', handlePlayState);
    audio.addEventListener('pause', handlePauseState);
    audio.addEventListener('ended', handleEndState);
    audio.addEventListener('error', handleError);

    return () => {
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('play', handlePlayState);
      audio.removeEventListener('pause', handlePauseState);
      audio.removeEventListener('ended', handleEndState);
      audio.removeEventListener('error', handleError);
    };
  }, [onEnded]);

  useEffect(() => {
    if (autoPlay && audioRef.current && isLoaded) {
      audioRef.current.play().catch(console.error);
    }
  }, [autoPlay, isLoaded]);

  // Reset when src changes
  useEffect(() => {
    setProgress(0);
    setCurrentTime(0);
    setIsPlaying(false);
    setIsLoaded(false);
    setError(null);
  }, [src]);

  return (
    <div
      className={clsx(
        'bg-secondary rounded-2xl border border-white/10 p-4',
        className
      )}
    >
      <audio ref={audioRef} src={src} preload="metadata" />

      {/* Waveform visualization (simplified) */}
      <div className="flex items-center gap-4 mb-4">
        <Volume2 className={clsx(
          'w-5 h-5 shrink-0 transition-colors',
          timedMode && progress >= 75 ? 'text-red-500' : 'text-primary'
        )} />
        <div className="flex-1 flex items-center gap-1 h-8">
          {Array.from({ length: 30 }).map((_, i) => {
            const barProgress = (i / 30) * 100;
            const isActive = barProgress <= progress;
            const height = 20 + Math.sin(i * 0.5) * 15 + Math.random() * 10;
            
            // In timed mode, color changes based on overall progress
            const barColor = isActive 
              ? (timedMode ? getTimedBarColor(progress) : 'bg-primary')
              : 'bg-white/20';
            
            return (
              <motion.div
                key={i}
                className={clsx(
                  'w-1 rounded-full transition-colors duration-300',
                  barColor
                )}
                style={{ height: `${height}%` }}
                animate={
                  isPlaying && isActive
                    ? { scaleY: [1, 1.2, 1], opacity: [0.8, 1, 0.8] }
                    : {}
                }
                transition={{ duration: 0.3, repeat: Infinity }}
              />
            );
          })}
        </div>
      </div>

      {/* Progress bar */}
      <div
        className={clsx(
          'h-2 bg-white/10 rounded-full mb-4 overflow-hidden',
          timedMode ? 'cursor-not-allowed' : 'cursor-pointer'
        )}
        onClick={handleSeek}
      >
        <motion.div
          className={clsx(
            'h-full rounded-full transition-colors duration-300',
            timedMode ? getTimedColor(progress) : 'bg-primary'
          )}
          style={{ width: `${progress}%` }}
          transition={{ duration: 0.1 }}
        />
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={handlePlay}
            disabled={(!isLoaded && !error) || (timedMode && (isPlaying || hasPlayed))}
            className={clsx(
              'w-12 h-12 rounded-full flex items-center justify-center transition-all',
              isPlaying
                ? timedMode 
                  ? 'bg-white/10 text-muted cursor-not-allowed'
                  : 'bg-primary text-black'
                : (timedMode && hasPlayed)
                  ? 'bg-white/10 text-muted opacity-50 cursor-not-allowed'
                  : 'bg-white/10 text-white hover:bg-white/20',
              ((!isLoaded && !error) || (timedMode && (isPlaying || hasPlayed))) && 'opacity-50 cursor-not-allowed'
            )}
          >
            {isPlaying ? <Pause size={20} /> : <Play size={20} className="ml-1" />}
          </button>
          <button
            onClick={handleRestart}
            disabled={!isLoaded || timedMode}
            className={clsx(
              'w-10 h-10 rounded-full bg-white/10 flex items-center justify-center transition-colors',
              timedMode 
                ? 'opacity-30 cursor-not-allowed text-muted'
                : 'text-white hover:bg-white/20 disabled:opacity-50'
            )}
          >
            <RotateCcw size={16} />
          </button>
        </div>

        <div className="flex items-center gap-2">
          {timedMode && isPlaying && (
            <span className={clsx(
              'text-xs font-bold px-2 py-1 rounded-full animate-pulse',
              progress >= 75 ? 'bg-red-500/20 text-red-400' : 'bg-primary/20 text-primary'
            )}>
              TIMED
            </span>
          )}
          <div className="text-sm font-mono text-muted">
            {formatTime(currentTime)} / {formatTime(duration)}
          </div>
        </div>
      </div>

      {/* Error state */}
      {error && (
        <div className="mt-3 text-sm text-error text-center">{error}</div>
      )}

      {/* Loading state */}
      {!isLoaded && !error && (
        <div className="mt-3 flex items-center justify-center gap-2 text-sm text-muted">
          <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          Loading audio...
        </div>
      )}
    </div>
  );
};
