import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export interface YouTubePlayerHandle {
  playFromStart: () => void;
  play: () => void;
  pause: () => void;
  prime: () => void;
  setVolume: (vol: number) => void;
}

interface YouTubePlayerProps {
  videoId: string;
  volume: number;
  onStateChange?: (playing: boolean) => void;
  onReady?: () => void;
  onError?: () => void;
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setVolume: (volume: number) => void;
  unMute: () => void;
  mute: () => void;
  loadVideoById: (videoId: string, startSeconds?: number) => void;
  cueVideoById: (videoId: string, startSeconds?: number) => void;
  destroy: () => void;
}

interface YTNamespace {
  Player: new (
    el: HTMLElement | string,
    opts: {
      height?: string | number;
      width?: string | number;
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: () => void;
        onStateChange?: (event: { data: number }) => void;
        onError?: () => void;
      };
    }
  ) => YTPlayerInstance;
  PlayerState: {
    PLAYING: number;
    PAUSED: number;
    ENDED: number;
  };
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiLoadingPromise: Promise<void> | null = null;

function loadYouTubeIframeAPI(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (apiLoadingPromise) return apiLoadingPromise;

  apiLoadingPromise = new Promise<void>((resolve) => {
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (prevCallback) prevCallback();
      resolve();
    };

    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      document.head.appendChild(script);
    }
  });

  return apiLoadingPromise;
}

export const YouTubePlayer = forwardRef<YouTubePlayerHandle, YouTubePlayerProps>(
  function YouTubePlayer({ videoId, volume, onStateChange, onReady, onError }, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const playerRef = useRef<YTPlayerInstance | null>(null);
    const readyRef = useRef(false);
    const activeVideoRef = useRef(videoId);
    const volumeRef = useRef(volume);
    const onStateChangeRef = useRef(onStateChange);
    const onReadyRef = useRef(onReady);
    const onErrorRef = useRef(onError);

    useEffect(() => {
      volumeRef.current = volume;
      if (readyRef.current && playerRef.current) {
        try {
          playerRef.current.setVolume(volume);
        } catch {
          /* ignore */
        }
      }
    }, [volume]);

    useEffect(() => {
      onStateChangeRef.current = onStateChange;
      onReadyRef.current = onReady;
      onErrorRef.current = onError;
    }, [onStateChange, onReady, onError]);

    useEffect(() => {
      let mounted = true;

      loadYouTubeIframeAPI().then(() => {
        if (!mounted || !containerRef.current || !window.YT) return;

        // Create inner target div so React never collides with YouTube's iframe replacement
        const mountDiv = document.createElement('div');
        containerRef.current.innerHTML = '';
        containerRef.current.appendChild(mountDiv);

        playerRef.current = new window.YT.Player(mountDiv, {
          width: '100%',
          height: '100%',
          videoId: activeVideoRef.current,
          playerVars: {
            autoplay: 0,
            controls: 1,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            origin: window.location.origin,
          },
          events: {
            onReady: () => {
              if (!mounted) return;
              readyRef.current = true;
              try {
                playerRef.current?.setVolume(volumeRef.current);
              } catch {
                /* ignore */
              }
              onReadyRef.current?.();
            },
            onStateChange: (event) => {
              if (!mounted) return;
              if (event.data === 1) {
                onStateChangeRef.current?.(true);
              } else if (event.data === 2 || event.data === 0) {
                onStateChangeRef.current?.(false);
              }
            },
            onError: () => {
              if (!mounted) return;
              onErrorRef.current?.();
            },
          },
        });
      });

      return () => {
        mounted = false;
        readyRef.current = false;
        try {
          playerRef.current?.destroy();
        } catch {
          /* ignore */
        }
        playerRef.current = null;
      };
    }, []);

    useEffect(() => {
      if (videoId === activeVideoRef.current) return;
      activeVideoRef.current = videoId;
      if (readyRef.current && playerRef.current) {
        try {
          playerRef.current.cueVideoById(videoId, 0);
        } catch {
          /* ignore */
        }
      }
    }, [videoId]);

    useImperativeHandle(ref, () => ({
      playFromStart: () => {
        if (!readyRef.current || !playerRef.current) return;
        try {
          playerRef.current.unMute();
          playerRef.current.setVolume(volumeRef.current);
          playerRef.current.seekTo(0, true);
          playerRef.current.playVideo();
        } catch {
          /* ignore */
        }
      },
      play: () => {
        if (!readyRef.current || !playerRef.current) return;
        try {
          playerRef.current.unMute();
          playerRef.current.setVolume(volumeRef.current);
          playerRef.current.playVideo();
        } catch {
          /* ignore */
        }
      },
      pause: () => {
        if (!readyRef.current || !playerRef.current) return;
        try {
          playerRef.current.pauseVideo();
        } catch {
          /* ignore */
        }
      },
      // Silently warms up autoplay permission during a real user click without audibly playing
      prime: () => {
        if (!readyRef.current || !playerRef.current) return;
        try {
          playerRef.current.mute();
          playerRef.current.playVideo();
          window.setTimeout(() => {
            try {
              playerRef.current?.pauseVideo();
              playerRef.current?.seekTo(0, true);
              playerRef.current?.unMute();
              playerRef.current?.setVolume(volumeRef.current);
            } catch {
              /* ignore */
            }
          }, 260);
        } catch {
          /* ignore */
        }
      },
      setVolume: (vol: number) => {
        if (!readyRef.current || !playerRef.current) return;
        try {
          playerRef.current.setVolume(vol);
        } catch {
          /* ignore */
        }
      },
    }));

    return <div ref={containerRef} className="h-full w-full" />;
  }
);
