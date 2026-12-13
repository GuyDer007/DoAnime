import type { Metadata } from "next";
import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/monetizationConfig";

export const metadata: Metadata = {
  title: "นโยบายความเป็นส่วนตัว — DoAnime",
  description:
    "นโยบายความเป็นส่วนตัว การใช้คุกกี้ โฆษณา Google AdSense และลิงก์แนะนำสินค้า Shopee Affiliate ของเว็บไซต์ DoAnime",
};

export default function PrivacyPolicyPage() {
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
          นโยบายความเป็นส่วนตัว (Privacy Policy)
        </h1>
        <p className="mt-1 text-xs text-[#8e8e96]">
          อัปเดตล่าสุด: ธันวาคม 2026
        </p>
      </div>

      <section className="space-y-2 text-sm leading-relaxed text-[#d4d4d8]">
        <h2 className="text-base font-bold text-white">1. ข้อมูลที่เว็บไซต์จัดเก็บ</h2>
        <p>
          เว็บไซต์ DoAnime ไม่บังคับให้ผู้ใช้สมัครสมาชิกหรือกรอกข้อมูลส่วนบุคคลเพื่อเข้าชมตารางอนิเมะและข่าวสาร
          ข้อมูลรายการโปรด (รายการของฉัน / Watchlist) และการตั้งค่าการแสดงผลจะถูกจัดเก็บไว้ในเบราว์เซอร์ของผู้ใช้เองผ่าน{" "}
          <code className="rounded bg-[#242424] px-1.5 py-0.5 text-xs">localStorage</code>{" "}
          และ <code className="rounded bg-[#242424] px-1.5 py-0.5 text-xs">sessionStorage</code>{" "}
          ซึ่งผู้ใช้สามารถล้างข้อมูลออกได้ทุกเมื่อผ่านการตั้งค่าเบราว์เซอร์
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[#d4d4d8]">
        <h2 className="text-base font-bold text-white">
          2. โฆษณาจากบุคคลที่สามและ Google AdSense
        </h2>
        <p>
          เว็บไซต์อาจแสดงโฆษณาผ่านบริการ <strong>Google AdSense</strong>{" "}
          โดย Google และพันธมิตรผู้ให้บริการโฆษณาอาจใช้คุกกี้ (รวมถึงคุกกี้โฆษณาของ Google)
          เพื่อแสดงโฆษณาที่สอดคล้องกับความสนใจของผู้ใช้จากการเข้าชมเว็บไซต์นี้และเว็บไซต์อื่น ๆ บนอินเทอร์เน็ต
        </p>
        <p>
          ผู้ใช้สามารถเลือกปิดการแสดงโฆษณาตามความสนใจ (Personalized Advertising) ได้ที่{" "}
          <a
            href="https://adssettings.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#3db4f2] underline"
          >
            การตั้งค่าโฆษณาของ Google (Google Ads Settings)
          </a>{" "}
          หรือศึกษาเพิ่มเติมได้ที่{" "}
          <a
            href="https://policies.google.com/technologies/ads"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#3db4f2] underline"
          >
            นโยบายโฆษณาของ Google
          </a>
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[#d4d4d8]">
        <h2 className="text-base font-bold text-white">
          3. การเปิดเผยข้อมูลลิงก์ Affiliate (Shopee Affiliate)
        </h2>
        <p>
          ในหน้ารายละเอียดอนิเมะอาจมีลิงก์แนะนำสินค้าที่เกี่ยวข้อง เช่น มังงะ ไลท์โนเวล ฟิกเกอร์ หรือของสะสม
          ไปยังแพลตฟอร์ม <strong>Shopee Thailand</strong>{" "}
          ซึ่งเป็นลิงก์ Affiliate เมื่อผู้ใช้คลิกและสั่งซื้อสินค้าผ่านลิงก์ดังกล่าว
          เว็บไซต์อาจได้รับค่าคอมมิชชันส่วนหนึ่งเพื่อใช้เป็นค่าดูแลเซิร์ฟเวอร์และการพัฒนาเว็บไซต์
          โดยไม่มีค่าใช้จ่ายเพิ่มเติมใด ๆ กับผู้ซื้อ
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[#d4d4d8]">
        <h2 className="text-base font-bold text-white">4. ลิงก์ไปยังเว็บไซต์ภายนอก</h2>
        <p>
          DoAnime เชื่อมโยงไปยังแพลตฟอร์มสตรีมมิงถูกลิขสิทธิ์ (เช่น Netflix, Disney+, Bilibili,
          Crunchyroll, Prime Video, Muse, Ani-One, iQIYI) และแหล่งข่าวอนิเมะต้นฉบับ
          เว็บไซต์ไม่มีส่วนรับผิดชอบต่อนโยบายความเป็นส่วนตัวหรือเนื้อหาของเว็บไซต์ภายนอกเหล่านั้น
        </p>
      </section>

      <section className="space-y-2 text-sm leading-relaxed text-[#d4d4d8]">
        <h2 className="text-base font-bold text-white">5. ช่องทางการติดต่อ</h2>
        <p>
          หากมีคำถามเกี่ยวกับนโยบายความเป็นส่วนตัวหรือการจัดการข้อมูล สามารถติดต่อได้ที่{" "}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="font-semibold text-[#3db4f2] hover:underline"
          >
            {CONTACT_EMAIL}
          </a>{" "}
          หรือดูรายละเอียดเพิ่มเติมที่หน้า{" "}
          <Link href="/contact" className="text-[#3db4f2] hover:underline">
            ติดต่อเรา
          </Link>
        </p>
      </section>
    </article>
  );
}
