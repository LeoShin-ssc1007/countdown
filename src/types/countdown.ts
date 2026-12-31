export type ClockMode = 'realtime' | 'sim-song' | 'sim-midnight';

export type AudioSourceType = 'yt-audio' | 'yt-live' | 'local' | 'chime';

export interface SongSourceConfig {
  id: AudioSourceType;
  label: string;
  subtitle: string;
  youtubeId?: string;
}

export const SONG_SOURCES: SongSourceConfig[] = [
  {
    id: 'yt-audio',
    label: '공식 음원',
    subtitle: '원필 · 행운을 빌어 줘 (JYP 공식)',
    youtubeId: 'hrXCP0xeoA8',
  },
  {
    id: 'yt-live',
    label: '라이브 클립',
    subtitle: 'WONPIL A journey LIVE CLIP',
    youtubeId: '5gR8kqgv9oc',
  },
  {
    id: 'local',
    label: '내 음원 파일',
    subtitle: 'MP3 · M4A · WAV 직접 불러오기',
  },
  {
    id: 'chime',
    label: '오르골 미리듣기',
    subtitle: '인터넷 제한 시 대체 벨 멜로디',
  },
];

// Target: 2027-01-01 00:00:00 (local time = 밤 12시 / AM 12:00 자정)
export const TARGET_YEAR = 2027;
export const TARGET_MONTH = 1;
export const TARGET_DAY = 1;

export interface TimeParts {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  ms: number;
}

export interface RemainingParts {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isPast: boolean;
}
