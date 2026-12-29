import countries from "world-countries";
import { City } from "country-state-city";
import {
  WORLD_LOCATIONS,
  type CityOption,
  type ContinentName,
  type WorldCountryItem,
} from "./world-locations";

const koRegionNames =
  typeof Intl !== "undefined" && typeof Intl.DisplayNames !== "undefined"
    ? new Intl.DisplayNames(["ko"], { type: "region" })
    : null;

const curatedCountryByCode = new Map(
  WORLD_LOCATIONS.map((c) => [c.code.toUpperCase(), c])
);

function mapToContinent(region: string, subregion: string): ContinentName | null {
  if (region === "Antarctic") return null;
  if (region === "Asia") {
    return subregion === "Western Asia" ? "중동·아프리카" : "아시아";
  }
  if (region === "Europe") return "유럽";
  if (region === "Americas") {
    return subregion === "South America" ? "남미" : "북미·중미";
  }
  if (region === "Oceania") return "오세아니아";
  if (region === "Africa") return "중동·아프리카";
  return null;
}

function resolveKoreanName(
  code: string,
  fallbackKor: string | undefined,
  fallbackEn: string
): string {
  const curated = curatedCountryByCode.get(code);
  if (curated) return curated.nameKo;

  try {
    const intlName = koRegionNames?.of(code);
    if (intlName && intlName !== code) return intlName;
  } catch {
    // ignore unsupported codes
  }

  return fallbackKor || fallbackEn;
}

let cachedAllCountries: WorldCountryItem[] | null = null;

export function getAllWorldCountries(): WorldCountryItem[] {
  if (cachedAllCountries) return cachedAllCountries;

  const list: WorldCountryItem[] = [];

  for (const c of countries) {
    const code = c.cca2?.toUpperCase();
    if (!code) continue;

    const continent = mapToContinent(c.region, c.subregion);
    if (!continent) continue;

    const lat = Number(c.latlng?.[0] ?? 0);
    const lng = Number(c.latlng?.[1] ?? 0);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

    list.push({
      code,
      flag: "",
      nameKo: resolveKoreanName(code, c.translations?.kor?.common, c.name.common),
      nameEn: c.name.common,
      continent,
      capitalName: c.capital?.[0] ?? null,
      lat: Number(lat.toFixed(4)),
      lng: Number(lng.toFixed(4)),
    });
  }

  // Sort alphabetically in Korean, keeping South Korea right at the top of Asia for convenience
  list.sort((a, b) => {
    if (a.code === "KR") return -1;
    if (b.code === "KR") return 1;
    return a.nameKo.localeCompare(b.nameKo, "ko");
  });

  cachedAllCountries = list;
  return list;
}

const countryCitiesCache = new Map<string, CityOption[]>();

function normalizeCityName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[\s-]+(si|gun|gu|shi|ku|city|county)$/i, "")
    .replace(/[^a-z0-9가-힣]+/g, "");
}

function getAllCitiesForCountryInternal(countryCode: string): CityOption[] {
  const code = countryCode.toUpperCase();
  const cached = countryCitiesCache.get(code);
  if (cached) return cached;

  const countryMeta = getAllWorldCountries().find((c) => c.code === code);
  const curated = curatedCountryByCode.get(code);

  const result: CityOption[] = [];
  const seenNames = new Set<string>();
  const seenCoords = new Set<string>();
  const seenIds = new Set<string>();

  // 1) Curated major cities with Korean names first
  if (curated) {
    for (const city of curated.cities) {
      result.push({ ...city, isMajor: true });
      seenIds.add(city.id);
      seenNames.add(normalizeCityName(city.nameEn));
      seenNames.add(normalizeCityName(city.nameKo));
      seenCoords.add(`${city.lat.toFixed(2)},${city.lng.toFixed(2)}`);
    }
  }

  // 2) Full country-state-city list for this country
  const rawCities = City.getCitiesOfCountry(code) ?? [];
  const capitalNorm = countryMeta?.capitalName
    ? normalizeCityName(countryMeta.capitalName)
    : "";

  const nonMajor: CityOption[] = [];
  let capitalItem: CityOption | null = null;

  for (const item of rawCities) {
    const lat = Number(item.latitude);
    const lng = Number(item.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue;

    const cleanName = item.name.trim();
    if (!cleanName) continue;

    const normalizedName = normalizeCityName(cleanName);
    const coordKey = `${lat.toFixed(2)},${lng.toFixed(2)}`;

    if (!normalizedName || seenNames.has(normalizedName)) {
      continue;
    }
    if (seenCoords.has(coordKey)) continue;

    seenNames.add(normalizedName);
    seenCoords.add(coordKey);

    const slug =
      cleanName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") || "city";
    const baseId = `${code.toLowerCase()}-${slug}-${lat.toFixed(3)}-${lng.toFixed(3)}`;
    let uniqueId = baseId;
    let suffix = 2;
    while (seenIds.has(uniqueId)) {
      uniqueId = `${baseId}-${suffix}`;
      suffix += 1;
    }
    seenIds.add(uniqueId);

    const cityOpt: CityOption = {
      id: uniqueId,
      nameKo: cleanName,
      nameEn: cleanName,
      lat: Number(lat.toFixed(4)),
      lng: Number(lng.toFixed(4)),
      zoom: 13,
      span: 0.09,
    };

    if (capitalNorm && !capitalItem && normalizedName === capitalNorm) {
      capitalItem = { ...cityOpt, isMajor: true };
    } else {
      nonMajor.push(cityOpt);
    }
  }

  if (capitalItem) {
    result.unshift(capitalItem);
  }

  nonMajor.sort((a, b) => a.nameEn.localeCompare(b.nameEn, "en"));
  result.push(...nonMajor);

  // 3) Guarantee every country/territory has at least 1 selectable area (capital / country center)
  if (result.length === 0 && countryMeta) {
    const fallbackName = countryMeta.capitalName || `${countryMeta.nameKo} 중심`;
    result.push({
      id: `${code.toLowerCase()}-capital`,
      nameKo: fallbackName,
      nameEn: countryMeta.capitalName || countryMeta.nameEn,
      lat: countryMeta.lat,
      lng: countryMeta.lng,
      zoom: 12,
      span: 0.12,
      isMajor: true,
    });
  }

  countryCitiesCache.set(code, result);
  return result;
}

export function queryCountryCities(
  countryCode: string,
  query: string,
  limit = 90
): { cities: CityOption[]; totalCities: number } {
  const all = getAllCitiesForCountryInternal(countryCode);
  const q = query.trim().toLowerCase();

  if (!q) {
    return {
      cities: all.slice(0, limit),
      totalCities: all.length,
    };
  }

  const matched = all.filter(
    (c) =>
      c.nameKo.toLowerCase().includes(q) || c.nameEn.toLowerCase().includes(q)
  );

  return {
    cities: matched.slice(0, limit),
    totalCities: all.length,
  };
}
