"use client";

import { useState } from "react";
import type { ParsedPlan, ActivityType } from "../lib/textParser";
import { findForecastForDate, judgeWeather, type WeatherJudgment, type ForecastEntry } from "../lib/weatherJudge";

type Step =
  | "input"
  | "parsing"
  | "confirm-type"
  | "geocoding"
  | "fetching-weather"
  | "result"
  | "error";

interface GeoResult {
  name: string;
  local_names?: Record<string, string>;
  lat: number;
  lon: number;
  country: string;
  state?: string;
}

interface ResultState {
  parsed: ParsedPlan;
  geo: GeoResult;
  forecast: ForecastEntry;
  judgment: WeatherJudgment;
  activityType: ActivityType;
}

const EXAMPLE_TEXTS = [
  "5月20日に京都に旅行に行きます。\n金閣寺参拝、嵐山散策、錦市場の食べ歩きを予定しています。\n天気的に楽しめるか教えてください。",
  "来週土曜に大阪へ行きます。\nユニバーサルスタジオジャパンで1日遊ぶ予定です。\nプラン的に天気は大丈夫でしょうか？",
  "6月10日に箱根旅行を計画しています。\n温泉と美術館巡りがメインです。\n天気を確認してください。",
];

const POPULAR_DESTINATIONS = [
  "東京", "大阪", "京都", "北海道", "沖縄",
  "神奈川", "福岡", "愛知", "広島", "長野",
];

function WeatherIcon({ weatherId, size = 40 }: { weatherId: number; size?: number }) {
  const getEmoji = (id: number) => {
    if (id >= 200 && id < 300) return "⛈️";
    if (id >= 300 && id < 400) return "🌦️";
    if (id >= 500 && id < 600) return "🌧️";
    if (id >= 600 && id < 700) return "❄️";
    if (id >= 700 && id < 800) return "🌫️";
    if (id === 800) return "☀️";
    if (id === 801) return "🌤️";
    if (id <= 804) return "☁️";
    return "🌡️";
  };
  return <span style={{ fontSize: size }}>{getEmoji(weatherId)}</span>;
}

