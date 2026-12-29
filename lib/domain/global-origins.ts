import rawOrigins from "./global-origins-data.json";
import type { CoffeeOrigin } from "./types";

type RawOriginTuple = [
  country_code: string,
  country_name: string,
  country_name_ko: string,
  region_name: string,
  region_name_ko: string,
  sub_region: string,
  latitude: number,
  longitude: number,
  altitude_range: string,
  characteristic_notes: string[],
];

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 24);
}

// Keep legacy IDs exact for existing sample bean logs
const LEGACY_ID_OVERRIDES: Record<string, string> = {
  "ET:Yirgacheffe": "origin-et-yirgacheffe",
  "ET:Guji": "origin-et-guji",
  "KE:Nyeri": "origin-ke-nyeri",
  "CO:Huila": "origin-co-huila",
  "PA:Boquete": "origin-pa-boquete",
  "CR:Tarrazu": "origin-cr-tarrazu",
  "GT:Antigua": "origin-gt-antigua",
  "BR:Sul de Minas": "origin-br-suldeminas",
  "ID:Sumatra Gayo": "origin-id-gayo",
  "YE:Haraz": "origin-ye-haraz",
  "TW:Alishan": "origin-tw-alishan",
};

export const GLOBAL_COFFEE_ORIGINS: CoffeeOrigin[] = (
  rawOrigins as RawOriginTuple[]
).map(
  ([
    country_code,
    country_name,
    country_name_ko,
    region_name,
    region_name_ko,
    sub_region,
    latitude,
    longitude,
    altitude_range,
    characteristic_notes,
  ]) => {
    const key = `${country_code}:${region_name}`;
    const id =
      LEGACY_ID_OVERRIDES[key] ??
      `origin-${country_code.toLowerCase()}-${slugify(region_name)}`;

    return {
      id,
      country_code,
      country_name,
      country_name_ko,
      region_name,
      region_name_ko,
      sub_region,
      latitude,
      longitude,
      altitude_range,
      characteristic_notes,
      is_coffee_belt: true,
    };
  }
);
