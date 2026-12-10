import type {
  AnimeEra,
  AnimeFormat,
  AnimeItem,
  HeadlineItem,
  SeasonName,
  StreamingLink,
  WatchlistEntry,
} from "@/types/doanime";

const RAW_API_URL = (
  process.env.NEXT_PUBLIC_API_URL ||
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  "http://localhost:8000"
).replace(/\/+$/, "");

export const API_BASE_URL = RAW_API_URL.endsWith("/api")
  ? RAW_API_URL
  : `${RAW_API_URL}/api`;

export const SEASONS_ORDER: SeasonName[] = ["winter", "spring", "summer", "fall"];

export const SEASON_LABELS: Record<SeasonName, string> = {
  winter: "Winter",
  spring: "Spring",
  summer: "Summer",
  fall: "Fall",
};

export const DAYS_ORDER = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

export const DAY_LABELS_TH: Record<string, string> = {
  Monday: "จันทร์",
  Tuesday: "อังคาร",
  Wednesday: "พุธ",
  Thursday: "พฤหัสบดี",
  Friday: "ศุกร์",
  Saturday: "เสาร์",
  Sunday: "อาทิตย์",
};

export const STREAMING_PLATFORMS = [
  "Netflix",
  "Bilibili",
  "Muse Thailand",
  "Ani-One Asia",
  "Crunchyroll",
  "iQIYI",
] as const;

export const ANIME_ERAS: AnimeEra[] = [
  {
    id: "1963-1979",
    label: "ยุคบุกเบิกทีวีอนิเมะ (Dawn of TV Anime)",
    yearsLabel: "1963 – 1979",
    startYear: 1963,
    endYear: 1979,
    highlightYear: 1963,
    highlightSeason: "winter",
    description: "จุดเริ่มต้นอนิเมะทีวีซีรีส์จาก Tetsuwan Atom (1963) ของโอซามุ เทสึกะ จนถึง Mobile Suit Gundam (1979)",
  },
  {
    id: "1980-1989",
    label: "ยุคทองไซไฟ & หุ่นยนต์ (Golden Sci-Fi & Mecha)",
    yearsLabel: "1980 – 1989",
    startYear: 1980,
    endYear: 1989,
    highlightYear: 1988,
    highlightSeason: "summer",
    description: "ยุคแห่งงานภาพอนิเมชันระดับตำนานอย่าง Akira, Dragon Ball และภาพยนตร์ Studio Ghibli ยุคแรก",
  },
  {
    id: "1990-1999",
    label: "ยุคคลาสสิก 90s (90s Renaissance)",
    yearsLabel: "1990 – 1999",
    startYear: 1990,
    endYear: 1999,
    highlightYear: 1995,
    highlightSeason: "fall",
    description: "ยุคเปลี่ยนผ่านสู่อนิเมะเชิงลึกและระดับโลก เช่น Neon Genesis Evangelion, Cowboy Bebop และ One Piece",
  },
  {
    id: "2000-2009",
    label: "ยุคดิจิทัล (Digital Animation Era)",
    yearsLabel: "2000 – 2009",
    startYear: 2000,
    endYear: 2009,
    highlightYear: 2006,
    highlightSeason: "fall",
    description: "การเปลี่ยนผ่านสู่งานภาพดิจิทัลและอนิเมะดึกยอดฮิต เช่น Death Note, Code Geass และ Fullmetal Alchemist: Brotherhood",
  },
  {
    id: "2010-2019",
    label: "ยุคบูมทั่วโลก (Global Anime Boom)",
    yearsLabel: "2010 – 2019",
    startYear: 2010,
    endYear: 2019,
    highlightYear: 2013,
    highlightSeason: "spring",
    description: "ยุคที่อนิเมะขยายฐานผู้ชมทั่วโลกอย่างก้าวกระโดด เช่น Attack on Titan, Steins;Gate และ Demon Slayer",
  },
  {
    id: "2020-2026",
    label: "ยุคสตรีมมิงซิมัลคาสต์ (Modern Streaming Era)",
    yearsLabel: "2020 – ปัจจุบัน",
    startYear: 2020,
    endYear: 2026,
    highlightYear: 2026,
    highlightSeason: "fall",
    description: "ยุคฉายพร้อมญี่ปุ่นแบบ Simulcast ถูกลิขสิทธิ์ เช่น Sousou no Frieren, Kusuriya no Hitorigoto และ Dandadan",
  },
];

export const PLATFORM_COLORS: Record<string, string> = {
  Netflix: "border-[#e50914]/50 bg-[#e50914]/15 text-[#ff6b72] hover:bg-[#e50914]/30",
  Bilibili: "border-[#00a1d6]/50 bg-[#00a1d6]/15 text-[#4cd1ff] hover:bg-[#00a1d6]/30",
  "Muse Thailand": "border-[#f59e0b]/50 bg-[#f59e0b]/15 text-[#fbbf24] hover:bg-[#f59e0b]/30",
  "Ani-One Asia": "border-[#10b981]/50 bg-[#10b981]/15 text-[#34d399] hover:bg-[#10b981]/30",
  Crunchyroll: "border-[#f47521]/50 bg-[#f47521]/15 text-[#fb923c] hover:bg-[#f47521]/30",
  iQIYI: "border-[#00be06]/50 bg-[#00be06]/15 text-[#4ade80] hover:bg-[#00be06]/30",
};

