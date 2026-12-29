-- ============================================================================
-- Global Coffee Belt Origins Seed Data (22 Countries / 32 Iconic Regions)
-- ============================================================================

insert into public.coffee_origins (
  country_code, country_name, country_name_ko,
  region_name, region_name_ko, sub_region,
  latitude, longitude, altitude_range, characteristic_notes, is_coffee_belt
)
values
  -- Africa
  ('ET', 'Ethiopia', '에티오피아', 'Yirgacheffe', '예가체프', 'Gedeb / Kochere', 6.1620, 38.2058, '1,800 - 2,200m', array['자스민', '베르가못', '복숭아', '레몬'], true),
  ('ET', 'Ethiopia', '에티오피아', 'Sidama', '시다마', 'Bensa / Dale', 6.7372, 38.4426, '1,700 - 2,200m', array['블루베리', '플로럴', '사탕수수', '시트러스'], true),
  ('ET', 'Ethiopia', '에티오피아', 'Guji', '구지', 'Hambela / Uraga', 5.8913, 38.8673, '1,850 - 2,300m', array['딸기', '열대과일', '화이트피치', '꿀'], true),
  ('KE', 'Kenya', '케냐', 'Nyeri', '니에리', 'Mount Kenya', -0.4197, 36.9510, '1,600 - 2,100m', array['블랙커런트', '자몽', '히비스커스', '토마토'], true),
  ('KE', 'Kenya', '케냐', 'Kirinyaga', '키리냐가', 'Gichugu', -0.5000, 37.3333, '1,500 - 1,900m', array['블랙베리', '크랜베리', '브라운슈가'], true),
  ('RW', 'Rwanda', '르완다', 'Nyamasheke', '냐마셰케', 'Lake Kivu', -2.3500, 29.1333, '1,700 - 2,000m', array['오렌지', '홍차', '무화과', '카라멜'], true),
  ('BI', 'Burundi', '부룬디', 'Kayanza', '카얀자', 'Kibira', -2.9221, 29.6293, '1,700 - 2,000m', array['크랜베리', '자두', '꿀', '플로럴'], true),
  ('TZ', 'Tanzania', '탄자니아', 'Kilimanjaro', '킬리만자로', 'Moshi', -3.3349, 37.3404, '1,400 - 1,900m', array['블랙티', '시트러스', '다크베리'], true),
  ('YE', 'Yemen', '예멘', 'Haraz', '하라즈', 'Sanaa', 15.0833, 43.7333, '1,800 - 2,400m', array['건포도', '다크초콜릿', '스파이스', '와이니'], true),

  -- Central America & Caribbean
  ('PA', 'Panama', '파나마', 'Boquete', '보케테', 'Volcan Baru', 8.7802, -82.4414, '1,500 - 2,000m', array['자스민', '베르가못', '망고', '꿀'], true),
  ('CR', 'Costa Rica', '코스타리카', 'Tarrazu', '따라주', 'San Marcos', 9.6596, -84.0205, '1,500 - 1,900m', array['황도', '꿀', '밀크초콜릿', '청사과'], true),
  ('GT', 'Guatemala', '과테말라', 'Antigua', '안티구아', 'Sacatepequez', 14.5586, -90.7295, '1,500 - 1,700m', array['다크초콜릿', '구운아몬드', '오렌지', '카라멜'], true),
  ('GT', 'Guatemala', '과테말라', 'Huehuetenango', '우에우에테낭고', 'La Libertad', 15.3197, -91.4714, '1,500 - 2,000m', array['적사과', '체리', '흑설탕', '코코아'], true),
  ('SV', 'El Salvador', '엘살바도르', 'Santa Ana', '산타아나', 'Apaneca-Ilamatepec', 13.9942, -89.5597, '1,300 - 1,800m', array['헤이즐넛', '토피', '오렌지', '밀크초콜릿'], true),
  ('HN', 'Honduras', '온두라스', 'Santa Barbara', '산타바르바라', 'El Cielito', 14.9196, -88.2361, '1,400 - 1,850m', array['복숭아', '열대과일', '카라멜', '자두'], true),
  ('MX', 'Mexico', '멕시코', 'Chiapas', '치아파스', 'Soconusco', 15.7835, -92.3000, '1,200 - 1,700m', array['밀크초콜릿', '견과류', '시나몬', '사과'], true),
  ('NI', 'Nicaragua', '니카라과', 'Jinotega', '히노테가', 'Dipilto', 13.0910, -86.0023, '1,200 - 1,650m', array['바닐라', '아몬드', '체리', '코코아'], true),
  ('JM', 'Jamaica', '자메이카', 'Blue Mountain', '블루마운틴', 'Saint Andrew', 18.0833, -76.6667, '1,000 - 1,700m', array['밸런스', '스위트허브', '밀크초콜릿', '견과류'], true),

  -- South America
  ('CO', 'Colombia', '콜롬비아', 'Huila', '우일라', 'Pitalito / Acevedo', 2.5359, -75.5277, '1,500 - 2,000m', array['카라멜', '빨간사과', '베리', '판넬라'], true),
  ('CO', 'Colombia', '콜롬비아', 'Cauca', '카우카', 'Inza / Popayan', 2.4448, -76.6147, '1,700 - 2,100m', array['자두', '패션후르츠', '초콜릿', '플로럴'], true),
  ('CO', 'Colombia', '콜롬비아', 'Tolima', '톨리마', 'Planadas', 3.1966, -75.6448, '1,600 - 2,050m', array['체리', '오렌지', '브라운슈가'], true),
  ('BR', 'Brazil', '브라질', 'Sul de Minas', '술 데 미나스', 'Carmo de Minas', -22.1225, -45.1292, '900 - 1,350m', array['다크초콜릿', '구운헤이즐넛', '카라멜', '땅콩'], true),
  ('BR', 'Brazil', '브라질', 'Cerrado Mineiro', '세하두 미네이루', 'Patrocinio', -18.9439, -46.9925, '850 - 1,250m', array['코코아', '아몬드', '크리미바디'], true),
  ('PE', 'Peru', '페루', 'Cajamarca', '카하마르카', 'Jaen / San Ignacio', -5.7089, -78.8078, '1,500 - 2,000m', array['청포도', '꿀', '밀크초콜릿', '플로럴'], true),
  ('EC', 'Ecuador', '에콰도르', 'Loja', '로하', 'Saraguro', -3.9931, -79.2042, '1,600 - 2,100m', array['자스민', '살구', '사탕수수', '시트러스'], true),
  ('BO', 'Bolivia', '볼리비아', 'Caranavi', '카라나비', 'Yungas', -15.8333, -67.5667, '1,450 - 1,800m', array['배', '자스민', '카라멜', '밀크초콜릿'], true),

  -- Asia & Pacific
  ('ID', 'Indonesia', '인도네시아', 'Sumatra Gayo', '수마트라 가요', 'Aceh', 4.6200, 96.8400, '1,300 - 1,700m', array['허브', '다크초콜릿', '삼나무', '스파이스'], true),
  ('ID', 'Indonesia', '인도네시아', 'Java', '자바', 'Ijen Plateau', -8.0580, 114.2420, '1,200 - 1,600m', array['다크코코아', '스위트스파이스', '견과류'], true),
  ('VN', 'Vietnam', '베트남', 'Da Lat', '달랏', 'Lam Dong', 11.9404, 108.4583, '1,400 - 1,650m', array['구운아몬드', '카라멜', '시트러스'], true),
  ('IN', 'India', '인도', 'Chikmagalur', '치크마갈루르', 'Karnataka', 13.3161, 75.7720, '1,100 - 1,500m', array['카다멈', '다크초콜릿', '구운견과류'], true),
  ('PG', 'Papua New Guinea', '파푸아뉴기니', 'Wahgi Valley', '와기 밸리', 'Western Highlands', -5.8500, 144.3500, '1,400 - 1,800m', array['망고', '파파야', '흑설탕', '클린'], true),
  ('TW', 'Taiwan', '대만', 'Alishan', '아리산', 'Chiayi', 23.5082, 120.8023, '1,200 - 1,600m', array['우롱티', '꿀', '화이트플로럴', '복숭아'], true),
  ('US', 'United States', '미국', 'Kona', '코나', 'Hawaii Big Island', 19.6400, -155.9969, '500 - 900m', array['마카다미아', '밀크초콜릿', '브라운슈가'], true)
on conflict (country_code, region_name) do nothing;
