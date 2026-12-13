import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "เกี่ยวกับเรา — DoAnime",
  description:
    "รู้จัก DoAnime เว็บไซต์รวบรวมตารางฉายอนิเมะรายซีซั่น ตารางฉายประจำสัปดาห์ ข่าวสารอนิเมะภาษาไทย และลิงก์รับชมถูกลิขสิทธิ์",
};

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-6 rounded-xl border border-[#2a2a2a] bg-[#181818] p-6 sm:p-8">
      <div className="border-b border-[#262626] pb-4">
        <Link
          href="/"
          className="text-xs font-semibold text-[#3db4f2] hover:underline"
        >
          ← กลับหน้าหลัก DoAnime
        </Link>
        <h1 className="mt-3 text-2xl font-bold text-white">
          เกี่ยวกับ DoAnime
        </h1>
      </div>

      <section className="space-y-3 text-sm leading-relaxed text-[#d4d4d8]">
        <p>
          <strong>DoAnime</strong> คือเว็บไซต์รวบรวมข้อมูลอนิเมะภาษาไทยที่ออกแบบมาเพื่อให้แฟนอนิเมะติดตาม
          <strong> อนิเมะรายซีซั่น</strong> ตั้งแต่ปี 1963 จนถึงซีซั่นปัจจุบัน,{" "}
          <strong>ตารางฉายประจำสัปดาห์ (เวลาไทย GMT+7)</strong> และ{" "}
          <strong>ข่าวสารวงการอนิเมะ</strong> ได้อย่างรวดเร็ว สะอาดตา และครบถ้วนในที่เดียว
        </p>
        <p>
          เราสนับสนุนการรับชมอนิเมะอย่างถูกลิขสิทธิ์ 100% เว็บไซต์ไม่ได้อัปโหลดหรือโฮสต์ไฟล์วิดีโออนิเมะใด ๆ
          แต่จะรวบรวมลิงก์ตรงไปยังแพลตฟอร์มผู้ถือลิขสิทธิ์อย่างเป็นทางการ เช่น Netflix, Disney+,
          Bilibili, Crunchyroll, Prime Video, Muse Thailand/Asia, Ani-One Asia และ iQIYI
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[#d4d4d8]">
        <h2 className="text-base font-bold text-white">แหล่งข้อมูลอ้างอิง</h2>
        <ul className="list-disc space-y-1 pl-5 text-[#a1a1aa]">
          <li>ข้อมูลอนิเมะ คะแนน และกำหนดออกอากาศ: AniList GraphQL API, MyAnimeList (Jikan API) และ Kitsu</li>
          <li>ข่าวสารวงการอนิเมะและมังงะ: Anime News Network (ANN) พร้อมระบบแปลและสรุปเป็นภาษาไทย</li>
          <li>อัปเดตข้อมูลและตารางออกอากาศอัตโนมัติเป็นประจำทุกวัน</li>
        </ul>
      </section>

      <div className="flex flex-wrap gap-3 border-t border-[#262626] pt-4 text-xs">
        <Link
          href="/contact"
          className="rounded border border-[#3db4f2] bg-[#3db4f2] px-3.5 py-2 font-semibold text-[#111111] hover:opacity-90"
        >
          ติดต่อเรา / ลงโฆษณา
        </Link>
        <Link
          href="/privacy"
          className="rounded border border-[#2f2f2f] bg-[#202020] px-3.5 py-2 font-semibold text-[#e4e4e7] hover:bg-[#2a2a2a]"
        >
          นโยบายความเป็นส่วนตัว
        </Link>
      </div>
    </article>
  );
}
