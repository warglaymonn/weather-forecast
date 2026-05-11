import { NextRequest, NextResponse } from "next/server";

const API_KEY = process.env.OPENWEATHER_API_KEY;
const BASE_URL = "https://api.openweathermap.org/data/2.5";

export async function GET(request: NextRequest) {
  if (!API_KEY) {
    return NextResponse.json({ error: "APIキーが設定されていません。" }, { status: 500 });
  }

  const { searchParams } = new URL(request.url);
  const lat = searchParams.get("lat");
  const lon = searchParams.get("lon");

  if (!lat || !lon) {
    return NextResponse.json({ error: "緯度・経度が必要です。" }, { status: 400 });
  }

  try {
    const res = await fetch(
      `${BASE_URL}/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric&lang=ja`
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
    return NextResponse.json({ error: "天気データの取得に失敗しました。" }, { status: 500 });
  }
}
