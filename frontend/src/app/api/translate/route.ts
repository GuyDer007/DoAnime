import { NextRequest, NextResponse } from "next/server";
import { translateNaturalThai } from "@/lib/thaiTranslatorServer";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const texts: unknown = body?.texts;
    const isHeadline = Boolean(body?.isHeadline);

    if (!Array.isArray(texts)) {
      return NextResponse.json({ translations: [] }, { status: 400 });
    }

    const limited = texts.slice(0, 12).map((t) => (typeof t === "string" ? t : ""));
    const translations = await Promise.all(
      limited.map((t) => translateNaturalThai(t, { isHeadline }))
    );
    return NextResponse.json({ translations });
  } catch {
    return NextResponse.json({ translations: [] }, { status: 200 });
  }
}
