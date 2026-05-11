import { NextRequest, NextResponse } from "next/server";

const API_KEY = process.env.OPENWEATHER_API_KEY;

export async function GET(request: NextRequest) {
  if (!API_KEY) {
    return NextResponse.json(
      { error: "APIキーが設定されていません。" },
      { status: 500 }
    );
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q");

  if (!q) {
    return NextResponse.json({ error: "場所名が必要です。" }, { status: 400 });
  }

  try {
    const res = await fetch(
      `https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(q)}&limit=5&appid=${API_KEY}`
    );

    if (res.status === 401) {
      return NextResponse.json(
        { error: "APIキーが無効です。OpenWeatherMapのAPIキーを確認してください。（新規キーは有効化に最大10分かかります）" },
        { status: 401 }
      );
    }

    if (!res.ok) {
      return NextResponse.json(
        { error: `OpenWeatherMap APIエラー (${res.status})` },
        { status: res.status }
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "場所の検索に失敗しました。ネットワーク接続を確認してください。" },
      { status: 500 }
    );
  }
}
