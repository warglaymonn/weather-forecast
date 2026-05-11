"use client";

import { useState, useCallback } from "react";
import { format, addDays, isSameDay, startOfDay } from "date-fns";
import { ja } from "date-fns/locale";
import { DayPicker } from "react-day-picker";
import type {
  GeoResult,
  ForecastItem,
  WeatherApiResponse,
  DayWeatherData,
} from "@/types/weather";
import WeatherBackground from "@/components/WeatherBackground";

function getWeatherEmoji(iconCode: string): string {
  const code = iconCode.slice(0, 2);
  const map: Record<string, string> = {
    "01": "☀️",
    "02": "🌤️",
    "03": "⛅",
    "04": "☁️",
    "09": "🌧️",
    "10": "🌦️",
    "11": "⛈️",
    "13": "❄️",
    "50": "🌫️",
  };
  return map[code] ?? "🌡️";
}

function aggregateDayData(items: ForecastItem[]): DayWeatherData | null {
  if (items.length === 0) return null;

  const temps = items.map((i) => i.main.temp);
  const maxPop = Math.max(...items.map((i) => i.pop));
  const avgHumidity = Math.round(
    items.reduce((s, i) => s + i.main.humidity, 0) / items.length
  );
  const maxTemp = Math.max(...temps);
  const minTemp = Math.min(...temps);

  const noonItem =
    items.find((i) => i.dt_txt.includes("12:00:00")) ??
    items[Math.floor(items.length / 2)];

  return {
    maxTemp: Math.round(maxTemp),
    minTemp: Math.round(minTemp),
    humidity: avgHumidity,
    pop: Math.round(maxPop * 100),
    weather: noonItem.weather[0],
    hourly: items,
  };
}

