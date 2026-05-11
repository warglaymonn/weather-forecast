import { NextRequest, NextResponse } from "next/server";

const API_KEY = process.env.OPENWEATHER_API_KEY;
const BASE_URL = "https://api.openweathermap.org/data/2.5";

export async function GET(request: NextRequest) {
  if (!API_KEY) {
    return NextResponse.json(
      { error: "APIキーが設定されていません。.env.local を確認してください。" },
      { status: 500 }
    );
  }

  const { searchParams } = new URL(request.url);
  const lat = searchParams.get("lat");
  const lon = searchParams.get("lon");

  if (!lat || !lon) {
    return NextResponse.json(
      { error: "緯度・経度が必要です。" },
      { status: 400 }
    );
  }

  try {
    const [currentRes, forecastRes] = await Promise.all([
      fetch(
        `${BASE_URL}/weather?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric&lang=ja`
      ),
      fetch(
        `${BASE_URL}/forecast?lat=${lat}&lon=${lon}&appid=${API_KEY}&units=metric&lang=ja`
      ),
    ]);

    if (currentRes.status === 401 || forecastRes.status === 401) {
      return NextResponse.json(
        { error: "APIキーが無効です。OpenWeatherMapのAPIキーを確認してください。（新規キーは有効化に最大10分かかります）" },
        { status: 401 }
      );
    }

    if (!currentRes.ok || !forecastRes.ok) {
      return NextResponse.json(
        { error: `OpenWeatherMap APIエラー (${currentRes.status})` },
        { status: 500 }
      );
    }

    const [current, forecast] = await Promise.all([
      currentRes.json(),
      forecastRes.json(),
    ]);

    return NextResponse.json({ current, forecast });
  } catch {
    return NextResponse.json(
      { error: "天気データの取得に失敗しました。" },
      { status: 500 }
    );
  }
}
