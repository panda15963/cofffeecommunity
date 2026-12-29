export type ContinentName =
  | "아시아"
  | "유럽"
  | "북미·중미"
  | "남미"
  | "오세아니아"
  | "중동·아프리카";

export interface CityOption {
  id: string;
  nameKo: string;
  nameEn: string;
  lat: number;
  lng: number;
  zoom: number;
  span: number;
  isMajor?: boolean;
}

export interface WorldCountryItem {
  code: string;
  flag: string;
  nameKo: string;
  nameEn: string;
  continent: ContinentName;
  capitalName: string | null;
  lat: number;
  lng: number;
}

export interface CountryOption {
  code: string;
  flag: string;
  nameKo: string;
  nameEn: string;
  continent: ContinentName;
  cities: CityOption[];
}

export const WORLD_LOCATIONS: CountryOption[] = [
  // ================= 아시아 =================
  {
    code: "KR",
    flag: "🇰🇷",
    nameKo: "대한민국",
    nameEn: "South Korea",
    continent: "아시아",
    cities: [
      { id: "kr-seoul", nameKo: "서울", nameEn: "Seoul", lat: 37.548, lng: 126.988, zoom: 13, span: 0.08 },
      { id: "kr-busan", nameKo: "부산", nameEn: "Busan", lat: 35.163, lng: 129.063, zoom: 13, span: 0.1 },
      { id: "kr-jeju", nameKo: "제주", nameEn: "Jeju", lat: 33.499, lng: 126.531, zoom: 12, span: 0.16 },
      { id: "kr-gangneung", nameKo: "강릉", nameEn: "Gangneung", lat: 37.752, lng: 128.876, zoom: 13, span: 0.12 },
      { id: "kr-daegu", nameKo: "대구", nameEn: "Daegu", lat: 35.871, lng: 128.601, zoom: 13, span: 0.1 },
      { id: "kr-daejeon", nameKo: "대전", nameEn: "Daejeon", lat: 36.35, lng: 127.385, zoom: 13, span: 0.1 },
      { id: "kr-gwangju", nameKo: "광주", nameEn: "Gwangju", lat: 35.159, lng: 126.853, zoom: 13, span: 0.1 },
      { id: "kr-incheon", nameKo: "인천", nameEn: "Incheon", lat: 37.456, lng: 126.705, zoom: 13, span: 0.11 },
      { id: "kr-jeonju", nameKo: "전주", nameEn: "Jeonju", lat: 35.824, lng: 127.148, zoom: 13, span: 0.09 },
      { id: "kr-gyeongju", nameKo: "경주", nameEn: "Gyeongju", lat: 35.842, lng: 129.212, zoom: 13, span: 0.1 },
      { id: "kr-suwon", nameKo: "수원", nameEn: "Suwon", lat: 37.263, lng: 127.028, zoom: 13, span: 0.09 },
      { id: "kr-sokcho", nameKo: "속초", nameEn: "Sokcho", lat: 38.207, lng: 128.592, zoom: 13, span: 0.09 },
    ],
  },
  {
    code: "JP",
    flag: "🇯🇵",
    nameKo: "일본",
    nameEn: "Japan",
    continent: "아시아",
    cities: [
      { id: "jp-tokyo", nameKo: "도쿄", nameEn: "Tokyo", lat: 35.676, lng: 139.73, zoom: 13, span: 0.08 },
      { id: "jp-osaka", nameKo: "오사카", nameEn: "Osaka", lat: 34.678, lng: 135.5, zoom: 13, span: 0.09 },
      { id: "jp-kyoto", nameKo: "교토", nameEn: "Kyoto", lat: 35.011, lng: 135.768, zoom: 13, span: 0.09 },
      { id: "jp-fukuoka", nameKo: "후쿠오카", nameEn: "Fukuoka", lat: 33.59, lng: 130.402, zoom: 13, span: 0.09 },
      { id: "jp-sapporo", nameKo: "삿포로", nameEn: "Sapporo", lat: 43.062, lng: 141.354, zoom: 13, span: 0.1 },
      { id: "jp-nagoya", nameKo: "나고야", nameEn: "Nagoya", lat: 35.17, lng: 136.906, zoom: 13, span: 0.09 },
      { id: "jp-yokohama", nameKo: "요코하마", nameEn: "Yokohama", lat: 35.444, lng: 139.638, zoom: 13, span: 0.09 },
      { id: "jp-okinawa", nameKo: "오키나와(나하)", nameEn: "Naha", lat: 26.212, lng: 127.68, zoom: 13, span: 0.1 },
    ],
  },
  {
    code: "TW",
    flag: "🇹🇼",
    nameKo: "대만",
    nameEn: "Taiwan",
    continent: "아시아",
    cities: [
      { id: "tw-taipei", nameKo: "타이베이", nameEn: "Taipei", lat: 25.042, lng: 121.535, zoom: 13, span: 0.09 },
      { id: "tw-taichung", nameKo: "타이중", nameEn: "Taichung", lat: 24.147, lng: 120.674, zoom: 13, span: 0.1 },
      { id: "tw-tainan", nameKo: "타이난", nameEn: "Tainan", lat: 22.999, lng: 120.227, zoom: 13, span: 0.1 },
      { id: "tw-kaohsiung", nameKo: "가오슝", nameEn: "Kaohsiung", lat: 22.627, lng: 120.301, zoom: 13, span: 0.1 },
    ],
  },
  {
    code: "TH",
    flag: "🇹🇭",
    nameKo: "태국",
    nameEn: "Thailand",
    continent: "아시아",
    cities: [
      { id: "th-bangkok", nameKo: "방콕", nameEn: "Bangkok", lat: 13.745, lng: 100.535, zoom: 13, span: 0.1 },
      { id: "th-chiangmai", nameKo: "치앙마이", nameEn: "Chiang Mai", lat: 18.79, lng: 98.985, zoom: 13, span: 0.1 },
      { id: "th-phuket", nameKo: "푸켓", nameEn: "Phuket", lat: 7.88, lng: 98.392, zoom: 13, span: 0.12 },
    ],
  },
  {
    code: "VN",
    flag: "🇻🇳",
    nameKo: "베트남",
    nameEn: "Vietnam",
    continent: "아시아",
    cities: [
      { id: "vn-hanoi", nameKo: "하노이", nameEn: "Hanoi", lat: 21.028, lng: 105.845, zoom: 13, span: 0.09 },
      { id: "vn-hcmc", nameKo: "호치민", nameEn: "Ho Chi Minh City", lat: 10.776, lng: 106.7, zoom: 13, span: 0.09 },
      { id: "vn-danang", nameKo: "다낭", nameEn: "Da Nang", lat: 16.054, lng: 108.202, zoom: 13, span: 0.1 },
      { id: "vn-dalat", nameKo: "달랏", nameEn: "Da Lat", lat: 11.94, lng: 108.458, zoom: 13, span: 0.09 },
    ],
  },
  {
    code: "SG",
    flag: "🇸🇬",
    nameKo: "싱가포르",
    nameEn: "Singapore",
    continent: "아시아",
    cities: [
      { id: "sg-singapore", nameKo: "싱가포르", nameEn: "Singapore", lat: 1.295, lng: 103.85, zoom: 13, span: 0.09 },
    ],
  },
  {
    code: "HK",
    flag: "🇭🇰",
    nameKo: "홍콩",
    nameEn: "Hong Kong",
    continent: "아시아",
    cities: [
      { id: "hk-central", nameKo: "홍콩 센트럴", nameEn: "Hong Kong", lat: 22.283, lng: 114.158, zoom: 13, span: 0.07 },
      { id: "hk-kowloon", nameKo: "구룡(침사추이)", nameEn: "Kowloon", lat: 22.304, lng: 114.172, zoom: 13, span: 0.07 },
    ],
  },
  {
    code: "CN",
    flag: "🇨🇳",
    nameKo: "중국",
    nameEn: "China",
    continent: "아시아",
    cities: [
      { id: "cn-shanghai", nameKo: "상하이", nameEn: "Shanghai", lat: 31.22, lng: 121.46, zoom: 13, span: 0.09 },
      { id: "cn-beijing", nameKo: "베이징", nameEn: "Beijing", lat: 39.915, lng: 116.404, zoom: 13, span: 0.1 },
      { id: "cn-chengdu", nameKo: "청두", nameEn: "Chengdu", lat: 30.659, lng: 104.066, zoom: 13, span: 0.1 },
    ],
  },
  {
    code: "ID",
    flag: "🇮🇩",
    nameKo: "인도네시아",
    nameEn: "Indonesia",
    continent: "아시아",
    cities: [
      { id: "id-bali-ubud", nameKo: "발리 우붓", nameEn: "Ubud", lat: -8.506, lng: 115.262, zoom: 13, span: 0.09 },
      { id: "id-bali-canggu", nameKo: "발리 짱구", nameEn: "Canggu", lat: -8.647, lng: 115.138, zoom: 13, span: 0.08 },
      { id: "id-jakarta", nameKo: "자카르타", nameEn: "Jakarta", lat: -6.225, lng: 106.81, zoom: 13, span: 0.1 },
    ],
  },

  // ================= 유럽 =================
  {
    code: "GB",
    flag: "🇬🇧",
    nameKo: "영국",
    nameEn: "United Kingdom",
    continent: "유럽",
    cities: [
      { id: "gb-london", nameKo: "런던", nameEn: "London", lat: 51.512, lng: -0.105, zoom: 13, span: 0.08 },
      { id: "gb-manchester", nameKo: "맨체스터", nameEn: "Manchester", lat: 53.481, lng: -2.242, zoom: 13, span: 0.09 },
      { id: "gb-edinburgh", nameKo: "에든버러", nameEn: "Edinburgh", lat: 55.953, lng: -3.188, zoom: 13, span: 0.09 },
      { id: "gb-bristol", nameKo: "브리스톨", nameEn: "Bristol", lat: 51.454, lng: -2.587, zoom: 13, span: 0.09 },
    ],
  },
  {
    code: "FR",
    flag: "🇫🇷",
    nameKo: "프랑스",
    nameEn: "France",
    continent: "유럽",
    cities: [
      { id: "fr-paris", nameKo: "파리", nameEn: "Paris", lat: 48.862, lng: 2.348, zoom: 13, span: 0.07 },
      { id: "fr-lyon", nameKo: "리옹", nameEn: "Lyon", lat: 45.764, lng: 4.835, zoom: 13, span: 0.09 },
      { id: "fr-nice", nameKo: "니스", nameEn: "Nice", lat: 43.703, lng: 7.266, zoom: 13, span: 0.09 },
      { id: "fr-bordeaux", nameKo: "보르도", nameEn: "Bordeaux", lat: 44.837, lng: -0.579, zoom: 13, span: 0.09 },
    ],
  },
  {
    code: "IT",
    flag: "🇮🇹",
    nameKo: "이탈리아",
    nameEn: "Italy",
    continent: "유럽",
    cities: [
      { id: "it-rome", nameKo: "로마", nameEn: "Rome", lat: 41.902, lng: 12.485, zoom: 13, span: 0.08 },
      { id: "it-milan", nameKo: "밀라노", nameEn: "Milan", lat: 45.468, lng: 9.19, zoom: 13, span: 0.08 },
      { id: "it-florence", nameKo: "피렌체", nameEn: "Florence", lat: 43.77, lng: 11.255, zoom: 13, span: 0.08 },
      { id: "it-venice", nameKo: "베네치아", nameEn: "Venice", lat: 45.437, lng: 12.332, zoom: 14, span: 0.06 },
      { id: "it-naples", nameKo: "나폴리", nameEn: "Naples", lat: 40.851, lng: 14.268, zoom: 13, span: 0.08 },
    ],
  },
  {
    code: "DE",
    flag: "🇩🇪",
    nameKo: "독일",
    nameEn: "Germany",
    continent: "유럽",
    cities: [
      { id: "de-berlin", nameKo: "베를린", nameEn: "Berlin", lat: 52.52, lng: 13.405, zoom: 13, span: 0.08 },
      { id: "de-munich", nameKo: "뮌헨", nameEn: "Munich", lat: 48.137, lng: 11.576, zoom: 13, span: 0.09 },
      { id: "de-hamburg", nameKo: "함부르크", nameEn: "Hamburg", lat: 53.551, lng: 9.993, zoom: 13, span: 0.09 },
      { id: "de-frankfurt", nameKo: "프랑크푸르트", nameEn: "Frankfurt", lat: 50.11, lng: 8.682, zoom: 13, span: 0.09 },
    ],
  },
  {
    code: "ES",
    flag: "🇪🇸",
    nameKo: "스페인",
    nameEn: "Spain",
    continent: "유럽",
    cities: [
      { id: "es-barcelona", nameKo: "바르셀로나", nameEn: "Barcelona", lat: 41.388, lng: 2.17, zoom: 13, span: 0.08 },
      { id: "es-madrid", nameKo: "마드리드", nameEn: "Madrid", lat: 40.417, lng: -3.703, zoom: 13, span: 0.08 },
      { id: "es-valencia", nameKo: "발렌시아", nameEn: "Valencia", lat: 39.469, lng: -0.376, zoom: 13, span: 0.09 },
      { id: "es-seville", nameKo: "세비야", nameEn: "Seville", lat: 37.389, lng: -5.984, zoom: 13, span: 0.09 },
    ],
  },
  {
    code: "PT",
    flag: "🇵🇹",
    nameKo: "포르투갈",
    nameEn: "Portugal",
    continent: "유럽",
    cities: [
      { id: "pt-lisbon", nameKo: "리스본", nameEn: "Lisbon", lat: 38.717, lng: -9.142, zoom: 13, span: 0.08 },
      { id: "pt-porto", nameKo: "포르투", nameEn: "Porto", lat: 41.149, lng: -8.611, zoom: 13, span: 0.08 },
    ],
  },
  {
    code: "DK",
    flag: "🇩🇰",
    nameKo: "덴마크",
    nameEn: "Denmark",
    continent: "유럽",
    cities: [
      { id: "dk-copenhagen", nameKo: "코펜하겐", nameEn: "Copenhagen", lat: 55.68, lng: 12.57, zoom: 13, span: 0.08 },
      { id: "dk-aarhus", nameKo: "오르후스", nameEn: "Aarhus", lat: 56.157, lng: 10.21, zoom: 13, span: 0.08 },
    ],
  },
  {
    code: "NO",
    flag: "🇳🇴",
    nameKo: "노르웨이",
    nameEn: "Norway",
    continent: "유럽",
    cities: [
      { id: "no-oslo", nameKo: "오슬로", nameEn: "Oslo", lat: 59.918, lng: 10.752, zoom: 13, span: 0.08 },
      { id: "no-bergen", nameKo: "베르겐", nameEn: "Bergen", lat: 60.391, lng: 5.322, zoom: 13, span: 0.08 },
    ],
  },
  {
    code: "SE",
    flag: "🇸🇪",
    nameKo: "스웨덴",
    nameEn: "Sweden",
    continent: "유럽",
    cities: [
      { id: "se-stockholm", nameKo: "스톡홀름", nameEn: "Stockholm", lat: 59.325, lng: 18.068, zoom: 13, span: 0.08 },
      { id: "se-gothenburg", nameKo: "예테보리", nameEn: "Gothenburg", lat: 57.708, lng: 11.974, zoom: 13, span: 0.08 },
    ],
  },
  {
    code: "NL",
    flag: "🇳🇱",
    nameKo: "네덜란드",
    nameEn: "Netherlands",
    continent: "유럽",
    cities: [
      { id: "nl-amsterdam", nameKo: "암스테르담", nameEn: "Amsterdam", lat: 52.37, lng: 4.895, zoom: 13, span: 0.08 },
      { id: "nl-rotterdam", nameKo: "로테르담", nameEn: "Rotterdam", lat: 51.924, lng: 4.477, zoom: 13, span: 0.08 },
    ],
  },
  {
    code: "CH",
    flag: "🇨🇭",
    nameKo: "스위스",
    nameEn: "Switzerland",
    continent: "유럽",
    cities: [
      { id: "ch-zurich", nameKo: "취리히", nameEn: "Zurich", lat: 47.372, lng: 8.541, zoom: 13, span: 0.08 },
      { id: "ch-geneva", nameKo: "제네바", nameEn: "Geneva", lat: 46.204, lng: 6.143, zoom: 13, span: 0.08 },
      { id: "ch-bern", nameKo: "베른", nameEn: "Bern", lat: 46.948, lng: 7.447, zoom: 13, span: 0.08 },
    ],
  },
  {
    code: "AT",
    flag: "🇦🇹",
    nameKo: "오스트리아",
    nameEn: "Austria",
    continent: "유럽",
    cities: [
      { id: "at-vienna", nameKo: "빈", nameEn: "Vienna", lat: 48.208, lng: 16.373, zoom: 13, span: 0.08 },
      { id: "at-salzburg", nameKo: "잘츠부르크", nameEn: "Salzburg", lat: 47.809, lng: 13.055, zoom: 13, span: 0.08 },
    ],
  },
  {
    code: "CZ",
    flag: "🇨🇿",
    nameKo: "체코",
    nameEn: "Czech Republic",
    continent: "유럽",
    cities: [
      { id: "cz-prague", nameKo: "프라하", nameEn: "Prague", lat: 50.085, lng: 14.43, zoom: 13, span: 0.08 },
      { id: "cz-brno", nameKo: "브르노", nameEn: "Brno", lat: 49.195, lng: 16.606, zoom: 13, span: 0.08 },
    ],
  },
  {
    code: "GR",
    flag: "🇬🇷",
    nameKo: "그리스",
    nameEn: "Greece",
    continent: "유럽",
    cities: [
      { id: "gr-athens", nameKo: "아테네", nameEn: "Athens", lat: 37.981, lng: 23.73, zoom: 13, span: 0.08 },
      { id: "gr-thessaloniki", nameKo: "테살로니키", nameEn: "Thessaloniki", lat: 40.64, lng: 22.944, zoom: 13, span: 0.08 },
    ],
  },

  // ================= 북미·중미 =================
  {
    code: "US",
    flag: "🇺🇸",
    nameKo: "미국",
    nameEn: "United States",
    continent: "북미·중미",
    cities: [
      { id: "us-nyc", nameKo: "뉴욕", nameEn: "New York", lat: 40.722, lng: -73.98, zoom: 13, span: 0.08 },
      { id: "us-la", nameKo: "로스앤젤레스", nameEn: "Los Angeles", lat: 34.045, lng: -118.25, zoom: 13, span: 0.1 },
      { id: "us-sf", nameKo: "샌프란시스코", nameEn: "San Francisco", lat: 37.772, lng: -122.42, zoom: 13, span: 0.08 },
      { id: "us-portland", nameKo: "포틀랜드", nameEn: "Portland", lat: 45.52, lng: -122.66, zoom: 13, span: 0.09 },
      { id: "us-seattle", nameKo: "시애틀", nameEn: "Seattle", lat: 47.615, lng: -122.33, zoom: 13, span: 0.09 },
      { id: "us-chicago", nameKo: "시카고", nameEn: "Chicago", lat: 41.886, lng: -87.63, zoom: 13, span: 0.09 },
      { id: "us-boston", nameKo: "보스턴", nameEn: "Boston", lat: 42.355, lng: -71.065, zoom: 13, span: 0.08 },
      { id: "us-austin", nameKo: "오스틴", nameEn: "Austin", lat: 30.267, lng: -97.743, zoom: 13, span: 0.09 },
      { id: "us-honolulu", nameKo: "호놀룰루(하와이)", nameEn: "Honolulu", lat: 21.306, lng: -157.858, zoom: 13, span: 0.09 },
    ],
  },
  {
    code: "CA",
    flag: "🇨🇦",
    nameKo: "캐나다",
    nameEn: "Canada",
    continent: "북미·중미",
    cities: [
      { id: "ca-vancouver", nameKo: "밴쿠버", nameEn: "Vancouver", lat: 49.282, lng: -123.12, zoom: 13, span: 0.09 },
      { id: "ca-toronto", nameKo: "토론토", nameEn: "Toronto", lat: 43.655, lng: -79.39, zoom: 13, span: 0.09 },
      { id: "ca-montreal", nameKo: "몬트리올", nameEn: "Montreal", lat: 45.508, lng: -73.567, zoom: 13, span: 0.09 },
    ],
  },
  {
    code: "MX",
    flag: "🇲🇽",
    nameKo: "멕시코",
    nameEn: "Mexico",
    continent: "북미·중미",
    cities: [
      { id: "mx-cdmx", nameKo: "멕시코시티", nameEn: "Mexico City", lat: 19.42, lng: -99.165, zoom: 13, span: 0.09 },
      { id: "mx-oaxaca", nameKo: "오악사카", nameEn: "Oaxaca", lat: 17.065, lng: -96.725, zoom: 13, span: 0.08 },
    ],
  },

  // ================= 오세아니아 =================
  {
    code: "AU",
    flag: "🇦🇺",
    nameKo: "호주",
    nameEn: "Australia",
    continent: "오세아니아",
    cities: [
      { id: "au-melbourne", nameKo: "멜버른", nameEn: "Melbourne", lat: -37.81, lng: 144.97, zoom: 13, span: 0.09 },
      { id: "au-sydney", nameKo: "시드니", nameEn: "Sydney", lat: -33.875, lng: 151.21, zoom: 13, span: 0.09 },
      { id: "au-brisbane", nameKo: "브리즈번", nameEn: "Brisbane", lat: -27.47, lng: 153.025, zoom: 13, span: 0.09 },
      { id: "au-perth", nameKo: "퍼스", nameEn: "Perth", lat: -31.952, lng: 115.86, zoom: 13, span: 0.09 },
    ],
  },
  {
    code: "NZ",
    flag: "🇳🇿",
    nameKo: "뉴질랜드",
    nameEn: "New Zealand",
    continent: "오세아니아",
    cities: [
      { id: "nz-wellington", nameKo: "웰링턴", nameEn: "Wellington", lat: -41.292, lng: 174.776, zoom: 13, span: 0.08 },
      { id: "nz-auckland", nameKo: "오클랜드", nameEn: "Auckland", lat: -36.85, lng: 174.764, zoom: 13, span: 0.09 },
    ],
  },

  // ================= 남미 =================
  {
    code: "CO",
    flag: "🇨🇴",
    nameKo: "콜롬비아",
    nameEn: "Colombia",
    continent: "남미",
    cities: [
      { id: "co-bogota", nameKo: "보고타", nameEn: "Bogota", lat: 4.668, lng: -74.055, zoom: 13, span: 0.09 },
      { id: "co-medellin", nameKo: "메데진", nameEn: "Medellin", lat: 6.21, lng: -75.568, zoom: 13, span: 0.09 },
    ],
  },
  {
    code: "BR",
    flag: "🇧🇷",
    nameKo: "브라질",
    nameEn: "Brazil",
    continent: "남미",
    cities: [
      { id: "br-saopaulo", nameKo: "상파울루", nameEn: "Sao Paulo", lat: -23.56, lng: -46.665, zoom: 13, span: 0.09 },
      { id: "br-rio", nameKo: "리우데자네이루", nameEn: "Rio de Janeiro", lat: -22.966, lng: -43.205, zoom: 13, span: 0.09 },
    ],
  },
  {
    code: "PE",
    flag: "🇵🇪",
    nameKo: "페루",
    nameEn: "Peru",
    continent: "남미",
    cities: [
      { id: "pe-lima", nameKo: "리마", nameEn: "Lima", lat: -12.125, lng: -77.028, zoom: 13, span: 0.09 },
      { id: "pe-cusco", nameKo: "쿠스코", nameEn: "Cusco", lat: -13.516, lng: -71.978, zoom: 14, span: 0.07 },
    ],
  },
  {
    code: "AR",
    flag: "🇦🇷",
    nameKo: "아르헨티나",
    nameEn: "Argentina",
    continent: "남미",
    cities: [
      { id: "ar-buenosaires", nameKo: "부에노스아이레스", nameEn: "Buenos Aires", lat: -34.585, lng: -58.43, zoom: 13, span: 0.09 },
    ],
  },

  // ================= 중동·아프리카 =================
  {
    code: "TR",
    flag: "🇹🇷",
    nameKo: "튀르키예",
    nameEn: "Turkey",
    continent: "중동·아프리카",
    cities: [
      { id: "tr-istanbul", nameKo: "이스탄불", nameEn: "Istanbul", lat: 41.031, lng: 28.982, zoom: 13, span: 0.08 },
    ],
  },
  {
    code: "AE",
    flag: "🇦🇪",
    nameKo: "아랍에미리트",
    nameEn: "UAE",
    continent: "중동·아프리카",
    cities: [
      { id: "ae-dubai", nameKo: "두바이", nameEn: "Dubai", lat: 25.185, lng: 55.265, zoom: 12, span: 0.14 },
      { id: "ae-abudhabi", nameKo: "아부다비", nameEn: "Abu Dhabi", lat: 24.475, lng: 54.37, zoom: 13, span: 0.12 },
    ],
  },
  {
    code: "ZA",
    flag: "🇿🇦",
    nameKo: "남아프리카공화국",
    nameEn: "South Africa",
    continent: "중동·아프리카",
    cities: [
      { id: "za-capetown", nameKo: "케이프타운", nameEn: "Cape Town", lat: -33.925, lng: 18.425, zoom: 13, span: 0.09 },
    ],
  },
  {
    code: "ET",
    flag: "🇪🇹",
    nameKo: "에티오피아",
    nameEn: "Ethiopia",
    continent: "중동·아프리카",
    cities: [
      { id: "et-addis", nameKo: "아디스아바바", nameEn: "Addis Ababa", lat: 9.02, lng: 38.75, zoom: 13, span: 0.1 },
    ],
  },
];
