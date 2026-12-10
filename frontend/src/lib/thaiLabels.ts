import type { AnimeFormat, SeasonName, WatchlistStatus } from "@/types/doanime";

export const SEASON_LABELS_TH: Record<SeasonName, string> = {
  winter: "ฤดูหนาว (Winter)",
  spring: "ฤดูใบไม้ผลิ (Spring)",
  summer: "ฤดูร้อน (Summer)",
  fall: "ฤดูใบไม้ร่วง (Fall)",
};

export const SEASON_SHORT_TH: Record<SeasonName, string> = {
  winter: "ฤดูหนาว",
  spring: "ฤดูใบไม้ผลิ",
  summer: "ฤดูร้อน",
  fall: "ฤดูใบไม้ร่วง",
};

export const FORMAT_LABELS_TH: Record<AnimeFormat, string> = {
  TV: "ทีวีซีรีส์ (TV)",
  Movie: "ภาพยนตร์ (Movie)",
  OVA: "OVA",
  ONA: "ONA",
  Special: "ตอนพิเศษ",
};

export const WATCHLIST_STATUS_TH: Record<WatchlistStatus, string> = {
  Watching: "กำลังดู",
  Completed: "ดูจบแล้ว",
  "On-Hold": "พักไว้ก่อน",
  Dropped: "ดรอป",
  "Plan to Watch": "วางแผนจะดู",
};

const GENRE_MAP_TH: Record<string, string> = {
  action: "แอ็กชัน",
  adventure: "ผจญภัย",
  "avant garde": "ทดลอง/แหวกแนว",
  "award winning": "รางวัลยอดเยี่ยม",
  "boys love": "วาย (BL)",
  comedy: "ตลก",
  drama: "ดราม่า",
  ecchi: "เซอร์วิส",
  fantasy: "แฟนตาซี",
  "girls love": "ยูริ (GL)",
  gourmet: "อาหาร",
  horror: "สยองขวัญ",
  mahou: "สาวน้อยเวทมนตร์",
  "mahou shoujo": "สาวน้อยเวทมนตร์",
  mecha: "หุ่นยนต์",
  music: "ดนตรี",
  mystery: "ลึกลับ/สืบสวน",
  psychological: "จิตวิทยา",
  romance: "โรแมนติก",
  "sci-fi": "ไซไฟ",
  "slice of life": "ชีวิตประจำวัน",
  sports: "กีฬา",
  supernatural: "เหนือธรรมชาติ",
  suspense: "ระทึกขวัญ",
  thriller: "เขย่าขวัญ",
};

const SOURCE_MAP_TH: Record<string, string> = {
  manga: "มังงะ",
  "light novel": "ไลท์โนเวล",
  "web manga": "เว็บมังงะ",
  "web novel": "เว็บโนเวล",
  novel: "นิยาย",
  original: "ออริจินัล",
  "visual novel": "วิชวลโนเวล",
  game: "เกม",
  "video game": "วิดีโอเกม",
  "4-koma manga": "มังงะ 4 ช่อง",
  "card game": "การ์ดเกม",
  "mixed media": "สื่อผสม",
  book: "หนังสือ",
  music: "ดนตรี",
  other: "อื่นๆ",
};

const RELATION_MAP_TH: Record<string, string> = {
  prequel: "ภาคก่อนหน้า",
  sequel: "ภาคต่อ",
  "side story": "เนื้อเรื่องเสริม",
  "parent story": "เนื้อเรื่องหลัก",
  parent: "เนื้อเรื่องหลัก",
  "spin off": "ภาคแยก (Spin-off)",
  "spin-off": "ภาคแยก (Spin-off)",
  alternative: "เวอร์ชันทางเลือก",
  summary: "สรุปเนื้อเรื่อง",
  character: "ตัวละครเดียวกัน",
  compilation: "รวมตอน",
  contains: "ประกอบด้วย",
  adaptation: "ดัดแปลง",
  other: "เกี่ยวข้องอื่นๆ",
};

