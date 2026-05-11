import type { ActivityType } from "./textParser";

export type JudgmentLevel = "great" | "good" | "caution" | "difficult";

export interface WeatherJudgment {
  level: JudgmentLevel;
  title: string;
  message: string;
  issues: string[];
  suggestions: IndoorSuggestion[];
}

export interface IndoorSuggestion {
  category: string;
  examples: string;
}

export interface ForecastEntry {
  dt: number;
  main: { temp: number; feels_like: number; humidity: number };
  weather: Array<{ id: number; main: string; description: string }>;
  wind: { speed: number };
  pop: number;
  dt_txt: string;
}

export function findForecastForDate(
  forecastList: ForecastEntry[],
  targetDateStr: string
): ForecastEntry | null {
  const target = new Date(targetDateStr);
  const targetDate = `${target.getFullYear()}-${String(target.getMonth() + 1).padStart(2, "0")}-${String(target.getDate()).padStart(2, "0")}`;

  // Prefer noon entry, fallback to any entry on that day
  const dayEntries = forecastList.filter((e) => e.dt_txt.startsWith(targetDate));
  if (dayEntries.length === 0) return null;

  const noon = dayEntries.find((e) => e.dt_txt.includes("12:00:00"));
  return noon ?? dayEntries[Math.floor(dayEntries.length / 2)];
}

export function judgeWeather(
  entry: ForecastEntry,
  activityType: ActivityType
): WeatherJudgment {
  const issues: string[] = [];
  const { main, weather, wind, pop } = entry;
  const wid = weather[0]?.id ?? 800;
  const rainProb = Math.round((pop ?? 0) * 100);

  const isThunder = wid >= 200 && wid < 300;
  const isRain = wid >= 300 && wid < 600;
  const isSnow = wid >= 600 && wid < 700;
  const isClear = wid === 800;
  const isCloudy = wid > 800;

  if (activityType === "indoor") {
    // Indoor plans are resilient to weather
    if (isThunder) {
      issues.push("雷雨のため移動に注意が必要です");
      return build("caution", activityType, issues);
    }
    if (isRain) {
      issues.push("雨のため移動時に傘が必要です");
      return build("good", activityType, issues);
    }
    return build("great", activityType, issues);
  }

  let level: JudgmentLevel = "great";

  if (isThunder) {
    issues.push("雷雨・嵐のため屋外活動は非常に危険です");
    level = "difficult";
  } else if (isSnow) {
    issues.push(`降雪（${weather[0]?.description ?? "雪"}）のため路面が滑りやすい可能性があります`);
    level = "caution";
  } else if (isRain) {
    if (rainProb >= 70) {
      issues.push(`雨天（降水確率 ${rainProb}%）のため屋外活動に大きな支障があります`);
      level = "difficult";
    } else {
      issues.push(`雨の可能性（降水確率 ${rainProb}%）があります`);
      level = "caution";
    }
  } else if (rainProb >= 50) {
    issues.push(`降水確率が ${rainProb}% と高めです`);
    level = "caution";
  }

  if (wind.speed > 10) {
    issues.push(`強風注意（風速 ${wind.speed.toFixed(1)} m/s）`);
    if (level === "great") level = "caution";
  }

  if (main.temp >= 35) {
    issues.push(`猛暑日（${main.temp.toFixed(0)}°C）熱中症に注意してください`);
    if (level === "great") level = "caution";
  } else if (main.temp <= 0) {
    issues.push(`氷点下（${main.temp.toFixed(0)}°C）凍結・防寒対策が必要です`);
    if (level === "great") level = "caution";
  }

  if (isClear && issues.length === 0) {
    // Do nothing, great already
  } else if (isCloudy && issues.length === 0) {
    level = "good";
  }

  return build(level, activityType, issues);
}

function build(
  level: JudgmentLevel,
  activityType: ActivityType,
  issues: string[]
): WeatherJudgment {
  const isOutdoor = activityType === "outdoor" || activityType === "mixed";
  const needsSuggestions = isOutdoor && (level === "difficult" || level === "caution");

  const titles: Record<JudgmentLevel, string> = {
    great: "楽しめそうです！",
    good: "概ね楽しめます",
    caution: "注意しながら楽しめます",
    difficult: "プラン変更をおすすめします",
  };

  const messages: Record<JudgmentLevel, string> = {
    great: "天気は問題なし。プラン通り思い切り楽しんでください！",
    good: "おおむね良好です。念のため傘など準備しておきましょう。",
    caution: "天気に気をつける必要があります。対策をしっかりとりましょう。",
    difficult: "天気の影響でプランの実施が難しい可能性があります。屋内プランへの変更をご検討ください。",
  };

  return {
    level,
    title: titles[level],
    message: messages[level],
    issues,
    suggestions: needsSuggestions ? getIndoorSuggestions() : [],
  };
}

function getIndoorSuggestions(): IndoorSuggestion[] {
  return [
    { category: "美術館・博物館", examples: "地域の歴史や文化を楽しむ" },
    { category: "温泉・スパ", examples: "旅の疲れを癒しリフレッシュ" },
    { category: "グルメ巡り", examples: "地元名物のレストランやカフェ" },
    { category: "ショッピング", examples: "地元の商店街・ショッピングモール" },
    { category: "映画・エンタメ", examples: "映画館・カラオケ・ゲームセンター" },
    { category: "水族館・プラネタリウム", examples: "屋内で自然や宇宙を体感" },
  ];
}
