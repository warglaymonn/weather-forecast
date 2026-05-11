export type ActivityType = "outdoor" | "indoor" | "mixed" | "unknown";

export interface ParsedPlan {
  date: string | null;
  dateText: string | null;
  location: string | null;
  activityType: ActivityType;
  outdoorActivities: string[];
  indoorActivities: string[];
  withinFiveDays: boolean;
  isPast: boolean;
  daysUntil: number | null;
}

const OUTDOOR_KEYWORDS = [
  "登山", "ハイキング", "トレッキング", "海", "ビーチ", "砂浜",
  "公園", "BBQ", "バーベキュー", "花見", "散歩", "サイクリング",
  "アウトドア", "キャンプ", "ピクニック", "動物園", "神社", "お寺",
  "寺院", "城", "お城", "庭園", "自然", "マラソン", "川", "湖",
  "滝", "海水浴", "サーフィン", "スキー", "スノボ", "スノーボード",
  "街歩き", "散策", "市場", "朝市", "祭り", "まつり",
  "花火", "イルミネーション", "夜景", "展望台", "遺跡", "世界遺産",
  "遊園地", "テーマパーク", "フェス", "フェスティバル", "外",
  "観光地", "名所", "古墳", "滝", "渓谷", "棚田", "田んぼ",
];

const INDOOR_KEYWORDS = [
  "美術館", "博物館", "映画", "シネマ", "ショッピング", "ショッピングモール",
  "デパート", "百貨店", "レストラン", "カフェ", "ホテル", "室内", "屋内",
  "スパ", "温泉", "銭湯", "サウナ", "ゲームセンター", "カラオケ",
  "ボウリング", "アクアリウム", "プラネタリウム", "劇場",
  "コンサートホール", "科学館", "図書館", "アーケード", "商店街",
  "脱出ゲーム", "居酒屋", "焼肉", "ラーメン", "寿司", "すし",
  "そば", "うどん", "水族館", "博覧会", "展覧会", "展示",
  "インドア", "グルメ", "食べ歩き",
];

export function parseTravelPlan(text: string): ParsedPlan {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const date = extractDate(text, today);
  const location = extractLocation(text);
  const { activityType, outdoor, indoor } = classifyActivities(text);

  let daysUntil: number | null = null;
  let withinFiveDays = false;
  let isPast = false;

  if (date) {
    const target = new Date(date);
    target.setHours(0, 0, 0, 0);
    const diff = Math.floor((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    daysUntil = diff;
    isPast = diff < 0;
    withinFiveDays = diff >= 0 && diff <= 5;
  }

  const dateStr = date
    ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
    : null;

  return {
    date: dateStr,
    dateText: date ? formatDateJa(date) : null,
    location,
    activityType,
    outdoorActivities: outdoor,
    indoorActivities: indoor,
    withinFiveDays,
    isPast,
    daysUntil,
  };
}

function extractDate(text: string, today: Date): Date | null {
  const currentYear = today.getFullYear();

  // XXXX年X月X日
  const fullMatch = text.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
  if (fullMatch) {
    const d = new Date(
      parseInt(fullMatch[1]),
      parseInt(fullMatch[2]) - 1,
      parseInt(fullMatch[3])
    );
    if (!isNaN(d.getTime())) return d;
  }

  // X月X日
  const mdMatch = text.match(/(\d{1,2})月(\d{1,2})日/);
  if (mdMatch) {
    const month = parseInt(mdMatch[1]);
    const day = parseInt(mdMatch[2]);
    let d = new Date(currentYear, month - 1, day);
    // Past date → assume next year
    if (d < today) d = new Date(currentYear + 1, month - 1, day);
    return d;
  }

  // Relative expressions
  const relativeMap: Record<string, number> = {
    今日: 0, 本日: 0,
    明日: 1,
    明後日: 2,
    来週: 7,
  };
  for (const [kw, offset] of Object.entries(relativeMap)) {
    if (text.includes(kw)) {
      const d = new Date(today);
      d.setDate(d.getDate() + offset);
      return d;
    }
  }

  // X/X format
  const slashMatch = text.match(/(\d{1,2})\/(\d{1,2})/);
  if (slashMatch) {
    const month = parseInt(slashMatch[1]);
    const day = parseInt(slashMatch[2]);
    let d = new Date(currentYear, month - 1, day);
    if (d < today) d = new Date(currentYear + 1, month - 1, day);
    return d;
  }

  return null;
}

function extractLocation(text: string): string | null {
  // Strip date/time expressions so they don't bleed into location capture
  const clean = text
    .replace(/\d{4}年\d{1,2}月\d{1,2}日/g, "")
    .replace(/\d{1,2}月\d{1,2}日/g, "")
    .replace(/\d{1,2}\/\d{1,2}/g, "")
    .replace(/今日|本日|明日|明後日|来週|今週/g, "")
    .replace(/(?:月曜|火曜|水曜|木曜|金曜|土曜|日曜)(?:日)?/g, "");

  // Pattern: location immediately before travel verb (exclude digits from captured text)
  const travelPatterns = [
    /([^\d\s。、！？\n]{2,10}?)(?:に行き|へ行き|に旅行|へ旅行|に訪れ|を訪れ|に泊まり|に宿泊|を観光)/,
    /([^\d\s。、！？\n]{2,10}?)(?:旅行)/,
    /([^\d\s。、！？\n]{2,10}?)(?:に行く|へ行く)/,
  ];

  for (const pattern of travelPatterns) {
    const m = clean.match(pattern);
    if (m?.[1]) {
      // Strip leading hiragana particles (に, で, を, が, etc.) — place names start with kanji/katakana
      const loc = m[1].replace(/^[぀-ゟ\s]+/, "").trim();
      if (loc.length >= 2) return loc;
    }
  }

  // Geographic suffixes (also on cleaned text)
  const geoMatch = clean.match(
    /[^\s。、！？\n]*(?:都|道|府|県|市|区|町|村|島|山|川|湖|海|駅|城|神社|寺|公園)/
  );
  if (geoMatch?.[0]?.length >= 2) return geoMatch[0];

  return null;
}

function classifyActivities(text: string): {
  activityType: ActivityType;
  outdoor: string[];
  indoor: string[];
} {
  const outdoor = OUTDOOR_KEYWORDS.filter((kw) => text.includes(kw));
  const indoor = INDOOR_KEYWORDS.filter((kw) => text.includes(kw));

  let activityType: ActivityType;
  if (outdoor.length > 0 && indoor.length > 0) {
    activityType = "mixed";
  } else if (outdoor.length > 0) {
    activityType = "outdoor";
  } else if (indoor.length > 0) {
    activityType = "indoor";
  } else {
    activityType = "unknown";
  }

  return { activityType, outdoor, indoor };
}

function formatDateJa(date: Date): string {
  const weekDays = ["日", "月", "火", "水", "木", "金", "土"];
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日（${weekDays[date.getDay()]}）`;
}
