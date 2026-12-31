import { useRef } from 'react';
import {
  Bell,
  BellRing,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Pause,
  Play,
  Sparkles,
  Upload,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AudioSourceType, SONG_SOURCES } from '../types/countdown';
import { YouTubePlayer, YouTubePlayerHandle } from './YouTubePlayer';

const LANTERN_THUMB = '/src/assets/images/lucky_lantern_night_1798727797953.jpg';

interface MusicDockProps {
  audioSource: AudioSourceType;
  onSelectSource: (src: AudioSourceType) => void;
  isArmed: boolean;
  onToggleArm: () => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  volume: number;
  onChangeVolume: (vol: number) => void;
  fireworkSoundEnabled: boolean;
  onToggleFireworkSound: () => void;
  drawerOpen: boolean;
  onToggleDrawer: () => void;
  triggerSecond: number;
  onChangeTriggerSecond: (sec: number) => void;
  localFileName: string | null;
  onUploadLocalFile: (file: File) => void;
  ytPlayerRef: React.RefObject<YouTubePlayerHandle | null>;
  ytError: boolean;
  onYtStateChange: (playing: boolean) => void;
  onYtReady: () => void;
  onYtError: () => void;
  songTriggeredNotice: boolean;
}

export function MusicDock({
  audioSource,
  onSelectSource,
  isArmed,
  onToggleArm,
  isPlaying,
  onTogglePlay,
  volume,
  onChangeVolume,
  fireworkSoundEnabled,
  onToggleFireworkSound,
  drawerOpen,
  onToggleDrawer,
  triggerSecond,
  onChangeTriggerSecond,
  localFileName,
  onUploadLocalFile,
  ytPlayerRef,
  ytError,
  onYtStateChange,
  onYtReady,
  onYtError,
  songTriggeredNotice,
}: MusicDockProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const currentSource = SONG_SOURCES.find((s) => s.id === audioSource) ?? SONG_SOURCES[0];
  const isYouTube = audioSource === 'yt-audio' || audioSource === 'yt-live';
  const activeVideoId = currentSource.youtubeId ?? 'hrXCP0xeoA8';
  const paddedSec = String(triggerSecond).padStart(2, '0');

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30">
      {/* Keep YouTube iframe mounted in DOM at all times so browser never suspends audio playback */}
      <div
        className={`transition-all duration-200 ${
          drawerOpen
            ? 'pointer-events-auto mx-auto mb-3 max-w-5xl translate-y-0 px-4 opacity-100'
            : 'pointer-events-none fixed right-4 bottom-20 h-[150px] w-[260px] translate-y-2 overflow-hidden opacity-0'
        }`}
      >
        <div className="overflow-hidden rounded-xl border border-white/12 bg-[#080e1a]/92 p-4 shadow-2xl backdrop-blur-xl sm:p-5">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-stretch">
            {/* Left: Video / Source Preview */}
            <div className="w-full shrink-0 lg:w-[320px]">
              <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-white/10 bg-[#04070d]">
                <div
                  className={`h-full w-full ${isYouTube ? 'block' : 'invisible absolute inset-0'}`}
                >
                  <YouTubePlayer
                    ref={ytPlayerRef}
                    videoId={activeVideoId}
                    volume={volume}
                    onStateChange={onYtStateChange}
                    onReady={onYtReady}
                    onError={onYtError}
                  />
                </div>

                {!isYouTube && (
                  <div className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center">
                    <img
                      src={LANTERN_THUMB}
                      alt="별빛 등불 일러스트"
                      referrerPolicy="no-referrer"
                      className="h-14 w-14 rounded-lg object-cover opacity-90"
                    />
                    <p className="text-sm font-medium text-[#f5f3ee]">
                      {audioSource === 'local'
                        ? localFileName || '선택된 음원 파일 없음'
                        : '겨울밤 오르골 멜로디'}
                    </p>
                    <p className="text-xs text-white/60">
                      {audioSource === 'local'
                        ? '브라우저 안에서 안전하게 재생됩니다.'
                        : '유튜브 재생이 제한된 환경에서 사용하세요.'}
                    </p>
                  </div>
                )}
              </div>

              {ytError && isYouTube && (
                <p className="mt-2 text-xs leading-relaxed text-[#f6c58b]">
                  유튜브 임베드 재생이 제한되었습니다. 오른쪽에서 ‘내 음원 파일’ 또는 ‘오르골 미리듣기’를 선택해 주세요.
                </p>
              )}

              {isYouTube && (
                <a
                  href={`https://www.youtube.com/watch?v=${activeVideoId}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-1.5 text-xs text-white/60 transition-colors hover:text-[#f4d28b]"
                >
                  <span>YouTube에서 직접 열기</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>

            {/* Right: Source selection & trigger timing */}
            <div className="flex flex-1 flex-col justify-between gap-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-serif-kr text-base font-bold text-[#f5f3ee]">
                    재생 방식 및 타이밍 설정
                  </h3>
                  <button
                    type="button"
                    onClick={onToggleDrawer}
                    className="whitespace-nowrap rounded-md px-2 py-1 text-xs text-white/60 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    닫기
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  {SONG_SOURCES.map((src) => {
                    const active = src.id === audioSource;
                    return (
                      <button
                        key={src.id}
                        type="button"
                        onClick={() => onSelectSource(src.id)}
                        className={`rounded-lg border px-3 py-2.5 text-left transition-colors ${
                          active
                            ? 'border-[#f4d28b]/60 bg-[#f4d28b]/14 text-[#fff8e7]'
                            : 'border-white/10 bg-white/[0.03] text-white/75 hover:border-white/25 hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="text-xs font-semibold whitespace-nowrap">{src.label}</div>
                        <div className="mt-0.5 truncate text-[11px] text-white/55">
                          {src.subtitle}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {audioSource === 'local' && (
                  <div className="mt-3 flex items-center gap-3">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) onUploadLocalFile(file);
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 whitespace-nowrap rounded-lg border border-white/15 bg-white/8 px-3.5 py-2 text-xs font-medium text-[#f5f3ee] transition-colors hover:bg-white/14"
                    >
                      <Upload className="h-3.5 w-3.5" />
                      <span>음원 파일 선택</span>
                    </button>
                    <span className="truncate text-xs text-white/60">
                      {localFileName || 'MP3, M4A, WAV 지원'}
                    </span>
                  </div>
                )}
              </div>

              <div className="border-t border-white/10 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium text-[#f5f3ee]">자동 시작 시각</div>
                    <p className="text-[11px] text-white/55">
                      기본값 23:59:20 · 음원 전주 길이에 맞춰 미세 조정할 수 있습니다.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onChangeTriggerSecond(Math.max(0, triggerSecond - 1))}
                      className="flex h-8 w-8 items-center justify-center rounded-md border border-white/15 text-sm text-white/80 hover:bg-white/10"
                      aria-label="1초 앞당기기"
                    >
                      −
                    </button>
                    <span className="font-mono-clock min-w-[82px] text-center text-sm font-medium text-[#f4d28b]">
                      23:59:{paddedSec}
                    </span>
                    <button
                      type="button"
                      onClick={() => onChangeTriggerSecond(Math.min(59, triggerSecond + 1))}
                      className="flex h-8 w-8 items-center justify-center rounded-md border border-white/15 text-sm text-white/80 hover:bg-white/10"
                      aria-label="1초 늦추기"
                    >
                      +
                    </button>
                    {triggerSecond !== 20 && (
                      <button
                        type="button"
                        onClick={() => onChangeTriggerSecond(20)}
                        className="whitespace-nowrap px-2 py-1 text-[11px] text-white/60 hover:text-[#f4d28b]"
                      >
                        20초로 복귀
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Bottom Music Dock Bar */}
      <div className="pointer-events-auto border-t border-white/12 bg-[#060b14]/82 backdrop-blur-xl">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:gap-6 sm:px-6">
          {/* Left: Track info */}
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-white/12 bg-[#0d1526]">
              <img
                src={LANTERN_THUMB}
                alt="행운을 빌어 줘 별빛 등불"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <div className="truncate font-serif-kr text-sm font-bold text-[#f5f3ee]">
                행운을 빌어 줘
              </div>
              <div className="flex items-center gap-1.5 truncate text-[11px] text-white/60">
                <span>원필 (DAY6)</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-clock">23:59:{paddedSec}</span>
                {songTriggeredNotice && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#f4d28b]">재생 중</span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Center: Play & Arm controls */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onTogglePlay}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/8 text-[#f5f3ee] transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4d28b]"
              aria-label={isPlaying ? '일시정지' : '지금 재생'}
              title={isPlaying ? '일시정지' : '지금 미리 듣기'}
            >
              {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="ml-0.5 h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onToggleArm}
              className={`inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-lg px-3.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f4d28b] sm:px-4 ${
                isArmed
                  ? 'bg-[#f4d28b] text-[#090e19] hover:bg-[#fae2a7]'
                  : 'border border-[#f4d28b]/45 bg-[#f4d28b]/10 text-[#f6deb0] hover:bg-[#f4d28b]/20'
              }`}
            >
              {isArmed ? (
                <>
                  <BellRing className="h-3.5 w-3.5 shrink-0" />
                  <span>자동 재생 대기 중</span>
                </>
              ) : (
                <>
                  <Bell className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    <span className="hidden sm:inline">23:59:{paddedSec} </span>자동 재생 켜기
                  </span>
                </>
              )}
            </button>
          </div>

          {/* Right: Audio settings & Drawer toggle */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-2 md:flex">
              <button
                type="button"
                onClick={() => onChangeVolume(volume === 0 ? 75 : 0)}
                className="flex h-8 w-8 items-center justify-center rounded-md text-white/70 transition-colors hover:bg-white/10 hover:text-white"
                aria-label={volume === 0 ? '음소거 해제' : '음소거'}
              >
                {volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={volume}
                onChange={(e) => onChangeVolume(Number(e.target.value))}
                className="gold-slider w-20"
                aria-label="음량 조절"
              />
            </div>

            <button
              type="button"
              onClick={onToggleFireworkSound}
              className={`hidden h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 text-xs transition-colors lg:inline-flex ${
                fireworkSoundEnabled
                  ? 'border-[#f4d28b]/40 bg-[#f4d28b]/10 text-[#f4d28b]'
                  : 'border-white/10 text-white/55 hover:bg-white/8 hover:text-white/85'
              }`}
              title="폭죽 소리 켜기 또는 끄기"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>폭죽 소리 {fireworkSoundEnabled ? '켬' : '끔'}</span>
            </button>

            <button
              type="button"
              onClick={onToggleDrawer}
              className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/12 bg-white/[0.04] px-3 text-xs font-medium text-white/85 transition-colors hover:bg-white/10"
            >
              <span className="hidden sm:inline">{drawerOpen ? '접기' : '영상 · 설정'}</span>
              <span className="sm:hidden">설정</span>
              {drawerOpen ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
