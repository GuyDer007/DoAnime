export type SeasonName = "winter" | "spring" | "summer" | "fall";
export type AnimeFormat = "TV" | "Movie" | "OVA" | "ONA" | "Special";
export type ChartTab = "TV" | "Movies" | "OVAs" | "All" | "Streams" | "Static";
export type NavView = "chart" | "browse" | "schedule" | "headlines" | "mylist";
export type WatchlistStatus =
  | "Watching"
  | "Completed"
  | "On-Hold"
  | "Dropped"
  | "Plan to Watch";

export interface StreamingLink {
  platform_name: string;
  audio_sub_lang: string;
  region: string;
  url: string;
  is_official: boolean;
}

export interface AnimeItem {
  id: number;
  mal_id: number | null;
  anilist_id: number | null;
  title: string;
  title_english: string | null;
  title_japanese?: string | null;
  format: AnimeFormat;
  season: SeasonName | null;
  season_year: number;
  studios: string[];
  genres: string[];
  source_type: string;
  episodes: number | null;
  duration_minutes: number | null;
  status: string;
  synopsis: string | null;
  mal_score: number | null;
  anilist_score: number | null;
  verified_score: number | null;
  members: number;
  broadcast_day_th: string | null;
  broadcast_time_th: string | null;
  next_episode_number: number | null;
  next_airing_at: string | null; // ISO UTC timestamp for live countdown
  image_url: string | null;
  mal_url: string | null;
  anilist_url: string | null;
  streaming_links: StreamingLink[];
}

export interface HeadlineItem {
  id: number;
  title: string;
  summary: string | null;
  category: string;
  source_name: string;
  source_url: string | null;
  image_url: string | null;
  published_at: string;
}

export interface WatchlistEntry {
  anime_id: number;
  title: string;
  image_url: string | null;
  season_year: number;
  format: AnimeFormat;
  status: WatchlistStatus;
  episodes_watched: number;
  total_episodes: number | null;
  user_score: number;
}

export interface AnimeEra {
  id: string;
  label: string;
  yearsLabel: string;
  startYear: number;
  endYear: number;
  highlightYear: number;
  highlightSeason: SeasonName;
  description: string;
}
