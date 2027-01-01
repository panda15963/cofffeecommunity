import { z } from "zod";
import { sanitizeHttpUrl } from "@/lib/security/url";

const safeOptionalHttpUrlSchema = z
  .string()
  .optional()
  .nullable()
  .transform((val) => {
    if (!val || !val.trim()) return null;
    return val.trim();
  })
  .refine(
    (val) => val === null || sanitizeHttpUrl(val) !== null,
    "올바른 http(s) URL만 입력할 수 있습니다."
  );

export const createBeanLogSchema = z.object({
  origin_id: z.string().min(1, "원두 산지를 선택해 주세요."),
  roastery_cafe_id: z.string().optional().nullable(),
  bean_name: z.string().min(1, "원두 이름을 입력해 주세요.").max(120),
  roaster_name: z.string().min(1, "로스터리 이름을 입력해 주세요.").max(100),
  process: z.enum([
    "washed",
    "natural",
    "honey",
    "anaerobic",
    "wet_hulled",
    "experimental",
  ]),
  roast_level: z.enum([
    "light",
    "light_medium",
    "medium",
    "medium_dark",
    "dark",
  ]),
  variety: z.string().max(80).optional().nullable(),
  flavor_notes: z.array(z.string()).max(8),
  acidity: z.number().int().min(1).max(5),
  sweetness: z.number().int().min(1).max(5),
  body: z.number().int().min(1).max(5),
  balance: z.number().int().min(1).max(5),
  rating: z.number().min(0.5).max(5),
  brew_method: z.enum([
    "pour_over",
    "espresso",
    "aeropress",
    "french_press",
    "cold_brew",
    "moka_pot",
    "syphon",
  ]),
  memo: z.string().max(1000).optional().default(""),
  photo_url: safeOptionalHttpUrlSchema,
  is_public: z.boolean().default(true),
  tasted_at: z.string().min(8),
  roasted_at: z.string().optional().nullable(),
  inventory_status: z.enum(["degassing", "peak", "finished"]).optional().default("peak"),
  remaining_grams: z.number().int().min(0).max(5000).optional().nullable(),
});

export const createCafeSchema = z.object({
  name: z.string().min(1, "카페 이름을 입력해 주세요.").max(120),
  country_code: z.string().length(2, "2자리 국가 코드를 입력해 주세요."),
  city: z.string().min(1, "도시명을 입력해 주세요.").max(80),
  address: z.string().min(1, "주소를 입력해 주세요.").max(200),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  is_roastery: z.boolean().default(false),
  tags: z.array(z.string()).max(8),
  description: z.string().max(600).optional().default(""),
  website_url: safeOptionalHttpUrlSchema,
  instagram_handle: z.string().max(60).optional().nullable(),
});

export const createHomeCafePostSchema = z.object({
  title: z.string().min(2, "제목을 2자 이상 입력해 주세요.").max(120),
  content: z.string().min(2, "내용을 2자 이상 입력해 주세요.").max(2000),
  brew_method: z
    .enum([
      "pour_over",
      "espresso",
      "aeropress",
      "french_press",
      "cold_brew",
      "moka_pot",
      "syphon",
    ])
    .default("pour_over"),
  bean_log_id: z.string().optional().nullable(),
  gear_tags: z.array(z.string()).max(8),
  recipe: z.object({
    category: z
      .enum(["free", "question", "review", "gear", "recipe"])
      .optional(),
    dose_g: z.number().positive().optional(),
    water_ml: z.number().positive().optional(),
    water_temp_c: z.number().min(1).max(100).optional(),
    grind_size: z.string().max(80).optional(),
    total_time_sec: z.number().positive().optional(),
  }),
});

export type CreateBeanLogInput = z.infer<typeof createBeanLogSchema>;
export type CreateCafeInput = z.infer<typeof createCafeSchema>;
export type CreateHomeCafePostInput = z.infer<typeof createHomeCafePostSchema>;
