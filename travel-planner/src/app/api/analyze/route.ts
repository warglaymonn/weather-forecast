import { NextRequest, NextResponse } from "next/server";
import { parseTravelPlan } from "../../../lib/textParser";

export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json();
    if (!text || typeof text !== "string") {
      return NextResponse.json({ error: "テキストが必要です。" }, { status: 400 });
    }
    const result = parseTravelPlan(text.trim());
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ error: "解析に失敗しました。" }, { status: 500 });
  }
}
