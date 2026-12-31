import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { MusicDock } from './components/MusicDock';
import { NightSkyCanvas, NightSkyCanvasHandle } from './components/NightSkyCanvas';
import { YouTubePlayerHandle } from './components/YouTubePlayer';
import {
  AudioSourceType,
  ClockMode,
  RemainingParts,
  TARGET_DAY,
  TARGET_MONTH,
  TARGET_YEAR,
  TimeParts,
} from './types/countdown';
import { ambientAudio } from './utils/fireworkAudio';

const TREE_BG_IMAGE = '/src/assets/images/winter_tree_night_1798727798413.jpg';

function pad2(n: number): string {
  return String(Math.floor(n)).padStart(2, '0');
}

function getTimeParts(date: Date): TimeParts {
  return {
    year: date.getFullYear(),
    month: date.getMonth() + 1,
    day: date.getDate(),
    hour: date.getHours(),
    minute: date.getMinutes(),
    second: date.getSeconds(),
    ms: date.getMilliseconds(),
  };
}

function getRemaining(nowMs: number, targetMs: number): RemainingParts {
  const diff = targetMs - nowMs;
  if (diff <= 0) {
    return {
      totalMs: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      isPast: true,
    };
  }
  const totalSec = Math.ceil(diff / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return {
    totalMs: diff,
    days,
    hours,
    minutes,
    seconds,
    isPast: false,
  };
}

export default function App() {
  const targetMs = useMemo(
    () => new Date(TARGET_YEAR, TARGET_MONTH - 1, TARGET_DAY, 0, 0, 0, 0).getTime(),
    []
  );

  // Clock mode & offset state
  const [clockMode, setClockMode] = useState<ClockMode>('realtime');
  const simAnchorRealRef = useRef<number>(Date.now());
  const simAnchorVirtualRef = useRef<number>(Date.now());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Audio state
  const [audioSource, setAudioSource] = useState<AudioSourceType>('yt-audio');
  const [isArmed, setIsArmed] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(78);
  const [fireworkSoundEnabled, setFireworkSoundEnabled] = useState(true);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [triggerSecond, setTriggerSecond] = useState(20); // Default 23:59:20
  const [ytError, setYtError] = useState(false);
  const [bgFailed, setBgFailed] = useState(false);

  // Local MP3 state
  const [localAudioUrl, setLocalAudioUrl] = useState<string | null>(null);
  const [localFileName, setLocalFileName] = useState<string | null>(null);
  const localAudioRef = useRef<HTMLAudioElement | null>(null);

  // Celebration & trigger flags
  const [songTriggeredNotice, setSongTriggeredNotice] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const songFiredForCycleRef = useRef(false);
  const midnightFiredForCycleRef = useRef(false);
  const prevMsRef = useRef<number>(Date.now());

  const skyRef = useRef<NightSkyCanvasHandle | null>(null);
  const ytPlayerRef = useRef<YouTubePlayerHandle | null>(null);

  const isArmedRef = useRef(isArmed);
  const audioSourceRef = useRef(audioSource);
  const volumeRef = useRef(volume);
  const fireworkSoundRef = useRef(fireworkSoundEnabled);
  const triggerSecondRef = useRef(triggerSecond);

  useEffect(() => {
    isArmedRef.current = isArmed;
  }, [isArmed]);

  useEffect(() => {
    audioSourceRef.current = audioSource;
  }, [audioSource]);

  useEffect(() => {
    volumeRef.current = volume;
    if (localAudioRef.current) {
      localAudioRef.current.volume = volume / 100;
    }
  }, [volume]);

  useEffect(() => {
    fireworkSoundRef.current = fireworkSoundEnabled;
  }, [fireworkSoundEnabled]);

  useEffect(() => {
    triggerSecondRef.current = triggerSecond;
  }, [triggerSecond]);

  // Clean up object URL on unmount or replace
  useEffect(() => {
    return () => {
      if (localAudioUrl) URL.revokeObjectURL(localAudioUrl);
      ambientAudio.stopChimeLoop();
    };
  }, [localAudioUrl]);

  const stopAllAudio = useCallback(() => {
    ytPlayerRef.current?.pause();
    if (localAudioRef.current) {
      localAudioRef.current.pause();
    }
    ambientAudio.stopChimeLoop();
    setIsPlaying(false);
  }, []);

  const startSongFromBeginning = useCallback(() => {
    const src = audioSourceRef.current;
    ambientAudio.unlock();

    if (src === 'yt-audio' || src === 'yt-live') {
      if (localAudioRef.current) localAudioRef.current.pause();
      ambientAudio.stopChimeLoop();
      ytPlayerRef.current?.playFromStart();
      setIsPlaying(true);
    } else if (src === 'local') {
      ytPlayerRef.current?.pause();
      ambientAudio.stopChimeLoop();
      if (localAudioRef.current) {
        localAudioRef.current.currentTime = 0;
        localAudioRef.current.volume = volumeRef.current / 100;
        localAudioRef.current.play().catch(() => {
          /* ignore gesture error */
        });
        setIsPlaying(true);
      }
    } else if (src === 'chime') {
      ytPlayerRef.current?.pause();
      if (localAudioRef.current) localAudioRef.current.pause();
      ambientAudio.startChimeLoop(volumeRef.current);
      setIsPlaying(true);
    }
  }, []);

  const primeCurrentAudio = useCallback(() => {
    ambientAudio.unlock();
    const src = audioSourceRef.current;
    if (src === 'yt-audio' || src === 'yt-live') {
      ytPlayerRef.current?.prime();
    } else if (src === 'local' && localAudioRef.current) {
      localAudioRef.current.muted = true;
      localAudioRef.current
        .play()
        .then(() => {
          window.setTimeout(() => {
            if (localAudioRef.current) {
              localAudioRef.current.pause();
              localAudioRef.current.currentTime = 0;
              localAudioRef.current.muted = false;
            }
          }, 120);
        })
        .catch(() => {
          if (localAudioRef.current) localAudioRef.current.muted = false;
        });
    }
  }, []);

  // Main high-precision clock ticker
  useEffect(() => {
    const intervalId = window.setInterval(() => {
      const currentVirtual =
        clockMode === 'realtime'
          ? Date.now()
          : simAnchorVirtualRef.current + (Date.now() - simAnchorRealRef.current);

      const prev = prevMsRef.current;
      prevMsRef.current = currentVirtual;
      setNowMs(currentVirtual);

      const triggerMs = new Date(
        TARGET_YEAR - 1,
        11,
        31,
        23,
        59,
        triggerSecondRef.current,
        0
      ).getTime();

      // Trigger song at 23:59:{triggerSecond} (default 23:59:20)
      if (!songFiredForCycleRef.current && prev < triggerMs && currentVirtual >= triggerMs) {
        songFiredForCycleRef.current = true;
        setSongTriggeredNotice(true);
        if (isArmedRef.current) {
          startSongFromBeginning();
        }
      }

      // Trigger fireworks eruption at 2027. 01. 01. 00:00:00 (AM 12:00)
      if (!midnightFiredForCycleRef.current && prev < targetMs && currentVirtual >= targetMs) {
        midnightFiredForCycleRef.current = true;
        setCelebrating(true);
        skyRef.current?.launchSalvo(7);
        window.setTimeout(() => skyRef.current?.launchSalvo(5), 1400);
        if (fireworkSoundRef.current) {
          ambientAudio.playMidnightChime((volumeRef.current / 100) * 0.45);
        }
      }
    }, 100);

    return () => window.clearInterval(intervalId);
  }, [clockMode, startSongFromBeginning, targetMs]);

  // If real time is already past midnight on initial load, celebrate immediately
  useEffect(() => {
    if (Date.now() >= targetMs) {
      midnightFiredForCycleRef.current = true;
      setCelebrating(true);
    }
  }, [targetMs]);

  const switchMode = useCallback(
    (mode: ClockMode) => {
      setClockMode(mode);
      stopAllAudio();
      setSongTriggeredNotice(false);
      songFiredForCycleRef.current = false;
      midnightFiredForCycleRef.current = false;

      if (mode === 'realtime') {
        const real = Date.now();
        prevMsRef.current = real;
        setNowMs(real);
        setCelebrating(real >= targetMs);
        if (real >= targetMs) midnightFiredForCycleRef.current = true;
        return;
      }

      const virtualStart =
        mode === 'sim-song'
          ? new Date(TARGET_YEAR - 1, 11, 31, 23, 59, Math.max(0, triggerSecond - 5), 0).getTime()
          : new Date(TARGET_YEAR - 1, 11, 31, 23, 59, 55, 0).getTime();

      simAnchorRealRef.current = Date.now();
      simAnchorVirtualRef.current = virtualStart;
      prevMsRef.current = virtualStart;
      setNowMs(virtualStart);
      setCelebrating(false);

      // User clicked a simulation mode button -> valid gesture to prime audio playback
      primeCurrentAudio();
      setIsArmed(true);

      if (mode === 'sim-midnight') {
        setSongTriggeredNotice(true);
      }
    },
    [primeCurrentAudio, stopAllAudio, targetMs, triggerSecond]
  );

  const handleToggleArm = useCallback(() => {
    setIsArmed((prev) => {
      const next = !prev;
      if (next) {
        primeCurrentAudio();
      }
      return next;
    });
  }, [primeCurrentAudio]);

  const handleTogglePlay = useCallback(() => {
    if (isPlaying) {
      stopAllAudio();
    } else {
      startSongFromBeginning();
    }
  }, [isPlaying, startSongFromBeginning, stopAllAudio]);

  const handleSelectSource = useCallback(
    (src: AudioSourceType) => {
      stopAllAudio();
      setYtError(false);
      setAudioSource(src);
    },
    [stopAllAudio]
  );

  const handleUploadLocalFile = useCallback(
    (file: File) => {
      if (localAudioUrl) URL.revokeObjectURL(localAudioUrl);
      const url = URL.createObjectURL(file);
      setLocalAudioUrl(url);
      setLocalFileName(file.name);
      setAudioSource('local');
    },
    [localAudioUrl]
  );

  const handleSkyClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    // Only launch fireworks when clicking empty sky area, never interactive controls
    if ((e.target as HTMLElement).closest('button, a, input, [data-no-firework]')) return;
    ambientAudio.unlock();
    skyRef.current?.launchAt(e.clientX, e.clientY, Math.random() > 0.5);
  }, []);

  const currentParts = getTimeParts(new Date(nowMs));
  const remaining = getRemaining(nowMs, targetMs);
  const triggerMs = new Date(
    TARGET_YEAR - 1,
    11,
    31,
    23,
    59,
    triggerSecond,
    0
  ).getTime();
  const isInSongWindow = !remaining.isPast && nowMs >= triggerMs;
  const isFinalTen = !remaining.isPast && remaining.totalMs <= 10000;
  const finalTenNumber = Math.max(1, Math.ceil(remaining.totalMs / 1000));

  // Progress bar across the final 60 seconds (or 0% before 23:59:00)
  const minuteStartMs = targetMs - 60000;
  const finalMinuteProgress = remaining.isPast
    ? 100
    : nowMs < minuteStartMs
    ? 0
    : Math.min(100, Math.max(0, ((nowMs - minuteStartMs) / 60000) * 100));

  const triggerMarkPercent = ((triggerSecond) / 60) * 100;

  const formattedDate = `${currentParts.year}. ${pad2(currentParts.month)}. ${pad2(currentParts.day)}.`;
  const formattedTime = `${pad2(currentParts.hour)}:${pad2(currentParts.minute)}:${pad2(currentParts.second)}`;
  const isFirstMidnightMinute =
    remaining.isPast &&
    currentParts.year === TARGET_YEAR &&
    currentParts.month === TARGET_MONTH &&
    currentParts.day === TARGET_DAY &&
    currentParts.hour === 0 &&
    currentParts.minute === 0;

  const paddedTriggerSec = pad2(triggerSecond);

  return (
    <div
      onClick={handleSkyClick}
      className="relative min-h-screen w-full overflow-x-hidden bg-[#060911] text-[#f5f3ee] select-none"
    >
      {/* Hidden local HTML5 Audio element */}
      {localAudioUrl && (
        <audio
          ref={localAudioRef}
          src={localAudioUrl}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => setIsPlaying(false)}
        />
      )}

      {/* Layer 0: Generated Year-End Christmas Tree Night Photograph */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#060911]">
        {!bgFailed ? (
          <img
            src={TREE_BG_IMAGE}
            alt="눈 내리는 겨울밤 광장의 황금빛 크리스마스 트리"
            referrerPolicy="no-referrer"
            onError={() => setBgFailed(true)}
            className="h-full w-full object-cover object-[center_58%] transition-transform duration-1000 sm:object-[center_62%]"
          />
        ) : (
          <div className="h-full w-full bg-[radial-gradient(ellipse_at_50%_75%,#1d2738_0%,#0b1220_50%,#050810_100%)]" />
        )}

        {/* Measured contrast scrims preserving warm glowing Christmas tree while keeping sky typography razor-sharp */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#050912]/82 via-[#060b16]/34 to-[#050912]/84" />
        <div
          className={`absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(244,210,139,0.18)_0%,transparent_58%)] transition-opacity duration-700 ${
            celebrating ? 'animate-subtle-glow opacity-100' : 'opacity-0'
          }`}
        />
      </div>

      {/* Layer 1: Drifting Snow & Physics Fireworks Canvas */}
      <NightSkyCanvas
        ref={skyRef}
        celebrating={celebrating}
        fireworkSoundEnabled={fireworkSoundEnabled}
        soundVolume={volume}
      />

      {/* Layer 2: Minimal 3-Zone Floating Header */}
      <header
        data-no-firework
        className="fixed inset-x-0 top-0 z-20 px-4 py-4 sm:px-8 sm:py-5"
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 sm:gap-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => switchMode('realtime')}
            className="font-serif-kr shrink-0 whitespace-nowrap text-base font-bold tracking-tight text-[#fff9ea] transition-opacity hover:opacity-85 sm:text-lg"
          >
            2027 새해 카운트다운
          </button>

          {/* Zone 2: Clean single-line mode links */}
          <nav
            aria-label="시계 모드 선택"
            className="flex items-center gap-3 overflow-x-auto text-xs font-medium sm:gap-6 sm:text-sm"
          >
            <button
              type="button"
              onClick={() => switchMode('realtime')}
              className={`shrink-0 whitespace-nowrap border-b pb-0.5 transition-colors ${
                clockMode === 'realtime'
                  ? 'border-[#f4d28b] text-[#fff8e7]'
                  : 'border-transparent text-white/65 hover:text-white'
              }`}
            >
              실시간
            </button>
            <button
              type="button"
              onClick={() => switchMode('sim-song')}
              className={`shrink-0 whitespace-nowrap border-b pb-0.5 transition-colors ${
                clockMode === 'sim-song'
                  ? 'border-[#f4d28b] text-[#fff8e7]'
                  : 'border-transparent text-white/65 hover:text-white'
              }`}
            >
              <span className="hidden sm:inline">23:59:{pad2(Math.max(0, triggerSecond - 5))} </span>시뮬레이션
            </button>
            <button
              type="button"
              onClick={() => switchMode('sim-midnight')}
              className={`shrink-0 whitespace-nowrap border-b pb-0.5 transition-colors ${
                clockMode === 'sim-midnight'
                  ? 'border-[#f4d28b] text-[#fff8e7]'
                  : 'border-transparent text-white/65 hover:text-white'
              }`}
            >
              <span className="hidden sm:inline">자정 </span>직전 체험
            </button>
          </nav>

          {/* Zone 3: Single primary action button */}
          <button
            type="button"
            onClick={() => {
              ambientAudio.unlock();
              skyRef.current?.launchSalvo(5);
            }}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#f4d28b]/45 bg-[#090f1c]/55 px-3.5 text-xs font-medium text-[#fae2a7] backdrop-blur-md transition-colors hover:bg-[#f4d28b]/18 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4d28b]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>폭죽 터뜨리기</span>
          </button>
        </div>
      </header>

      {/* Layer 3: Upper-Sky Focal Countdown & Midnight Celebration */}
      <main className="pointer-events-none relative z-20 flex min-h-screen flex-col items-center justify-start px-4 pt-20 pb-28 text-center sm:pt-24">
        <div className="mx-auto w-full max-w-3xl">
          {/* Quiet unboxed metadata line (zero pills) */}
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs text-white/75 sm:text-sm">
            <span>원필 (DAY6)</span>
            <span aria-hidden="true" className="text-white/35">
              ·
            </span>
            <span className="font-serif-kr text-[#fae2a7]">행운을 빌어 줘</span>
            <span aria-hidden="true" className="text-white/35">
              ·
            </span>
            <span className="font-mono-clock">23:59:{paddedTriggerSec}</span>
            {clockMode !== 'realtime' && (
              <>
                <span aria-hidden="true" className="text-white/35">
                  ·
                </span>
                <span className="text-[#f4d28b]">미리보기 시계</span>
              </>
            )}
          </div>

          {/* Primary Date & Time Readout */}
          {celebrating && isFirstMidnightMinute ? (
            <div className="animate-gentle-bloom mt-5 sm:mt-6">
              <div className="font-mono-clock text-[clamp(2rem,5vw,3.6rem)] font-medium tracking-tight text-[#fff6e0] drop-shadow-[0_4px_24px_rgba(244,210,139,0.38)]">
                2027. 01. 01. <span className="text-[#f4d28b]">12:00</span>
              </div>
              <p className="mt-1 text-xs tracking-wide text-white/70">
                AM 12:00 자정 · {formattedTime}
              </p>
              <h1 className="font-serif-kr mt-4 text-balance text-[clamp(1.75rem,3.6vw,2.75rem)] font-bold leading-tight text-[#fff9ea] drop-shadow-[0_2px_16px_rgba(0,0,0,0.65)]">
                새해 복 많이 받으세요
              </h1>
              <p className="font-serif-kr mt-2.5 text-sm text-[#f7e7c4]/90 sm:text-base">
                아무쪼록 올 한 해도 당신의 모든 모험에 행운을 빌어 줘.
              </p>
            </div>
          ) : celebrating ? (
            <div className="animate-gentle-bloom mt-5 sm:mt-6">
              <div className="font-mono-clock flex flex-wrap items-baseline justify-center gap-x-4 gap-y-1 text-[clamp(1.9rem,4.6vw,3.4rem)] font-medium tracking-tight text-[#fff8e7] drop-shadow-[0_4px_22px_rgba(0,0,0,0.55)]">
                <span>{formattedDate}</span>
                <span className="text-[#f4d28b]">{formattedTime}</span>
              </div>
              <h1 className="font-serif-kr mt-3 text-balance text-[clamp(1.5rem,3vw,2.35rem)] font-bold text-[#fff9ea] drop-shadow-[0_2px_16px_rgba(0,0,0,0.65)]">
                2027. 01. 01. 12:00 · 새해가 밝았습니다
              </h1>
              <p className="font-serif-kr mt-2 text-sm text-[#f7e7c4]/85 sm:text-base">
                하늘을 클릭하면 원하는 곳에 불꽃놀이를 띄울 수 있습니다.
              </p>
            </div>
          ) : (
            <div className="mt-5 sm:mt-6">
              {/* Live Date (YYYY. MM. DD.) + Time (HH:mm:ss) */}
              <div
                aria-label="현재 날짜와 시간"
                className="font-mono-clock flex flex-wrap items-baseline justify-center gap-x-4 gap-y-1 text-[clamp(2rem,5.2vw,3.85rem)] font-medium tracking-tight text-[#fff9ea] drop-shadow-[0_4px_24px_rgba(0,0,0,0.6)]"
              >
                <span>{formattedDate}</span>
                <span className="text-[#f4d28b]">{formattedTime}</span>
              </div>

              {/* Countdown remaining until 2027. 01. 01. 12:00 (자정) */}
              {isFinalTen ? (
                <div className="mt-3 sm:mt-4">
                  <div
                    key={finalTenNumber}
                    className="animate-final-tick font-mono-clock text-[clamp(3.2rem,8vw,5.6rem)] font-semibold leading-none text-[#fae2a7] drop-shadow-[0_6px_30px_rgba(244,210,139,0.5)]"
                  >
                    {finalTenNumber}
                  </div>
                  <p className="font-serif-kr mt-2 text-sm text-[#fff4d8]/90 sm:text-base">
                    2027. 01. 01. 12:00 까지 {finalTenNumber}초
                  </p>
                </div>
              ) : (
                <div className="mt-4">
                  <div className="flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1 text-sm text-white/85 sm:gap-x-5 sm:text-lg">
                    <span className="text-xs text-white/60 sm:text-sm">
                      2027. 01. 01. 12:00 까지
                    </span>
                    <div className="font-mono-clock flex items-baseline gap-2 font-medium text-[#fff8e7] sm:gap-3">
                      <span>
                        {pad2(remaining.days)}
                        <span className="ml-0.5 font-sans text-xs font-normal text-white/65">일</span>
                      </span>
                      <span aria-hidden="true" className="text-white/30">
                        ·
                      </span>
                      <span>
                        {pad2(remaining.hours)}
                        <span className="ml-0.5 font-sans text-xs font-normal text-white/65">시간</span>
                      </span>
                      <span aria-hidden="true" className="text-white/30">
                        ·
                      </span>
                      <span>
                        {pad2(remaining.minutes)}
                        <span className="ml-0.5 font-sans text-xs font-normal text-white/65">분</span>
                      </span>
                      <span aria-hidden="true" className="text-white/30">
                        ·
                      </span>
                      <span className="text-[#f4d28b]">
                        {pad2(remaining.seconds)}
                        <span className="ml-0.5 font-sans text-xs font-normal text-[#f4d28b]/80">초</span>
                      </span>
                    </div>
                  </div>

                  {isInSongWindow && (
                    <p className="font-serif-kr mt-2.5 text-sm text-[#fae2a7] sm:text-base">
                      지금, 〈행운을 빌어 줘〉와 함께 새해를 기다리고 있습니다.
                    </p>
                  )}
                </div>
              )}

              {/* Subtle horizontal final-minute milestone bar */}
              <div className="mx-auto mt-5 max-w-md px-2 sm:mt-6">
                <div className="relative h-px w-full bg-white/20">
                  <div
                    className="absolute inset-y-0 left-0 bg-[#f4d28b] transition-all duration-150"
                    style={{ width: `${finalMinuteProgress}%` }}
                  />
                  {/* Marker for 23:59:20 trigger */}
                  <div
                    className="absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#060911] bg-[#f4d28b]"
                    style={{ left: `${triggerMarkPercent}%` }}
                  />
                  {/* Marker for 00:00:00 midnight fireworks */}
                  <div className="absolute top-1/2 right-0 h-2 w-2 translate-x-1/2 -translate-y-1/2 rounded-full border border-[#060911] bg-[#fff9ea]" />
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-white/60">
                  <span className="font-mono-clock">23:59:00</span>
                  <span
                    className={`font-mono-clock ${
                      isInSongWindow ? 'text-[#f4d28b]' : 'text-white/75'
                    }`}
                  >
                    23:59:{paddedTriggerSec} 노래 시작
                  </span>
                  <span className="font-mono-clock text-white/80">12:00 폭죽</span>
                </div>
              </div>

              {/* Quiet helper prompt before arming */}
              {!isArmed && !isInSongWindow && (
                <p className="mt-3 text-xs text-white/55">
                  브라우저 정책상 정확한 자동 재생을 위해 아래 ‘자동 재생 켜기’를 한 번 눌러 주세요.
                </p>
              )}
              {!isArmed && isInSongWindow && (
                <p className="mt-3 text-xs text-[#f4d28b]">
                  23:59:{paddedTriggerSec}가 지났습니다. 아래 재생 버튼으로 〈행운을 빌어 줘〉를 바로 시작해 보세요.
                </p>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Bottom Music Dock & Collapsible Video/Settings Drawer */}
      <div data-no-firework>
        <MusicDock
          audioSource={audioSource}
          onSelectSource={handleSelectSource}
          isArmed={isArmed}
          onToggleArm={handleToggleArm}
          isPlaying={isPlaying}
          onTogglePlay={handleTogglePlay}
          volume={volume}
          onChangeVolume={setVolume}
          fireworkSoundEnabled={fireworkSoundEnabled}
          onToggleFireworkSound={() => setFireworkSoundEnabled((v) => !v)}
          drawerOpen={drawerOpen}
          onToggleDrawer={() => setDrawerOpen((o) => !o)}
          triggerSecond={triggerSecond}
          onChangeTriggerSecond={setTriggerSecond}
          localFileName={localFileName}
          onUploadLocalFile={handleUploadLocalFile}
          ytPlayerRef={ytPlayerRef}
          ytError={ytError}
          onYtStateChange={setIsPlaying}
          onYtReady={() => setYtError(false)}
          onYtError={() => setYtError(true)}
          songTriggeredNotice={songTriggeredNotice}
        />
      </div>
    </div>
  );
}
