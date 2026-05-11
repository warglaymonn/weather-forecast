"use client";

import { useMemo } from "react";

export type WeatherType =
  | "sunny"
  | "cloudy"
  | "rainy"
  | "thunderstorm"
  | "snowy"
  | "default";

export function getWeatherType(iconCode: string): WeatherType {
  const code = iconCode.slice(0, 2);
  const map: Record<string, WeatherType> = {
    "01": "sunny",
    "02": "sunny",
    "03": "cloudy",
    "04": "cloudy",
    "09": "rainy",
    "10": "rainy",
    "11": "thunderstorm",
    "13": "snowy",
    "50": "cloudy",
  };
  return map[code] ?? "default";
}

const gradients: Record<WeatherType, string> = {
  sunny: "from-amber-300 via-sky-300 to-blue-400",
  cloudy: "from-slate-400 via-gray-300 to-slate-500",
  rainy: "from-slate-700 via-slate-600 to-slate-800",
  thunderstorm: "from-gray-900 via-slate-800 to-indigo-950",
  snowy: "from-slate-200 via-blue-100 to-slate-300",
  default: "from-sky-400 via-blue-500 to-indigo-600",
};

interface CloudProps {
  top: number;
  size: number;
  duration: number;
  delay: number;
  opacity: number;
  dark?: boolean;
}

function Cloud({ top, size, duration, delay, opacity, dark }: CloudProps) {
  const color = dark ? "bg-gray-600" : "bg-white";
  const color2 = dark ? "bg-gray-500" : "bg-white";
  return (
    <div
      className="absolute weather-cloud"
      style={{
        top: `${top}%`,
        animationDuration: `${duration}s`,
        animationDelay: `${delay}s`,
        opacity,
      }}
    >
      <div className={`relative ${color} rounded-full`} style={{ width: size, height: size * 0.55 }}>
        <div
          className={`absolute ${color} rounded-full`}
          style={{ width: size * 0.6, height: size * 0.6, top: -size * 0.22, left: size * 0.12 }}
        />
        <div
          className={`absolute ${color2} rounded-full`}
          style={{ width: size * 0.42, height: size * 0.42, top: -size * 0.1, left: size * 0.42 }}
        />
      </div>
    </div>
  );
}

export default function WeatherBackground({ iconCode }: { iconCode: string | null }) {
  const weatherType: WeatherType = iconCode ? getWeatherType(iconCode) : "default";

  const rainDrops = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        id: i,
        left: Math.random() * 105 - 5,
        delay: Math.random() * 1.5,
        duration: 0.45 + Math.random() * 0.35,
        opacity: 0.35 + Math.random() * 0.45,
        height: 14 + Math.random() * 12,
      })),
    []
  );

  const snowflakes = useMemo(
    () =>
      Array.from({ length: 45 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 6,
        duration: 4 + Math.random() * 5,
        size: 5 + Math.random() * 9,
      })),
    []
  );

  const clouds = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => ({
        id: i,
        top: 3 + Math.random() * 45,
        size: 90 + Math.random() * 130,
        duration: 22 + Math.random() * 28,
        delay: -(Math.random() * 50),
        opacity: 0.65 + Math.random() * 0.35,
      })),
    []
  );

  const isRainy = weatherType === "rainy" || weatherType === "thunderstorm";

  return (
    <div
      className={`fixed inset-0 bg-gradient-to-br ${gradients[weatherType]} -z-10 overflow-hidden transition-all duration-1000`}
    >
      {/* ☀️ 晴れ */}
      {weatherType === "sunny" && (
        <>
          <div className="absolute top-10 right-16 weather-sun" style={{ width: 130, height: 130 }}>
            <div className="w-full h-full rounded-full bg-yellow-300 weather-sun-core" />
            {/* 光線: left/top で太陽中心に固定し transformOrigin で回転 */}
            <div className="absolute inset-0 weather-sun-rays" style={{ overflow: "visible" }}>
              {Array.from({ length: 12 }, (_, i) => (
                <div
                  key={i}
                  className="absolute bg-yellow-200/80 rounded-full"
                  style={{
                    width: 4,
                    height: 26,
                    // 太陽の中心(65,65)から光線の外端(98px)分だけ上に配置
                    left: "calc(50% - 2px)",   // 水平中央
                    top: "calc(50% - 98px)",   // 外端が中心から98px上
                    transformOrigin: "2px 98px", // 98px下 = 太陽の中心
                    transform: `rotate(${i * 30}deg)`,
                  }}
                />
              ))}
            </div>
          </div>
          {/* 光の筋 */}
          <div className="absolute top-0 right-20 w-1 h-full bg-yellow-100/20 rotate-12 blur-sm" />
          <div className="absolute top-0 right-36 w-0.5 h-full bg-yellow-100/10 rotate-6 blur-sm" />
        </>
      )}

      {/* ☁️ 曇り */}
      {weatherType === "cloudy" && (
        <>
          {clouds.map((c) => (
            <Cloud key={c.id} {...c} />
          ))}
        </>
      )}

      {/* 🌧️ 雨・雷雨 */}
      {isRainy && (
        <>
          {/* 暗い雲 */}
          {clouds.slice(0, 5).map((c) => (
            <Cloud key={c.id} {...c} top={Math.min(c.top, 20)} dark />
          ))}
          {/* 雨粒 */}
          {rainDrops.map((drop) => (
            <div
              key={drop.id}
              className="absolute weather-rain bg-blue-200/70 rounded-full"
              style={{
                left: `${drop.left}%`,
                width: 1.5,
                height: drop.height,
                animationDelay: `${drop.delay}s`,
                animationDuration: `${drop.duration}s`,
              }}
            />
          ))}
          {/* 雷 */}
          {weatherType === "thunderstorm" && (
            <div className="absolute inset-0 weather-lightning pointer-events-none" />
          )}
        </>
      )}

      {/* ❄️ 雪 */}
      {weatherType === "snowy" && (
        <>
          {clouds.slice(0, 3).map((c) => (
            <Cloud key={c.id} {...c} top={Math.min(c.top, 15)} opacity={0.5} />
          ))}
          {snowflakes.map((flake) => (
            <div
              key={flake.id}
              className="absolute weather-snow bg-white rounded-full"
              style={{
                left: `${flake.left}%`,
                width: flake.size,
                height: flake.size,
                animationDelay: `${flake.delay}s`,
                animationDuration: `${flake.duration}s`,
              }}
            />
          ))}
        </>
      )}
    </div>
  );
}
