import { NextRequest, NextResponse } from "next/server";

const API_KEY = process.env.OPENWEATHER_API_KEY;

export async function GET(request: NextRequest) {
  if (!API_KEY) {
    return NextResponse.json({ error: "APIキーが設定されていません。" }, { status: 500 });
  }

  const q = new URL(request.url).searchParams.get("q");
  if (!q) {
    return NextResponse.json({ error: "場所名が必要です。" }, { status: 400 });
  }

  try {
    const res = await fetch(
      `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(q)}&limit=5&appid=${API_KEY}`
    );

    if (res.status === 401) {
      return NextResponse.json({ error: "APIキーが無効です。" }, { status: 401 });
    }
    if (!res.ok) {
      return NextResponse.json({ error: `APIエラー (${res.status})` }, { status: 500 });
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "場所の検索に失敗しました。" }, { status: 500 });
  }
}
