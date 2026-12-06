export type ButtonType = 'claim' | 'link' | 'save_address' | 'join' | 'call' | 'calendar';

export interface Segment { id: string; srcStart: number; srcEnd: number; cutStart: number }

export interface AdButton {
  type: ButtonType;
  label?: string;
  status?: 'stated_in_ad' | 'verify' | 'confirmed';
  [key: string]: unknown;
}

export interface DemoAd {
  id: string;
  brand: string;
  category: string;
  startCut: number;
  windowEndCut?: number;
  visual: 'video' | 'audio_only';
  allowReplay?: boolean;
  headline: string;
  spot: {
    file: string;
    poster: string;
    durationSec: number;
    source: { primary: [number, number]; alternate: [number, number] };
  };
  buttons: AdButton[];
}

export interface DemoConfig {
  version: number;
  title: string;
  totalCutSec: number;
  hideUnverified?: boolean;
  source: { youtubeId: string; segments: Segment[] };
  assets: { baseEnvVar: string; game: string; gamePoster: string };
  labels: { strip: string; claim: string };
  ads: DemoAd[];
}

export type PlayerState = 'playing' | 'paused' | 'buffering' | 'ended' | 'blocked';

export interface PlayerAdapter {
  mount(el: HTMLElement): Promise<void>;
  play(): Promise<void>;
  pause(): void;
  seekCut(cutSec: number): void;
  getCutTime(): number;
  getSrcTime(): number;
  setVolume(v: number): void;
  onState(cb: (s: PlayerState) => void): void;
  destroy(): void;
}

export interface SavedOffer { id: string; adId: string; brand: string; title: string; detail: string; code: string; ts: number }
export interface SavedPlace { id: string; adId: string; brand: string; name: string; addressLines: string[]; ts: number }
export interface SavedCard { id: string; adId: string; brand: string; program: string; perk: string; ts: number }
