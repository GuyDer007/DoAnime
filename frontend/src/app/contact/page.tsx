import type { Metadata } from "next";
import Link from "next/link";
import { Mail, Megaphone, ShieldCheck } from "lucide-react";
import { CONTACT_EMAIL } from "@/lib/monetizationConfig";

export const metadata: Metadata = {
  title: "ติดต่อเรา / ลงโฆษณา — DoAnime",
  description:
    "ช่องทางติดต่อทีมงาน DoAnime สำหรับแจ้งแก้ไขข้อมูลอนิเมะ ลิงก์สตรีมมิง เรื่องลิขสิทธิ์ หรือสอบถามการลงโฆษณา",
};

export default function ContactPage() {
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
          ติดต่อเรา / ลงโฆษณา
        </h1>
        <p className="mt-1 text-sm text-[#a1a1aa]">
          หากต้องการแจ้งแก้ไขข้อมูลตารางฉาย ช่องทางสตรีมมิง หรือสอบถามการลงโฆษณาบนเว็บไซต์ สามารถติดต่อเราได้โดยตรงครับ
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-[#2a2a2a] bg-[#141414] p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Mail className="h-4 w-4 text-[#3db4f2]" />
            ติดต่อทั่วไป / แจ้งแก้ไขข้อมูล
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#a1a1aa]">
            แจ้งลิงก์สตรีมมิงไม่ตรง วันเวลาฉายเปลี่ยนแปลง หรือเสนอฟีเจอร์ใหม่
          </p>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="mt-3 inline-block text-sm font-semibold text-[#3db4f2] hover:underline"
          >
            {CONTACT_EMAIL}
          </a>
        </div>

        <div className="rounded-lg border border-[#2a2a2a] bg-[#141414] p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Megaphone className="h-4 w-4 text-[#f5b800]" />
            ติดต่อลงโฆษณา / สปอนเซอร์
          </div>
          <p className="mt-2 text-xs leading-relaxed text-[#a1a1aa]">
            สำหรับสำนักพิมพ์มังงะ-ไลท์โนเวล ร้านค้าฟิกเกอร์ เกม หรือแบรนด์ที่สนใจลงแบนเนอร์/ประชาสัมพันธ์บน DoAnime
          </p>
          <a
            href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("สอบถามการลงโฆษณาบน DoAnime")}`}
            className="mt-3 inline-block text-sm font-semibold text-[#3db4f2] hover:underline"
          >
            ส่งอีเมลสอบถามเรตโฆษณา →
          </a>
        </div>
      </div>

      <div className="rounded-lg border border-[#2a2a2a] bg-[#141414] p-4">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <ShieldCheck className="h-4 w-4 text-[#22c55e]" />
          แจ้งเรื่องลิขสิทธิ์ (DMCA / Copyright)
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-[#a1a1aa]">
          DoAnime เป็นเว็บไซต์รวบรวมข้อมูลและลิงก์รับชมถูกลิขสิทธิ์เท่านั้น
          หากเจ้าของลิขสิทธิ์พบข้อมูลหรือภาพประกอบที่ต้องการให้แก้ไขหรือนำออก
          กรุณาส่งรายละเอียดพร้อม URL ที่เกี่ยวข้องมาที่{" "}
          <a
            href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Copyright / Data Removal Request - DoAnime")}`}
            className="text-[#3db4f2] hover:underline"
          >
            {CONTACT_EMAIL}
          </a>{" "}
          เราจะดำเนินการตรวจสอบและแก้ไขโดยเร็วที่สุด
        </p>
      </div>
    </article>
  );
}
