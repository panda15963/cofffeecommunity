import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

async function main() {
  loadEnvLocal();

  const rawSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!rawSupabaseUrl || !serviceKey) {
    console.error(
      "[오류] NEXT_PUBLIC_SUPABASE_URL 과 SUPABASE_SERVICE_ROLE_KEY 가 .env.local 에 필요합니다.\n" +
        "   Supabase Dashboard → Project Settings → API Keys 에서 Secret / service_role 키를 추가해 주세요."
    );
    process.exitCode = 1;
    return;
  }

  if (serviceKey.startsWith("sb_publishable_")) {
    console.error(
      "[오류] SUPABASE_SERVICE_ROLE_KEY 에 공개 키(sb_publishable_...)가 입력되어 있습니다.\n" +
        "   Supabase Dashboard → API Keys → Secret keys (sb_secret_...) 또는 Legacy service_role 키를 넣어주세요."
    );
    process.exitCode = 1;
    return;
  }

  const supabaseUrl = new URL(rawSupabaseUrl).origin;

  const dataPath = path.resolve(
    process.cwd(),
    "lib/domain/global-origins-data.json"
  );
  const raw = JSON.parse(fs.readFileSync(dataPath, "utf8"));

  const rows = raw.map(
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
    ]) => ({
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
    })
  );

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  console.log(`전 세계 원두 생산지역 ${rows.length}곳을 Supabase에 적재합니다...`);

  const { error } = await supabase
    .from("coffee_origins")
    .upsert(rows, { onConflict: "country_code,region_name" });

  if (error) {
    console.error("[오류] 원두 산지 적재 실패:", error.message);
    process.exitCode = 1;
    return;
  }

  console.log(`[완료] 총 ${rows.length}개 전 세계 커피 산지가 DB에 반영되었습니다.`);
}

main();