function isoFromNow(days = 0, hours = 0, minutes = 0): string {
  return new Date(Date.now() + ((days * 24 + hours) * 60 + minutes) * 60_000).toISOString();
}

export function getSeedCatalog(): AnimeItem[] {
  return [
    // ================= FALL 2026 (Current Season: TV, Movie, OVA) =================
    {
      id: 52991,
      mal_id: 52991,
      anilist_id: 154587,
      title: "Sousou no Frieren",
      title_english: "Frieren: Beyond Journey's End",
      format: "TV",
      season: "fall",
      season_year: 2026,
      studios: ["Madhouse"],
      genres: ["Adventure", "Drama", "Fantasy"],
      source_type: "Manga",
      episodes: 28,
      duration_minutes: 24,
      status: "Currently Airing",
      synopsis:
        "หลังการผจญภัย 10 ปีเพื่อโค่นจอมมาร เอลฟ์นักเวท 'ฟรีเรน' ออกเดินทางครั้งใหม่เพื่อทำความเข้าใจจิตใจของมนุษย์และคำสัญญาที่ทิ้งไว้กับเพื่อนร่วมทาง",
      mal_score: 9.31,
      anilist_score: 91,
      verified_score: 9.21,
      members: 1150000,
      broadcast_day_th: "Friday",
      broadcast_time_th: "21:00",
      next_episode_number: 11,
      next_airing_at: isoFromNow(1, 7, 18),
      image_url: "https://cdn.myanimelist.net/images/anime/1015/138006l.jpg",
      mal_url: "https://myanimelist.net/anime/52991",
      anilist_url: "https://anilist.co/anime/154587",
      streaming_links: [
        { platform_name: "Netflix", audio_sub_lang: "พากย์ไทย & ซับไทย", region: "TH", url: "https://www.netflix.com/search?q=Frieren", is_official: true },
        { platform_name: "Muse Thailand", audio_sub_lang: "ซับไทย (YouTube ฟรี)", region: "TH", url: "https://www.youtube.com/@MuseThailand/search?query=Frieren", is_official: true },
        { platform_name: "Bilibili", audio_sub_lang: "พากย์ไทย & ซับไทย", region: "TH", url: "https://www.bilibili.tv/th/search-result?q=Frieren", is_official: true },
        { platform_name: "Crunchyroll", audio_sub_lang: "EN / TH Sub", region: "Global", url: "https://www.crunchyroll.com/search?q=Frieren", is_official: true },
      ],
    },
    {
      id: 54492,
      mal_id: 54492,
      anilist_id: 161645,
      title: "Kusuriya no Hitorigoto",
      title_english: "The Apothecary Diaries",
      format: "TV",
      season: "fall",
      season_year: 2026,
      studios: ["OLM"],
      genres: ["Drama", "Mystery"],
      source_type: "Light Novel",
      episodes: 24,
      duration_minutes: 23,
      status: "Currently Airing",
      synopsis:
        "เมาเมา หญิงสาวนักปรุงยาผู้หลงใหลในสมุนไพรและพิษ ถูกจับเข้ามาทำงานในวังหลังและใช้ความรู้ทางการแพทย์ไขคดีปริศนาลึกลับในราชสำนัก",
      mal_score: 8.88,
      anilist_score: 88,
      verified_score: 8.84,
      members: 720000,
      broadcast_day_th: "Saturday",
      broadcast_time_th: "23:05",
      next_episode_number: 10,
      next_airing_at: isoFromNow(2, 9, 25),
      image_url: "https://cdn.myanimelist.net/images/anime/1708/138033l.jpg",
      mal_url: "https://myanimelist.net/anime/54492",
      anilist_url: "https://anilist.co/anime/161645",
      streaming_links: [
        { platform_name: "Netflix", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.netflix.com/search?q=Apothecary+Diaries", is_official: true },
        { platform_name: "Bilibili", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.bilibili.tv/th/search-result?q=Kusuriya", is_official: true },
        { platform_name: "Crunchyroll", audio_sub_lang: "EN / TH Sub", region: "Global", url: "https://www.crunchyroll.com/search?q=Apothecary+Diaries", is_official: true },
      ],
    },
    {
      id: 57334,
      mal_id: 57334,
      anilist_id: 171018,
      title: "Dandadan",
      title_english: "DAN DA DAN",
      format: "TV",
      season: "fall",
      season_year: 2026,
      studios: ["Science SARU"],
      genres: ["Action", "Comedy", "Sci-Fi", "Supernatural"],
      source_type: "Manga",
      episodes: 12,
      duration_minutes: 24,
      status: "Currently Airing",
      synopsis:
        "โมโมะผู้เชื่อเรื่องผีและโอคารุนผู้เชื่อเรื่องมนุษย์ต่างดาวท้าพิสูจน์ความจริงกันจนต้องเข้าไปพัวพันกับศึกเหนือธรรมชาติสุดระห่ำ",
      mal_score: 8.65,
      anilist_score: 85,
      verified_score: 8.58,
      members: 640000,
      broadcast_day_th: "Thursday",
      broadcast_time_th: "22:26",
      next_episode_number: 11,
      next_airing_at: isoFromNow(0, 8, 42),
      image_url: "https://cdn.myanimelist.net/images/anime/1584/143719l.jpg",
      mal_url: "https://myanimelist.net/anime/57334",
      anilist_url: "https://anilist.co/anime/171018",
      streaming_links: [
        { platform_name: "Netflix", audio_sub_lang: "พากย์ไทย & ซับไทย", region: "TH", url: "https://www.netflix.com/search?q=Dandadan", is_official: true },
        { platform_name: "Muse Thailand", audio_sub_lang: "ซับไทย (YouTube ฟรี)", region: "TH", url: "https://www.youtube.com/@MuseThailand/search?query=Dandadan", is_official: true },
        { platform_name: "iQIYI", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.iq.com/search?query=Dandadan", is_official: true },
        { platform_name: "Crunchyroll", audio_sub_lang: "EN / TH Sub", region: "Global", url: "https://www.crunchyroll.com/search?q=Dandadan", is_official: true },
      ],
    },
    {
      id: 54857,
      mal_id: 54857,
      anilist_id: 163134,
      title: "Re:Zero kara Hajimeru Isekai Seikatsu 3rd Season",
      title_english: "Re:ZERO Season 3",
      format: "TV",
      season: "fall",
      season_year: 2026,
      studios: ["White Fox"],
      genres: ["Drama", "Fantasy", "Suspense"],
      source_type: "Light Novel",
      episodes: 16,
      duration_minutes: 24,
      status: "Currently Airing",
      synopsis:
        "สุบารุและเอมิเลียได้รับเชิญสู่นครแห่งสายน้ำพรีสเทลล่า ที่ซึ่งเหล่าบิชอปแห่งบาปกำลังเตรียมแผนการครั้งใหญ่",
      mal_score: 8.58,
      anilist_score: 85,
      verified_score: 8.54,
      members: 510000,
      broadcast_day_th: "Wednesday",
      broadcast_time_th: "20:30",
      next_episode_number: 9,
      next_airing_at: isoFromNow(6, 6, 45),
      image_url: "https://cdn.myanimelist.net/images/anime/1522/128039l.jpg",
      mal_url: "https://myanimelist.net/anime/54857",
      anilist_url: "https://anilist.co/anime/163134",
      streaming_links: [
        { platform_name: "Muse Thailand", audio_sub_lang: "ซับไทย (YouTube ฟรี)", region: "TH", url: "https://www.youtube.com/@MuseThailand/search?query=Re+Zero", is_official: true },
        { platform_name: "Bilibili", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.bilibili.tv/th/search-result?q=Re+Zero", is_official: true },
        { platform_name: "iQIYI", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.iq.com/search?query=Re+Zero", is_official: true },
      ],
    },
    {
      id: 55866,
      mal_id: 55866,
      anilist_id: 151807,
      title: "Ore dake Level Up na Ken",
      title_english: "Solo Leveling",
      format: "TV",
      season: "fall",
      season_year: 2026,
      studios: ["A-1 Pictures"],
      genres: ["Action", "Adventure", "Fantasy"],
      source_type: "Web Manga",
      episodes: 12,
      duration_minutes: 24,
      status: "Currently Airing",
      synopsis:
        "ซองจินอู ฮันเตอร์แรงก์ E ที่อ่อนแอที่สุดได้รับระบบลึกลับที่เปิดโอกาสให้เขาอัปเลเวลแข็งแกร่งขึ้นได้เพียงคนเดียวในโลก",
      mal_score: 8.32,
      anilist_score: 83,
      verified_score: 8.31,
      members: 890000,
      broadcast_day_th: "Sunday",
      broadcast_time_th: "22:00",
      next_episode_number: 10,
      next_airing_at: isoFromNow(3, 8, 12),
      image_url: "https://cdn.myanimelist.net/images/anime/1926/140799l.jpg",
      mal_url: "https://myanimelist.net/anime/55866",
      anilist_url: "https://anilist.co/anime/151807",
      streaming_links: [
        { platform_name: "Ani-One Asia", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.youtube.com/@AniOneAsia/search?query=Solo+Leveling", is_official: true },
        { platform_name: "Bilibili", audio_sub_lang: "พากย์ไทย & ซับไทย", region: "TH", url: "https://www.bilibili.tv/th/search-result?q=Solo+Leveling", is_official: true },
        { platform_name: "Netflix", audio_sub_lang: "พากย์ไทย & ซับไทย", region: "TH", url: "https://www.netflix.com/search?q=Solo+Leveling", is_official: true },
        { platform_name: "Crunchyroll", audio_sub_lang: "EN / TH Sub", region: "Global", url: "https://www.crunchyroll.com/search?q=Solo+Leveling", is_official: true },
      ],
    },
    {
      id: 52588,
      mal_id: 52588,
      anilist_id: 153288,
      title: "Kaijuu 8-gou",
      title_english: "Kaiju No. 8",
      format: "TV",
      season: "fall",
      season_year: 2026,
      studios: ["Production I.G"],
      genres: ["Action", "Sci-Fi"],
      source_type: "Manga",
      episodes: 12,
      duration_minutes: 24,
      status: "Currently Airing",
      synopsis:
        "ฮิบิโนะ คาฟก้า ชายวัย 32 ผู้มีความฝันเข้ากองกำลังปราบไคจู กลับได้รับพลังแปลงร่างเป็นไคจูหมายเลข 8 อย่างไม่คาดคิด",
      mal_score: 8.31,
      anilist_score: 82,
      verified_score: 8.26,
      members: 580000,
      broadcast_day_th: "Monday",
      broadcast_time_th: "21:00",
      next_episode_number: 12,
      next_airing_at: isoFromNow(4, 7, 15),
      image_url: "https://cdn.myanimelist.net/images/anime/1370/140362l.jpg",
      mal_url: "https://myanimelist.net/anime/52588",
      anilist_url: "https://anilist.co/anime/153288",
      streaming_links: [
        { platform_name: "Ani-One Asia", audio_sub_lang: "พากย์ไทย & ซับไทย", region: "TH", url: "https://www.youtube.com/@AniOneAsia/search?query=Kaiju+No+8", is_official: true },
        { platform_name: "Netflix", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.netflix.com/search?q=Kaiju+No+8", is_official: true },
        { platform_name: "iQIYI", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.iq.com/search?query=Kaiju+No+8", is_official: true },
      ],
    },
    {
      id: 56242,
      mal_id: 56242,
      anilist_id: 171457,
      title: "Make Heroine ga Oosugiru!",
      title_english: "Too Many Losing Heroines!",
      format: "TV",
      season: "fall",
      season_year: 2026,
      studios: ["A-1 Pictures"],
      genres: ["Comedy", "Romance"],
      source_type: "Light Novel",
      episodes: 12,
      duration_minutes: 24,
      status: "Currently Airing",
      synopsis:
        "นุคุมิซุ เด็กหนุ่มตัวประกอบต้องมาคอยรับฟังเรื่องราวของเหล่าสาวๆ นางเอกสายช้ำรักสุดป่วนในโรงเรียน",
      mal_score: 8.18,
      anilist_score: 81,
      verified_score: 8.14,
      members: 310000,
      broadcast_day_th: "Tuesday",
      broadcast_time_th: "22:30",
      next_episode_number: 8,
      next_airing_at: isoFromNow(5, 8, 45),
      image_url: "https://cdn.myanimelist.net/images/anime/1332/143513l.jpg",
      mal_url: "https://myanimelist.net/anime/56242",
      anilist_url: "https://anilist.co/anime/171457",
      streaming_links: [
        { platform_name: "Bilibili", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.bilibili.tv/th/search-result?q=Makeine", is_official: true },
        { platform_name: "Ani-One Asia", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.youtube.com/@AniOneAsia/search?query=Losing+Heroines", is_official: true },
        { platform_name: "Crunchyroll", audio_sub_lang: "EN / TH Sub", region: "Global", url: "https://www.crunchyroll.com/search?q=Losing+Heroines", is_official: true },
      ],
    },
    {
      id: 58426,
      mal_id: 58426,
      anilist_id: 176301,
      title: "Look Back",
      title_english: "Look Back (Movie)",
      format: "Movie",
      season: "fall",
      season_year: 2026,
      studios: ["Studio Durian"],
      genres: ["Drama", "Slice of Life"],
      source_type: "Manga",
      episodes: 1,
      duration_minutes: 58,
      status: "Currently Airing",
      synopsis:
        "ภาพยนตร์อนิเมะจากวันช็อตระดับมาสเตอร์พีซของ ทัตสึกิ ฟูจิโมโตะ ว่าด้วยมิตรภาพและความหลงใหลในการวาดมังงะของเด็กสาวสองคน",
      mal_score: 8.71,
      anilist_score: 87,
      verified_score: 8.71,
      members: 245000,
      broadcast_day_th: "Saturday",
      broadcast_time_th: "18:00",
      next_episode_number: 1,
      next_airing_at: isoFromNow(2, 4, 15),
      image_url: "https://cdn.myanimelist.net/images/anime/1751/142840l.jpg",
      mal_url: "https://myanimelist.net/anime/58426",
      anilist_url: "https://anilist.co/anime/176301",
      streaming_links: [
        { platform_name: "Netflix", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.netflix.com/search?q=Look+Back", is_official: true },
        { platform_name: "Bilibili", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.bilibili.tv/th/search-result?q=Look+Back", is_official: true },
      ],
    },
    {
      id: 59001,
      mal_id: 59001,
      anilist_id: 179100,
      title: "Frieren: Mini Magic Tales (OVA)",
      title_english: "Frieren: Special OVA",
      format: "OVA",
      season: "fall",
      season_year: 2026,
      studios: ["Madhouse"],
      genres: ["Adventure", "Fantasy", "Slice of Life"],
      source_type: "Original",
      episodes: 2,
      duration_minutes: 15,
      status: "Currently Airing",
      synopsis:
        "ตอนพิเศษ OVA บันทึกเรื่องราวเบาสมองและเวทมนตร์พื้นบ้านระหว่างการเดินทางของฟรีเรน เฟิร์น และสตาร์ค",
      mal_score: 8.15,
      anilist_score: 80,
      verified_score: 8.08,
      members: 135000,
      broadcast_day_th: "Friday",
      broadcast_time_th: "22:00",
      next_episode_number: 2,
      next_airing_at: isoFromNow(1, 8, 20),
      image_url: "https://cdn.myanimelist.net/images/anime/1015/138006l.jpg",
      mal_url: "https://myanimelist.net/anime/52991",
      anilist_url: "https://anilist.co/anime/154587",
      streaming_links: [
        { platform_name: "Muse Thailand", audio_sub_lang: "ซับไทย (YouTube ฟรี)", region: "TH", url: "https://www.youtube.com/@MuseThailand", is_official: true },
      ],
    },

    // ================= HISTORICAL ERAS (1963 - 2019) =================
    {
      id: 2747,
      mal_id: 2747,
      anilist_id: 2747,
      title: "Tetsuwan Atom (1963)",
      title_english: "Astro Boy",
      format: "TV",
      season: "winter",
      season_year: 1963,
      studios: ["Mushi Production"],
      genres: ["Action", "Adventure", "Sci-Fi"],
      source_type: "Manga",
      episodes: 193,
      duration_minutes: 25,
      status: "Finished Airing",
      synopsis:
        "จุดเริ่มต้นประวัติศาสตร์อนิเมะทีวีซีรีส์สมัยใหม่ของญี่ปุ่นโดยปรมาจารย์ โอซามุ เทสึกะ ออกอากาศตอนแรกวันที่ 1 มกราคม ค.ศ. 1963",
      mal_score: 7.21,
      anilist_score: 70,
      verified_score: 7.11,
      members: 28500,
      broadcast_day_th: "Tuesday",
      broadcast_time_th: "19:00",
      next_episode_number: null,
      next_airing_at: null,
      image_url: "https://cdn.myanimelist.net/images/anime/11/55029l.jpg",
      mal_url: "https://myanimelist.net/anime/2747",
      anilist_url: "https://anilist.co/anime/2747",
      streaming_links: [
        { platform_name: "Crunchyroll", audio_sub_lang: "EN Sub (Classic Archive)", region: "Global", url: "https://www.crunchyroll.com/search?q=Astro+Boy", is_official: true },
      ],
    },
    {
      id: 80,
      mal_id: 80,
      anilist_id: 80,
      title: "Kidou Senshi Gundam (1979)",
      title_english: "Mobile Suit Gundam",
      format: "TV",
      season: "spring",
      season_year: 1979,
      studios: ["Sunrise"],
      genres: ["Action", "Drama", "Sci-Fi"],
      source_type: "Original",
      episodes: 43,
      duration_minutes: 25,
      status: "Finished Airing",
      synopsis:
        "ต้นกำเนิดจักรวาล Universal Century และแนว Real Robot ที่พลิกโฉมวงการอนิเมะหุ่นยนต์ญี่ปุ่นตลอดกาล",
      mal_score: 7.82,
      anilist_score: 78,
      verified_score: 7.81,
      members: 185000,
      broadcast_day_th: "Saturday",
      broadcast_time_th: "17:30",
      next_episode_number: null,
      next_airing_at: null,
      image_url: "https://cdn.myanimelist.net/images/anime/1184/134787l.jpg",
      mal_url: "https://myanimelist.net/anime/80",
      anilist_url: "https://anilist.co/anime/80",
      streaming_links: [
        { platform_name: "Crunchyroll", audio_sub_lang: "EN Sub", region: "Global", url: "https://www.crunchyroll.com/search?q=Mobile+Suit+Gundam", is_official: true },
        { platform_name: "Netflix", audio_sub_lang: "ซับไทย (Movie Trilogy)", region: "TH", url: "https://www.netflix.com/search?q=Gundam", is_official: true },
      ],
    },
    {
      id: 47,
      mal_id: 47,
      anilist_id: 47,
      title: "Akira (1988)",
      title_english: "AKIRA",
      format: "Movie",
      season: "summer",
      season_year: 1988,
      studios: ["Tokyo Movie Shinsha"],
      genres: ["Action", "Sci-Fi", "Supernatural"],
      source_type: "Manga",
      episodes: 1,
      duration_minutes: 124,
      status: "Finished Airing",
      synopsis:
        "ภาพยนตร์ไซเบอร์พังก์ระดับตำนานแห่งปี 1988 ที่สร้างมาตรฐานงานภาพวาดมืออันน่าทึ่งและทำให้อนิเมะเป็นที่รู้จักทั่วโลก",
      mal_score: 8.16,
      anilist_score: 80,
      verified_score: 8.08,
      members: 820000,
      broadcast_day_th: null,
      broadcast_time_th: null,
      next_episode_number: null,
      next_airing_at: null,
      image_url: "https://cdn.myanimelist.net/images/anime/1408/114012l.jpg",
      mal_url: "https://myanimelist.net/anime/47",
      anilist_url: "https://anilist.co/anime/47",
      streaming_links: [
        { platform_name: "Netflix", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.netflix.com/search?q=Akira", is_official: true },
        { platform_name: "Crunchyroll", audio_sub_lang: "EN Sub", region: "Global", url: "https://www.crunchyroll.com/search?q=Akira", is_official: true },
      ],
    },
    {
      id: 30,
      mal_id: 30,
      anilist_id: 30,
      title: "Neon Genesis Evangelion (1995)",
      title_english: "Neon Genesis Evangelion",
      format: "TV",
      season: "fall",
      season_year: 1995,
      studios: ["Gainax", "Tatsunoko Production"],
      genres: ["Action", "Drama", "Sci-Fi", "Suspense"],
      source_type: "Original",
      episodes: 26,
      duration_minutes: 24,
      status: "Finished Airing",
      synopsis:
        "อนิเมะระดับปรากฏการณ์แห่งยุค 90s โดย ฮิเดอากิ อันโนะ ที่ผสมผสานศึกหุ่นยนต์ Evangelion เข้ากับจิตวิทยาเชิงลึก",
      mal_score: 8.35,
      anilist_score: 83,
      verified_score: 8.33,
      members: 1950000,
      broadcast_day_th: "Wednesday",
      broadcast_time_th: "18:30",
      next_episode_number: null,
      next_airing_at: null,
      image_url: "https://cdn.myanimelist.net/images/anime/1314/108941l.jpg",
      mal_url: "https://myanimelist.net/anime/30",
      anilist_url: "https://anilist.co/anime/30",
      streaming_links: [
        { platform_name: "Netflix", audio_sub_lang: "พากย์ไทย & ซับไทย", region: "TH", url: "https://www.netflix.com/search?q=Evangelion", is_official: true },
      ],
    },
    {
      id: 1535,
      mal_id: 1535,
      anilist_id: 1535,
      title: "Death Note (2006)",
      title_english: "Death Note",
      format: "TV",
      season: "fall",
      season_year: 2006,
      studios: ["Madhouse"],
      genres: ["Mystery", "Supernatural", "Suspense"],
      source_type: "Manga",
      episodes: 37,
      duration_minutes: 23,
      status: "Finished Airing",
      synopsis:
        "ศึกชิงไหวชิงพริบระดับตำนานระหว่าง ยางามิ ไลท์ ผู้ครอบครองสมุดมรณะ และยอดนักสืบ L",
      mal_score: 8.62,
      anilist_score: 84,
      verified_score: 8.51,
      members: 3980000,
      broadcast_day_th: "Wednesday",
      broadcast_time_th: "00:56",
      next_episode_number: null,
      next_airing_at: null,
      image_url: "https://cdn.myanimelist.net/images/anime/1079/138100l.jpg",
      mal_url: "https://myanimelist.net/anime/1535",
      anilist_url: "https://anilist.co/anime/1535",
      streaming_links: [
        { platform_name: "Netflix", audio_sub_lang: "พากย์ไทย & ซับไทย", region: "TH", url: "https://www.netflix.com/search?q=Death+Note", is_official: true },
        { platform_name: "Bilibili", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.bilibili.tv/th/search-result?q=Death+Note", is_official: true },
      ],
    },
    {
      id: 16498,
      mal_id: 16498,
      anilist_id: 16498,
      title: "Shingeki no Kyojin (2013)",
      title_english: "Attack on Titan",
      format: "TV",
      season: "spring",
      season_year: 2013,
      studios: ["Wit Studio"],
      genres: ["Action", "Drama", "Suspense"],
      source_type: "Manga",
      episodes: 25,
      duration_minutes: 24,
      status: "Finished Airing",
      synopsis:
        "มนุษยชาติที่อาศัยหลังกำแพงสูงตระหง่านต้องลุกขึ้นต่อสู้กับไททันยักษ์ที่บุกทำลายเมืองและเปลี่ยนโลกไปตลอดกาล",
      mal_score: 8.55,
      anilist_score: 84,
      verified_score: 8.48,
      members: 4050000,
      broadcast_day_th: "Sunday",
      broadcast_time_th: "01:58",
      next_episode_number: null,
      next_airing_at: null,
      image_url: "https://cdn.myanimelist.net/images/anime/10/47347l.jpg",
      mal_url: "https://myanimelist.net/anime/16498",
      anilist_url: "https://anilist.co/anime/16498",
      streaming_links: [
        { platform_name: "Netflix", audio_sub_lang: "พากย์ไทย & ซับไทย", region: "TH", url: "https://www.netflix.com/search?q=Attack+on+Titan", is_official: true },
        { platform_name: "Muse Thailand", audio_sub_lang: "ซับไทย (YouTube)", region: "TH", url: "https://www.youtube.com/@MuseThailand/search?query=Attack+on+Titan", is_official: true },
        { platform_name: "iQIYI", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: "https://www.iq.com/search?query=Attack+on+Titan", is_official: true },
        { platform_name: "Crunchyroll", audio_sub_lang: "EN Sub", region: "Global", url: "https://www.crunchyroll.com/search?q=Attack+on+Titan", is_official: true },
      ],
    },
  ];
}

export function getSeedHeadlines(): HeadlineItem[] {
  return [
    {
      id: 1,
      title: "อัปเดตตารางซีซั่น Fall 2026 พร้อมตัวนับถอยหลังรายตอนจาก AniList & MyAnimeList",
      summary:
        "ระบบ DoAnime ซิงค์ข้อมูลวัน-เวลาออกอากาศจริงและคะแนนรับรองจาก Jikan API v4 และ AniList GraphQL อัตโนมัติทุก 1 ชั่วโมง",
      category: "Season Update",
      source_name: "DoAnime Verified DB",
      source_url: "https://myanimelist.net/anime/season",
      image_url: "https://cdn.myanimelist.net/images/anime/1015/138006l.jpg",
      published_at: isoFromNow(0, -1),
    },
    {
      id: 2,
      title: "Muse Thailand & Ani-One Asia อัปเดตรายชื่ออนิเมะซับไทยถูกลิขสิทธิ์ประจำสัปดาห์",
      summary:
        "แฟนอนิเมะในไทยสามารถกดปุ่มแพลตฟอร์มบนการ์ดเพื่อเปิดรับชม Sousou no Frieren, Dandadan, Re:Zero และ Solo Leveling ได้ทันที",
      category: "Streaming License",
      source_name: "Official Platforms",
      source_url: "https://www.youtube.com/@MuseThailand",
      image_url: "https://cdn.myanimelist.net/images/anime/1584/143719l.jpg",
      published_at: isoFromNow(0, -4),
    },
    {
      id: 3,
      title: "คลังประวัติศาสตร์อนิเมะครบ 63 ปี (1963 – 2026): ย้อนชมตั้งแต่ Tetsuwan Atom",
      summary:
        "เลือกดูรายชื่ออนิเมะรายซีซั่นตั้งแต่ Winter 1963 ผ่านแถบเลือกปีด้านบน หรือเลือกตามยุคสมัยในเมนู Browse",
      category: "Anime History",
      source_name: "MAL & AniList Archive",
      source_url: "https://myanimelist.net/anime/2747",
      image_url: "https://cdn.myanimelist.net/images/anime/11/55029l.jpg",
      published_at: isoFromNow(-1, 0),
    },
  ];
}

// ---------------------------------------------------------------------------
// Direct Verified Live Sync (FastAPI -> Fallback directly to Jikan v4 + AniList GraphQL)
// ---------------------------------------------------------------------------
function normalizeFormat(raw?: string | null): AnimeFormat {
  const u = (raw || "TV").toUpperCase();
  if (u === "MOVIE") return "Movie";
  if (u === "OVA") return "OVA";
  if (u === "ONA") return "ONA";
  if (u === "SPECIAL") return "Special";
  return "TV";
}

function buildStreamingForTitle(title: string, externalLinks?: { site?: string; url?: string }[]): StreamingLink[] {
  const map: Record<string, { name: string; lang: string; region: string }> = {
    netflix: { name: "Netflix", lang: "พากย์ไทย & ซับไทย", region: "TH" },
    bilibili: { name: "Bilibili", lang: "ซับไทย (TH Sub)", region: "TH" },
    muse: { name: "Muse Thailand", lang: "ซับไทย (YouTube)", region: "TH" },
    "ani-one": { name: "Ani-One Asia", lang: "ซับไทย (TH Sub)", region: "TH" },
    crunchyroll: { name: "Crunchyroll", lang: "EN / TH Sub", region: "Global" },
    iqiyi: { name: "iQIYI", lang: "ซับไทย (TH Sub)", region: "TH" },
  };
  const found: Record<string, StreamingLink> = {};
  for (const l of externalLinks ?? []) {
    const s = (l.site || "").toLowerCase();
    for (const [k, meta] of Object.entries(map)) {
      if (s.includes(k) && l.url && !found[meta.name]) {
        found[meta.name] = {
          platform_name: meta.name,
          audio_sub_lang: meta.lang,
          region: meta.region,
          url: l.url,
          is_official: true,
        };
      }
    }
  }
  const list = Object.values(found);
  if (list.length > 0) return list;
  const q = encodeURIComponent(title);
  return [
    { platform_name: "Bilibili", audio_sub_lang: "ซับไทย (TH Sub)", region: "TH", url: `https://www.bilibili.tv/th/search-result?q=${q}`, is_official: true },
    { platform_name: "Crunchyroll", audio_sub_lang: "EN / TH Sub", region: "Global", url: `https://www.crunchyroll.com/search?q=${q}`, is_official: true },
  ];
}

export async function fetchVerifiedSeasonLive(
  year: number,
  season: SeasonName
): Promise<{ items: AnimeItem[]; sourceLabel: string }> {
  // 1) Try FastAPI backend first
  try {
    const res = await fetch(
      `${API_BASE_URL}/anime/season?year=${year}&season=${season}&auto_fetch=true`,
      { cache: "no-store" }
    );
    if (res.ok) {
      const data: AnimeItem[] = await res.json();
      if (data.length > 0) {
        return { items: data, sourceLabel: "FastAPI Verified DB (MAL + AniList)" };
      }
    }
  } catch {
    // Backend offline -> query Jikan v4 & AniList GraphQL directly (CORS-enabled)
  }

  // 2) Direct CORS fetch from AniList GraphQL + Jikan v4 for any year (1963 - present)
  try {
    const alQuery = `
      query ($season: MediaSeason, $seasonYear: Int) {
        Page(page: 1, perPage: 24) {
          media(season: $season, seasonYear: $seasonYear, type: ANIME, sort: POPULARITY_DESC, isAdult: false) {
            id idMal format status episodes duration source averageScore popularity genres
            description(asHtml: false)
            title { romaji english native }
            coverImage { large }
            siteUrl
            studios(isMain: true) { nodes { name } }
            nextAiringEpisode { episode airingAt }
            externalLinks { site url }
          }
        }
      }
    `;
    const [alRes, jkRes] = await Promise.allSettled([
      fetch("https://graphql.anilist.co", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          query: alQuery,
          variables: { season: season.toUpperCase(), seasonYear: year },
        }),
      }),
      fetch(`https://api.jikan.moe/v4/seasons/${year}/${season}?sfw=true&limit=24`),
    ]);

    const alMedia: any[] =
      alRes.status === "fulfilled" && alRes.value.ok
        ? (await alRes.value.json())?.data?.Page?.media ?? []
        : [];

    const jkMedia: any[] =
      jkRes.status === "fulfilled" && jkRes.value.ok
        ? (await jkRes.value.json())?.data ?? []
        : [];

    const jkByMal = new Map<number, any>();
    for (const j of jkMedia) {
      if (j.mal_id) jkByMal.set(Number(j.mal_id), j);
    }

    const merged: AnimeItem[] = [];
    const seen = new Set<number>();

    for (const al of alMedia) {
      const malId = al.idMal ? Number(al.idMal) : null;
      const jk = malId ? jkByMal.get(malId) : null;
      const itemId = malId ?? Number(al.id) + 1_000_000;
      if (seen.has(itemId)) continue;
      seen.add(itemId);

      const malScore = jk?.score ? Number(jk.score) : null;
      const alScore = al.averageScore ? Number(al.averageScore) : null;
      const verifiedScore =
        malScore && alScore
          ? Number(((malScore + alScore / 10) / 2).toFixed(2))
          : malScore ?? (alScore ? Number((alScore / 10).toFixed(2)) : null);

      const title = al.title?.romaji || jk?.title || "Untitled";
      merged.push({
        id: itemId,
        mal_id: malId,
        anilist_id: Number(al.id),
        title,
        title_english: al.title?.english || jk?.title_english || null,
        format: normalizeFormat(al.format || jk?.type),
        season,
        season_year: year,
        studios: (al.studios?.nodes ?? []).map((s: any) => s.name).filter(Boolean),
        genres: al.genres ?? [],
        source_type: (al.source || jk?.source || "Original").replace(/_/g, " "),
        episodes: al.episodes ?? jk?.episodes ?? null,
        duration_minutes: al.duration ?? 24,
        status: jk?.status || al.status || "Finished Airing",
        synopsis: (al.description || jk?.synopsis || "").replace(/<[^>]+>/g, "").trim() || null,
        mal_score: malScore,
        anilist_score: alScore,
        verified_score: verifiedScore,
        members: Number(jk?.members || al.popularity || 0),
        broadcast_day_th: jk?.broadcast?.day ? jk.broadcast.day.replace(/s$/i, "") : null,
        broadcast_time_th: jk?.broadcast?.time ?? null,
        next_episode_number: al.nextAiringEpisode?.episode ?? null,
        next_airing_at: al.nextAiringEpisode?.airingAt
          ? new Date(al.nextAiringEpisode.airingAt * 1000).toISOString()
          : null,
        image_url: al.coverImage?.large || jk?.images?.jpg?.large_image_url || null,
        mal_url: malId ? `https://myanimelist.net/anime/${malId}` : null,
        anilist_url: al.siteUrl || null,
        streaming_links: buildStreamingForTitle(title, al.externalLinks),
      });
    }

    if (merged.length > 0) {
      return { items: merged, sourceLabel: "Live Sync: AniList GraphQL + Jikan v4" };
    }
  } catch {
    // Offline fallback below
  }

  // 3) Curated verified fallback
  const seed = getSeedCatalog().filter(
    (a) => a.season_year === year && a.season === season
  );
  return {
    items: seed,
    sourceLabel: "Verified Local Cache (กด Sync Live API เพื่อดึงข้อมูลสด)",
  };
}

export async function triggerBackendSync(year: number, season: SeasonName) {
  try {
    await fetch(`${API_BASE_URL}/sync`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ year, season }),
    });
  } catch {
    // Handled via direct live fetch
  }
  return fetchVerifiedSeasonLive(year, season);
}

export async function syncWatchlistBackend(entry: WatchlistEntry): Promise<void> {
  try {
    await fetch(`${API_BASE_URL}/watchlist`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        anime_id: entry.anime_id,
        status: entry.status,
        episodes_watched: entry.episodes_watched,
        user_score: entry.user_score,
      }),
    });
  } catch {
    // Stored in localStorage
  }
}