export default function WeatherApp() {
  const [searchQuery, setSearchQuery] = useState("");
  const [geoResults, setGeoResults] = useState<GeoResult[]>([]);
  const [weatherData, setWeatherData] = useState<WeatherApiResponse | null>(
    null
  );
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);

  const today = startOfDay(new Date());
  const maxDate = addDays(today, 4);

  const fetchWeather = useCallback(
    async (lat: number, lon: number) => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/weather?lat=${lat}&lon=${lon}`);
        const data: WeatherApiResponse = await res.json();
        if (data.error) {
          setError(data.error);
        } else {
          setWeatherData(data);
          setSelectedDate(today);
        }
      } catch {
        setError("天気データの取得に失敗しました。");
      } finally {
        setLoading(false);
      }
    },
    [today]
  );

  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    setSearchLoading(true);
    setGeoResults([]);
    setShowResults(false);
    try {
      const res = await fetch(
        `/api/geocode?q=${encodeURIComponent(searchQuery)}`
      );
      const data = await res.json();
      if (data.error) {
        setError(data.error);
      } else if (Array.isArray(data) && data.length === 0) {
        setError("場所が見つかりませんでした。別のキーワードでお試しください。");
      } else {
        setGeoResults(data as GeoResult[]);
        setShowResults(true);
        setError(null);
      }
    } catch {
      setError("場所の検索に失敗しました。");
    } finally {
      setSearchLoading(false);
    }
  };

  const handleSelectLocation = (geo: GeoResult) => {
    setShowResults(false);
    setSearchQuery(geo.local_names?.ja ?? geo.name);
    fetchWeather(geo.lat, geo.lon);
  };

  const handleCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError("このブラウザは位置情報をサポートしていません。");
      return;
    }
    setLoading(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setSearchQuery("現在地");
        fetchWeather(position.coords.latitude, position.coords.longitude);
      },
      () => {
        setError(
          "位置情報の取得に失敗しました。ブラウザの設定を確認してください。"
        );
        setLoading(false);
      }
    );
  };

  const getSelectedDayData = (): DayWeatherData | null => {
    if (!weatherData) return null;

    const isSelectedToday = isSameDay(selectedDate, today);

    const dayForecasts = weatherData.forecast.list.filter((item) => {
      const itemDate = new Date(item.dt * 1000);
      return isSameDay(itemDate, selectedDate);
    });

    if (isSelectedToday && dayForecasts.length === 0) {
      const cur = weatherData.current;
      return {
        maxTemp: Math.round(cur.main.temp_max ?? cur.main.temp),
        minTemp: Math.round(cur.main.temp_min ?? cur.main.temp),
        humidity: cur.main.humidity,
        pop: 0,
        weather: cur.weather[0],
        hourly: [],
        currentTemp: Math.round(cur.main.temp),
      };
    }

    const aggregated = aggregateDayData(dayForecasts);
    if (!aggregated) return null;

    if (isSelectedToday) {
      return {
        ...aggregated,
        currentTemp: Math.round(weatherData.current.main.temp),
      };
    }
    return aggregated;
  };

  const dayData = getSelectedDayData();
  const bgIconCode = dayData?.weather.icon ?? null;

  return (
    <div className="min-h-screen p-4 md:p-8">
      <WeatherBackground iconCode={bgIconCode} />
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">🌤️ 天気予報アプリ</h1>
          <p className="text-blue-100">場所を選択して天気を確認しましょう</p>
        </div>

        {/* Search Section */}
        <div className="relative z-20 bg-white/20 backdrop-blur-md rounded-2xl p-6 mb-6 shadow-lg">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                placeholder="都市名を入力（例：東京、大阪、Tokyo）"
                className="w-full px-4 py-3 rounded-xl bg-white/90 text-gray-800 placeholder-gray-400 outline-none focus:ring-2 focus:ring-blue-300 shadow-sm"
              />
              {showResults && geoResults.length > 0 && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-xl z-50 overflow-hidden">
                  {geoResults.map((geo, i) => (
                    <button
                      key={i}
                      onClick={() => handleSelectLocation(geo)}
                      className="w-full px-4 py-3 text-left hover:bg-blue-50 text-gray-700 border-b border-gray-100 last:border-0 transition-colors"
                    >
                      <span className="font-medium">
                        {geo.local_names?.ja ?? geo.name}
                      </span>
                      <span className="text-gray-400 text-sm ml-2">
                        {geo.name}, {geo.country}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              onClick={handleSearch}
              disabled={searchLoading}
              className="px-6 py-3 bg-white text-blue-600 font-semibold rounded-xl hover:bg-blue-50 transition-colors shadow-sm disabled:opacity-60"
            >
              {searchLoading ? "検索中..." : "🔍 検索"}
            </button>
            <button
              onClick={handleCurrentLocation}
              className="px-6 py-3 bg-blue-700 text-white font-semibold rounded-xl hover:bg-blue-800 transition-colors shadow-sm"
            >
              📍 現在地
            </button>
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="bg-red-100 border border-red-300 text-red-700 rounded-xl p-4 mb-6">
            ⚠️ {error}
          </div>
        )}

        {/* Loading Spinner */}
        {loading && (
          <div className="text-center py-12">
            <div className="inline-block w-12 h-12 border-4 border-white border-t-transparent rounded-full animate-spin" />
            <p className="text-white mt-4">天気データを取得中...</p>
          </div>
        )}

        {/* Main Content */}
        {weatherData && !loading && (
          <div className="grid md:grid-cols-2 gap-6">
            {/* Calendar */}
            <div className="bg-white/20 backdrop-blur-md rounded-2xl p-6 shadow-lg">
              <h2 className="text-white font-semibold text-lg mb-4">
                📅 日付を選択
              </h2>
              <div className="bg-white rounded-xl p-4 shadow-sm flex justify-center">
                <DayPicker
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => date && setSelectedDate(date)}
                  disabled={[{ before: today }, { after: maxDate }]}
                  locale={ja}
                />
              </div>
              <p className="text-blue-100 text-sm mt-3 text-center">
                今日から4日後まで予報を表示できます
              </p>
            </div>

            {/* Weather Info */}
            <div className="space-y-4">
              {/* Location & Date */}
              <div className="bg-white/20 backdrop-blur-md rounded-2xl p-5 shadow-lg">
                <div className="flex items-center gap-3 text-white">
                  <span className="text-3xl">📍</span>
                  <div>
                    <h2 className="text-xl font-bold">
                      {weatherData.forecast.city.name}
                      {weatherData.forecast.city.country &&
                        `, ${weatherData.forecast.city.country}`}
                    </h2>
                    <p className="text-blue-100">
                      {format(selectedDate, "yyyy年M月d日（EEE）", {
                        locale: ja,
                      })}
                    </p>
                  </div>
                </div>
              </div>

              {dayData ? (
                <>
                  {/* Main Weather Card */}
                  <div className="bg-white/20 backdrop-blur-md rounded-2xl p-6 shadow-lg text-white">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-6xl mb-2">
                          {getWeatherEmoji(dayData.weather.icon)}
                        </div>
                        <p className="text-blue-100">
                          {dayData.weather.description}
                        </p>
                      </div>
                      <div className="text-right">
                        {dayData.currentTemp !== undefined ? (
                          <>
                            <div className="text-5xl font-bold">
                              {dayData.currentTemp}°C
                            </div>
                            <div className="text-blue-100 text-sm mt-1">
                              最高 {dayData.maxTemp}° / 最低 {dayData.minTemp}°
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="text-5xl font-bold">
                              {dayData.maxTemp}°C
                            </div>
                            <div className="text-blue-100 text-sm mt-1">
                              最低 {dayData.minTemp}°C
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Stats Grid */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-white/20 backdrop-blur-md rounded-2xl p-5 shadow-lg text-white text-center">
                      <div className="text-4xl mb-2">💧</div>
                      <div className="text-3xl font-bold">
                        {dayData.humidity}%
                      </div>
                      <div className="text-blue-100 text-sm mt-1">湿度</div>
                    </div>
                    <div className="bg-white/20 backdrop-blur-md rounded-2xl p-5 shadow-lg text-white text-center">
                      <div className="text-4xl mb-2">☔</div>
                      <div className="text-3xl font-bold">{dayData.pop}%</div>
                      <div className="text-blue-100 text-sm mt-1">
                        降水確率
                      </div>
                    </div>
                  </div>

                  {/* Hourly Breakdown */}
                  {dayData.hourly.length > 0 && (
                    <div className="bg-white/20 backdrop-blur-md rounded-2xl p-5 shadow-lg">
                      <h3 className="text-white font-semibold mb-3">
                        🕐 時間別予報
                      </h3>
                      <div className="flex gap-3 overflow-x-auto pb-2">
                        {dayData.hourly.map((item, i) => (
                          <div
                            key={i}
                            className="flex-shrink-0 text-center text-white bg-white/20 rounded-xl p-3 min-w-[70px]"
                          >
                            <div className="text-xs text-blue-100">
                              {format(new Date(item.dt * 1000), "H:mm")}
                            </div>
                            <div className="text-2xl my-1">
                              {getWeatherEmoji(item.weather[0].icon)}
                            </div>
                            <div className="font-semibold text-sm">
                              {Math.round(item.main.temp)}°
                            </div>
                            <div className="text-xs text-blue-200">
                              {Math.round(item.pop * 100)}%
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="bg-white/20 backdrop-blur-md rounded-2xl p-8 shadow-lg text-center text-white">
                  <div className="text-5xl mb-3">📊</div>
                  <p className="font-medium">選択した日付のデータがありません</p>
                  <p className="text-blue-100 text-sm mt-1">
                    今日から4日後まで表示可能です
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Initial / Empty State */}
        {!weatherData && !loading && (
          <div className="text-center py-20">
            <div className="text-8xl mb-6">🌍</div>
            <p className="text-white text-2xl font-semibold mb-2">
              場所を検索してください
            </p>
            <p className="text-blue-100">
              都市名を入力するか、「📍 現在地」ボタンを押してください
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