const STAFF_ROLE_MAP_TH: Record<string, string> = {
  director: "ผู้กำกับ",
  "chief director": "หัวหน้าผู้กำกับ",
  "original creator": "ผู้แต่งต้นฉบับ",
  "original story": "ผู้แต่งเนื้อเรื่องต้นฉบับ",
  "series composition": "ควบคุมบทซีรีส์",
  script: "เขียนบท",
  music: "ประพันธ์ดนตรี",
  "character design": "ออกแบบตัวละคร",
  "original character design": "ออกแบบตัวละครต้นฉบับ",
  "art director": "กำกับศิลป์",
  "sound director": "กำกับเสียง",
  "chief animation director": "หัวหน้าผู้กำกับแอนิเมชัน",
  producer: "โปรดิวเซอร์",
  "director of photography": "กำกับภาพ",
};

export function translateGenre(genre: string): string {
  return GENRE_MAP_TH[genre.trim().toLowerCase()] ?? genre;
}

export function translateStatus(status?: string | null): string {
  const s = (status || "").trim().toLowerCase();
  if (s === "currently airing" || s === "releasing" || s === "airing") return "กำลังออกอากาศ";
  if (s === "finished airing" || s === "finished") return "ฉายจบแล้ว";
  if (s === "not yet aired" || s === "not_yet_released" || s === "upcoming") return "ยังไม่เริ่มฉาย";
  if (s === "cancelled") return "ยกเลิกการฉาย";
  if (s === "hiatus") return "พักการออกอากาศ";
  return status || "ไม่ระบุ";
}

export function translateSource(source?: string | null): string {
  if (!source) return "ออริจินัล";
  return SOURCE_MAP_TH[source.trim().toLowerCase()] ?? source;
}

export function translateRating(rating?: string | null): string {
  if (!rating) return "ไม่ระบุ";
  const r = rating.toUpperCase();
  if (r.startsWith("G")) return "G — เหมาะสำหรับทุกวัย";
  if (r.startsWith("PG-13")) return "PG-13 — เหมาะสำหรับอายุ 13 ปีขึ้นไป";
  if (r.startsWith("PG")) return "PG — เหมาะสำหรับเด็ก";
  if (r.startsWith("R+")) return "R+ — อายุ 18 ปีขึ้นไป (เนื้อหารุนแรง/หวาบหวิว)";
  if (r.startsWith("R - 17") || r.startsWith("R-17") || r === "R") return "R-17+ — เหมาะสำหรับอายุ 17 ปีขึ้นไป";
  return rating;
}

export function translateRatingBadge(rating?: string | null): string {
  if (!rating) return "";
  return rating.split(" - ")[0].trim();
}

export function translateRelation(relation: string): string {
  return RELATION_MAP_TH[relation.trim().toLowerCase()] ?? relation;
}

export function translateRole(role: string): string {
  const r = role.trim().toLowerCase();
  if (r === "main") return "ตัวละครหลัก";
  if (r === "supporting") return "ตัวละครสมทบ";
  if (r === "background") return "ตัวประกอบ";
  return role;
}

export function translateStaffRole(role: string): string {
  const trimmed = role.trim();
  const direct = STAFF_ROLE_MAP_TH[trimmed.toLowerCase()];
  if (direct) return direct;
  return trimmed
    .split(/(&|,|\/)/)
    .map((part) => {
      const k = part.trim().toLowerCase();
      return STAFF_ROLE_MAP_TH[k] ?? part.trim();
    })
    .join(" / ");
}

export function translateCommunityStatus(status: string): string {
  const s = status.trim().toUpperCase();
  if (s === "CURRENT" || s === "WATCHING") return "กำลังดู";
  if (s === "COMPLETED") return "ดูจบแล้ว";
  if (s === "PLANNING" || s === "PLAN TO WATCH") return "วางแผนจะดู";
  if (s === "PAUSED" || s === "ON-HOLD") return "พักไว้ก่อน";
  if (s === "DROPPED") return "ดรอป";
  return status;
}

export function hasThaiCharacters(text?: string | null): boolean {
  return Boolean(text && /[\u0e00-\u0e7f]/.test(text));
}