function JudgmentBadge({ level }: { level: WeatherJudgment["level"] }) {
  const config = {
    great: { bg: "bg-emerald-100", text: "text-emerald-700", border: "border-emerald-300", icon: "✅" },
    good: { bg: "bg-blue-100", text: "text-blue-700", border: "border-blue-300", icon: "👍" },
    caution: { bg: "bg-amber-100", text: "text-amber-700", border: "border-amber-300", icon: "⚠️" },
    difficult: { bg: "bg-red-100", text: "text-red-700", border: "border-red-300", icon: "❌" },
  };
  const c = config[level];
  return (
    <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium border ${c.bg} ${c.text} ${c.border}`}>
      {c.icon}
    </span>
  );
}

export default function TravelPlanChecker() {
  const [step, setStep] = useState<Step>("input");
  const [inputText, setInputText] = useState("");
  const [parsed, setParsed] = useState<ParsedPlan | null>(null);
  const [geoResults, setGeoResults] = useState<GeoResult[]>([]);
  const [result, setResult] = useState<ResultState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [locationInput, setLocationInput] = useState("");
  const [pendingActivityType, setPendingActivityType] = useState<ActivityType | null>(null);

  function reset() {
    setStep("input");
    setParsed(null);
    setGeoResults([]);
    setResult(null);
    setError(null);
    setLocationInput("");
    setPendingActivityType(null);
  }

  async function handleAnalyze() {
    if (!inputText.trim()) return;
    setError(null);
    setStep("parsing");

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: inputText }),
      });
      const data: ParsedPlan = await res.json();
      setParsed(data);

      if (data.activityType === "unknown") {
        setStep("confirm-type");
        return;
      }

      await continueWithParsed(data, data.activityType);
    } catch {
      setError("解析中にエラーが発生しました。再度お試しください。");
      setStep("error");
    }
  }

  async function continueWithParsed(plan: ParsedPlan, activityType: ActivityType) {
    if (!plan.date) {
      setError("日付が見つかりませんでした。「〇月〇日」の形式で日付を含めてください。");
      setStep("error");
      return;
    }

    if (plan.isPast) {
      setError(`${plan.dateText} はすでに過ぎた日付です。今後の日程を入力してください。`);
      setStep("error");
      return;
    }

    if (!plan.withinFiveDays) {
      setError(`${plan.dateText}（${plan.daysUntil}日後）は5日以上先のため、まだ天気予報データがありません。旅行の5日前以降に再度ご確認ください。`);
      setStep("error");
      return;
    }

    if (!plan.location) {
      setStep("geocoding");
      setGeoResults([]);
      setLocationInput("");
      return;
    }

    await geocodeAndFetchWeather(plan, activityType, plan.location);
  }

  async function geocodeAndFetchWeather(
    plan: ParsedPlan,
    activityType: ActivityType,
    locationQuery: string
  ) {
    setStep("geocoding");

    try {
      const geoRes = await fetch(`/api/geocode?q=${encodeURIComponent(locationQuery + ",JP")}`);
      const geoData: GeoResult[] = await geoRes.json();

      if (!Array.isArray(geoData) || geoData.length === 0) {
        // Try without JP suffix
        const geoRes2 = await fetch(`/api/geocode?q=${encodeURIComponent(locationQuery)}`);
        const geoData2: GeoResult[] = await geoRes2.json();
        if (!Array.isArray(geoData2) || geoData2.length === 0) {
          setGeoResults([]);
          setLocationInput(locationQuery);
          return;
        }
        setGeoResults(geoData2);
        if (geoData2.length === 1) {
          await fetchWeather(plan, activityType, geoData2[0]);
        }
        return;
      }

      setGeoResults(geoData);
      if (geoData.length === 1) {
        await fetchWeather(plan, activityType, geoData[0]);
      }
    } catch {
      setGeoResults([]);
      setLocationInput(locationQuery);
    }
  }

  async function fetchWeather(
    plan: ParsedPlan,
    activityType: ActivityType,
    geo: GeoResult
  ) {
    setStep("fetching-weather");

    try {
      const res = await fetch(`/api/weather?lat=${geo.lat}&lon=${geo.lon}`);
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "天気データの取得に失敗しました");
      }
      const data = await res.json();
      const forecast: ForecastEntry | null = findForecastForDate(data.list, plan.date!);

      if (!forecast) {
        setError(`${plan.dateText} の天気予報データが見つかりませんでした。`);
        setStep("error");
        return;
      }

      const judgment = judgeWeather(forecast, activityType);
      setResult({ parsed: plan, geo, forecast, judgment, activityType });
      setStep("result");
    } catch (e) {
      setError(e instanceof Error ? e.message : "天気データの取得に失敗しました。");
      setStep("error");
    }
  }

  return (
    <div className="space-y-4">
      {/* Input step */}
      {step === "input" && (
        <div className="bg-white rounded-2xl shadow-sm border border-indigo-100 p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-indigo-900 mb-2">
              旅行プランを自由に入力してください
            </label>
            <textarea
              className="w-full rounded-xl border border-indigo-200 p-4 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-400 min-h-40 bg-indigo-50/30"
              placeholder={"例）5月20日に京都に旅行に行きます。\n金閣寺参拝、嵐山散策、錦市場の食べ歩きを予定しています。\n天気的に楽しめるか教えてください。"}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
            />
            <p className="text-xs text-indigo-400 mt-1">
              ヒント：日付（〇月〇日）・場所・活動内容を含めると精度が上がります
            </p>
          </div>

          {/* Example buttons */}
          <div className="space-y-1">
            <p className="text-xs font-medium text-gray-500">入力例：</p>
            <div className="flex flex-col gap-2">
              {EXAMPLE_TEXTS.map((ex, i) => (
                <button
                  key={i}
                  onClick={() => setInputText(ex)}
                  className="text-left text-xs text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 rounded-lg px-3 py-2 transition-colors"
                >
                  {ex.split("\n")[0]}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleAnalyze}
            disabled={!inputText.trim()}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors"
          >
            天気との相性を判定する
          </button>
        </div>
      )}

      {/* Loading steps */}
      {(step === "parsing" || step === "fetching-weather") && (
        <div className="bg-white rounded-2xl shadow-sm border border-indigo-100 p-8 text-center">
          <div className="text-4xl mb-4 animate-bounce">
            {step === "parsing" ? "🔍" : "🌤️"}
          </div>
          <p className="text-indigo-700 font-medium">
            {step === "parsing" ? "プランを解析中..." : "天気予報を取得中..."}
          </p>
        </div>
      )}

      {/* Confirm activity type */}
      {step === "confirm-type" && parsed && (
        <div className="bg-white rounded-2xl shadow-sm border border-amber-200 p-6 space-y-4">
          <div className="flex items-start gap-3">
            <span className="text-2xl">🤔</span>
            <div>
              <h2 className="font-semibold text-gray-800">活動の種類を教えてください</h2>
              <p className="text-sm text-gray-500 mt-1">
                プランの内容から屋内か屋外か判断できませんでした。
              </p>
            </div>
          </div>
          {parsed.dateText && (
            <div className="bg-indigo-50 rounded-lg px-4 py-2 text-sm text-indigo-700">
              📅 {parsed.dateText}　📍 {parsed.location ?? "場所未検出"}
            </div>
          )}
          <div className="grid grid-cols-3 gap-3">
            {(["outdoor", "mixed", "indoor"] as ActivityType[]).map((type) => {
              const labels = {
                outdoor: { icon: "🏕️", label: "屋外メイン", desc: "登山・海・公園など" },
                indoor: { icon: "🏛️", label: "屋内メイン", desc: "美術館・温泉など" },
                mixed: { icon: "🗺️", label: "両方含む", desc: "観光地めぐりなど" },
              };
              const l = labels[type];
              return (
                <button
                  key={type}
                  onClick={async () => {
                    setPendingActivityType(type);
                    await continueWithParsed(parsed, type);
                  }}
                  className="flex flex-col items-center gap-1 p-4 rounded-xl border-2 border-indigo-200 hover:border-indigo-500 hover:bg-indigo-50 transition-all"
                >
                  <span className="text-2xl">{l.icon}</span>
                  <span className="text-sm font-medium text-indigo-900">{l.label}</span>
                  <span className="text-xs text-gray-400">{l.desc}</span>
                </button>
              );
            })}
          </div>
          <button onClick={reset} className="text-sm text-gray-400 hover:text-gray-600">
            ← 入力し直す
          </button>
        </div>
      )}

      {/* Geocoding step - location not found or multiple results */}
      {step === "geocoding" && (
        <div className="bg-white rounded-2xl shadow-sm border border-orange-200 p-6 space-y-4">
          {geoResults.length === 0 ? (
            <>
              <div className="flex items-start gap-3">
                <span className="text-2xl">⚠️</span>
                <div>
                  <h2 className="font-semibold text-orange-800">場所が見つかりませんでした</h2>
                  <p className="text-sm text-gray-500 mt-1">
                    「{locationInput || parsed?.location}」では地点を特定できませんでした。
                    <br />市区町村名や都道府県名で入力してみてください。
                  </p>
                </div>
              </div>
              <div>
                <p className="text-xs font-medium text-gray-500 mb-2">人気の目的地から選ぶ：</p>
                <div className="flex flex-wrap gap-2">
                  {POPULAR_DESTINATIONS.map((dest) => (
                    <button
                      key={dest}
                      onClick={() => geocodeAndFetchWeather(parsed!, pendingActivityType ?? parsed!.activityType, dest)}
                      className="px-3 py-1 rounded-full text-sm bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 transition-colors"
                    >
                      {dest}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex gap-2">
                <input
                  className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  placeholder="場所を入力（例：東京、大阪、京都）"
                  value={locationInput}
                  onChange={(e) => setLocationInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && locationInput.trim()) {
                      geocodeAndFetchWeather(parsed!, pendingActivityType ?? parsed!.activityType, locationInput.trim());
                    }
                  }}
                />
                <button
                  onClick={() => {
                    if (locationInput.trim()) {
                      geocodeAndFetchWeather(parsed!, pendingActivityType ?? parsed!.activityType, locationInput.trim());
                    }
                  }}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  検索
                </button>
              </div>
              <button onClick={reset} className="text-sm text-gray-400 hover:text-gray-600">
                ← 入力し直す
              </button>
            </>
          ) : (
            <>
              <div className="flex items-start gap-3">
                <span className="text-2xl">📍</span>
                <div>
                  <h2 className="font-semibold text-gray-800">場所を確認してください</h2>
                  <p className="text-sm text-gray-500 mt-1">複数の候補が見つかりました。どちらですか？</p>
                </div>
              </div>
              <div className="space-y-2">
                {geoResults.map((geo, i) => {
                  const displayName = geo.local_names?.ja ?? geo.name;
                  const region = [geo.state, geo.country].filter(Boolean).join(", ");
                  return (
                    <button
                      key={i}
                      onClick={() => fetchWeather(parsed!, pendingActivityType ?? parsed!.activityType, geo)}
                      className="w-full text-left px-4 py-3 rounded-xl border border-indigo-200 hover:border-indigo-500 hover:bg-indigo-50 transition-all"
                    >
                      <span className="font-medium text-indigo-900">{displayName}</span>
                      <span className="text-xs text-gray-400 ml-2">{region}</span>
                    </button>
                  );
                })}
              </div>
              <button onClick={reset} className="text-sm text-gray-400 hover:text-gray-600">
                ← 入力し直す
              </button>
            </>
          )}
        </div>
      )}

      {/* Error state */}
      {step === "error" && (
        <div className="bg-white rounded-2xl shadow-sm border border-red-200 p-6 space-y-4">
          <div className="flex items-start gap-3">
            <span className="text-2xl">😓</span>
            <div>
              <h2 className="font-semibold text-red-700">確認が必要です</h2>
              <p className="text-sm text-gray-600 mt-1">{error}</p>
            </div>
          </div>
          <button
            onClick={reset}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 rounded-xl transition-colors"
          >
            入力し直す
          </button>
        </div>
      )}

      {/* Result */}
      {step === "result" && result && (
        <div className="space-y-4">
          {/* Summary card */}
          <div className={`rounded-2xl p-6 border-2 ${
            result.judgment.level === "great" ? "bg-emerald-50 border-emerald-200" :
            result.judgment.level === "good" ? "bg-blue-50 border-blue-200" :
            result.judgment.level === "caution" ? "bg-amber-50 border-amber-200" :
            "bg-red-50 border-red-200"
          }`}>
            <div className="flex items-center justify-between mb-3">
              <JudgmentBadge level={result.judgment.level} />
              <WeatherIcon weatherId={result.forecast.weather[0]?.id ?? 800} size={36} />
            </div>
            <h2 className={`text-xl font-bold mb-1 ${
              result.judgment.level === "great" ? "text-emerald-800" :
              result.judgment.level === "good" ? "text-blue-800" :
              result.judgment.level === "caution" ? "text-amber-800" :
              "text-red-800"
            }`}>
              {result.judgment.title}
            </h2>
            <p className="text-sm text-gray-600">{result.judgment.message}</p>
          </div>

          {/* Trip details */}
          <div className="bg-white rounded-2xl shadow-sm border border-indigo-100 p-5 space-y-3">
            <h3 className="text-sm font-semibold text-indigo-900">旅行プランの概要</h3>
            <div className="grid grid-cols-2 gap-3">
              <InfoItem icon="📅" label="日付" value={result.parsed.dateText ?? "-"} />
              <InfoItem
                icon="📍"
                label="場所"
                value={result.geo.local_names?.ja ?? result.geo.name}
              />
              <InfoItem
                icon={result.activityType === "outdoor" ? "🏕️" : result.activityType === "indoor" ? "🏛️" : "🗺️"}
                label="活動タイプ"
                value={
                  result.activityType === "outdoor" ? "屋外メイン" :
                  result.activityType === "indoor" ? "屋内メイン" : "屋内外ミックス"
                }
              />
              <InfoItem
                icon="🌡️"
                label="予想気温"
                value={`${result.forecast.main.temp.toFixed(0)}°C（体感 ${result.forecast.main.feels_like.toFixed(0)}°C）`}
              />
            </div>
            {(result.parsed.outdoorActivities.length > 0 || result.parsed.indoorActivities.length > 0) && (
              <div className="flex flex-wrap gap-1 pt-1">
                {result.parsed.outdoorActivities.map((a) => (
                  <span key={a} className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">🏕️ {a}</span>
                ))}
                {result.parsed.indoorActivities.map((a) => (
                  <span key={a} className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded-full">🏛️ {a}</span>
                ))}
              </div>
            )}
          </div>

          {/* Weather detail */}
          <div className="bg-white rounded-2xl shadow-sm border border-indigo-100 p-5 space-y-3">
            <h3 className="text-sm font-semibold text-indigo-900">当日の天気予報</h3>
            <div className="flex items-center gap-4">
              <WeatherIcon weatherId={result.forecast.weather[0]?.id ?? 800} size={48} />
              <div>
                <p className="font-semibold text-gray-800 capitalize">
                  {result.forecast.weather[0]?.description ?? "不明"}
                </p>
                <div className="flex gap-3 text-sm text-gray-500 mt-1">
                  <span>💧 {Math.round((result.forecast.pop ?? 0) * 100)}%</span>
                  <span>💨 {result.forecast.wind.speed.toFixed(1)} m/s</span>
                  <span>💦 {result.forecast.main.humidity}%</span>
                </div>
              </div>
            </div>

            {result.judgment.issues.length > 0 && (
              <div className="space-y-1">
                {result.judgment.issues.map((issue, i) => (
                  <div key={i} className="flex items-start gap-2 text-sm text-amber-700 bg-amber-50 rounded-lg px-3 py-2">
                    <span className="mt-0.5">⚠️</span>
                    <span>{issue}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Alternative suggestions */}
          {result.judgment.suggestions.length > 0 && (
            <div className="bg-white rounded-2xl shadow-sm border border-violet-100 p-5 space-y-3">
              <h3 className="text-sm font-semibold text-violet-900">
                天気に合わせた代替プランの提案
              </h3>
              <p className="text-xs text-gray-500">
                {result.geo.local_names?.ja ?? result.geo.name} 周辺でこんな楽しみ方はいかがでしょう？
              </p>
              <div className="grid grid-cols-2 gap-2">
                {result.judgment.suggestions.map((s, i) => (
                  <div key={i} className="bg-violet-50 rounded-xl p-3 border border-violet-100">
                    <p className="text-sm font-medium text-violet-800">{s.category}</p>
                    <p className="text-xs text-gray-500 mt-0.5">{s.examples}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={reset}
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 rounded-xl transition-colors"
          >
            別のプランを確認する
          </button>
        </div>
      )}
    </div>
  );
}

function InfoItem({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <div className="bg-indigo-50/50 rounded-xl p-3">
      <p className="text-xs text-indigo-400 mb-0.5">{icon} {label}</p>
      <p className="text-sm font-medium text-indigo-900 leading-snug">{value}</p>
    </div>
  );
}
