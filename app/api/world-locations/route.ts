import { NextResponse, type NextRequest } from "next/server";
import {
  getAllWorldCountries,
  queryCountryCities,
} from "@/lib/domain/world-countries-server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const country = searchParams.get("country")?.trim().toUpperCase();
  const q = searchParams.get("q") ?? "";

  if (!country) {
    const countries = getAllWorldCountries();
    return NextResponse.json({
      countries,
      totalCountries: countries.length,
    });
  }

  const { cities, totalCities } = queryCountryCities(country, q, 90);
  return NextResponse.json(
    {
      country,
      cities,
      totalCities,
    },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
