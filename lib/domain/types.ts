// Pure TypeScript domain types designed to be shared between Next.js (web) and Expo (mobile).

export type BrewMethod =
  | "pour_over"
  | "espresso"
  | "aeropress"
  | "french_press"
  | "cold_brew"
  | "moka_pot"
  | "syphon";

export type ProcessMethod =
  | "washed"
  | "natural"
  | "honey"
  | "anaerobic"
  | "wet_hulled"
  | "experimental";

export type RoastLevel =
  | "light"
  | "light_medium"
  | "medium"
  | "medium_dark"
  | "dark";

export interface Profile {
  id: string;
  username: string;
  display_name: string;
  avatar_url: string | null;
  bio: string;
  home_country: string;
  gear_list: string[];
  created_at: string;
}

export interface CoffeeOrigin {
  id: string;
  country_code: string;
  country_name: string;
  country_name_ko: string;
  region_name: string;
  region_name_ko: string;
  sub_region: string | null;
  latitude: number;
  longitude: number;
  altitude_range: string | null;
  characteristic_notes: string[];
  is_coffee_belt: boolean;
}

export interface BeanMapOriginStat {
  origin_id: string;
  country_code: string;
  country_name: string;
  country_name_ko: string;
  region_name: string;
  region_name_ko: string;
  latitude: number;
  longitude: number;
  altitude_range: string | null;
  log_count: number;
  avg_rating: number;
  top_flavors: string[];
}

export interface Cafe {
  id: string;
  name: string;
  country_code: string;
  city: string;
  address: string;
  latitude: number;
  longitude: number;
  is_roastery: boolean;
  tags: string[];
  description: string;
  website_url: string | null;
  instagram_handle: string | null;
  cover_photo_url: string | null;
  avg_rating: number;
  review_count: number;
}

export interface CafeReview {
  id: string;
  cafe_id: string;
  user_id: string;
  author_name: string;
  rating: number;
  content: string;
  ordered_menus: string[];
  tags: string[];
  photos: string[];
  visited_at: string;
}

export type BeanInventoryStatus = "degassing" | "peak" | "finished";

export interface BeanLog {
  id: string;
  user_id: string;
  author_name: string;
  author_avatar_url?: string | null;
  origin_id: string;
  origin_country_code: string;
  origin_country_ko: string;
  origin_region_ko: string;
  roastery_cafe_id: string | null;
  bean_name: string;
  roaster_name: string;
  process: ProcessMethod;
  roast_level: RoastLevel;
  variety: string | null;
  flavor_notes: string[];
  acidity: number;
  sweetness: number;
  body: number;
  balance: number;
  rating: number;
  brew_method: BrewMethod;
  memo: string;
  photo_url: string | null;
  is_public: boolean;
  tasted_at: string;
  roasted_at?: string | null;
  inventory_status?: BeanInventoryStatus;
  remaining_grams?: number | null;
}

export interface CafeCollection {
  id: string;
  user_id: string;
  author_name?: string;
  title: string;
  description: string;
  city_tag: string;
  share_slug: string;
  is_public: boolean;
  created_at: string;
  items: Array<{
    id: string;
    cafe_id: string;
    note: string;
    sort_order: number;
    cafe: Cafe;
  }>;
}

export interface AppNotification {
  id: string;
  type: "like" | "comment" | "follow";
  actor_name: string;
  post_id: string | null;
  message: string;
  is_read: boolean;
  created_at: string;
}

export type CommunityBoardCategory =
  | "free"
  | "question"
  | "review"
  | "gear"
  | "recipe";

export interface BrewStep {
  at_sec: number;
  pour_ml: number;
  note: string;
}

export interface BrewRecipe {
  category?: CommunityBoardCategory;
  dose_g?: number;
  water_ml?: number;
  water_temp_c?: number;
  grind_size?: string;
  total_time_sec?: number;
  steps?: BrewStep[];
  tip_beans?: number;
  accepted_comment_id?: string | null;
}

export interface HomeCafePost {
  id: string;
  user_id: string;
  author_name: string;
  author_username: string;
  author_avatar_url?: string | null;
  bean_log_id: string | null;
  bean_summary?: string;
  title: string;
  content: string;
  brew_method: BrewMethod;
  recipe: BrewRecipe;
  gear_tags: string[];
  photos: string[];
  like_count: number;
  comment_count: number;
  created_at: string;
}
