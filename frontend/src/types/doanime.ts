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

export interface ExternalResourceLink {
  name: string;
  url: string;
}

export interface DetailedTag {
  name: string;
  rank: number;
  is_spoiler: boolean;
  description?: string | null;
}

export interface ScoreBucket {
  score: number;
  votes: number;
  percentage: number;
}

export interface StatusBucket {
  status: string;
  amount: number;
}

export interface EpisodeSummary {
  number: number;
  title: string;
  title_japanese?: string | null;
  aired?: string | null;
  filler: boolean;
  recap: boolean;
  score?: number | null;
}

export interface CharacterCredit {
  name: string;
  role: string;
  image_url?: string | null;
  voice_actor?: string | null;
  voice_actor_image?: string | null;
}

export interface StaffCredit {
  name: string;
  role: string;
  image_url?: string | null;
}

export interface RelatedAnime {
  id: number;
  mal_id?: number | null;
  anilist_id?: number | null;
  title: string;
  relation_type: string;
  format: string;
  image_url?: string | null;
}

export interface RecommendedAnime {
  id: number;
  mal_id?: number | null;
  anilist_id?: number | null;
  title: string;
  score?: number | null;
  image_url?: string | null;
}

export interface ThemeSongs {
  openings: string[];
  endings: string[];
}

export interface AnimeItem {
  id: number;
  mal_id: number | null;
  anilist_id: number | null;
  title: string;
  title_english: string | null;
  title_japanese?: string | null;
  synonyms?: string[];
  format: AnimeFormat;
  season: SeasonName | null;
  season_year: number;
  studios: string[];
  producers?: string[];
  licensors?: string[];
  genres: string[];
  themes?: string[];
  demographics?: string[];
  tags_detailed?: DetailedTag[];
  source_type: string;
  episodes: number | null;
  duration_minutes: number | null;
  status: string;
  aired_string?: string | null;
  start_date?: string | null;
  end_date?: string | null;
  rating?: string | null;
  synopsis: string | null;
  background?: string | null;
  mal_score: number | null;
  scored_by?: number | null;
  anilist_score: number | null;
  anilist_mean_score?: number | null;
  kitsu_score?: number | null;
  kitsu_rank?: number | null;
  kitsu_popularity?: number | null;
  kitsu_url?: string | null;
  kitsu_age_guide?: string | null;
  verified_score: number | null;
  rank?: number | null;
  popularity_rank?: number | null;
  members: number;
  favorites?: number | null;
  hashtag?: string | null;
  broadcast_jst?: string | null;
  broadcast_day_th: string | null;
  broadcast_time_th: string | null;
  next_episode_number: number | null;
  next_airing_at: string | null;
  image_url: string | null;
  banner_image?: string | null;
  trailer_youtube_id?: string | null;
  trailer_url?: string | null;
  mal_url: string | null;
  anilist_url: string | null;
  external_links?: ExternalResourceLink[];
  streaming_links: StreamingLink[];
  characters?: CharacterCredit[];
  staff?: StaffCredit[];
  relations?: RelatedAnime[];
  recommendations?: RecommendedAnime[];
  theme_songs?: ThemeSongs | null;
  score_distribution?: ScoreBucket[];
  status_distribution?: StatusBucket[];
  episode_list?: EpisodeSummary[];
  pictures?: string[];
  details_loaded?: boolean;
}

export interface HeadlineItem {
  id: number;
  external_id?: string | null;
  title: string;
  title_th?: string | null;
  summary: string | null;
  summary_th?: string | null;
  content?: string | null;
  content_th?: string | null;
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
