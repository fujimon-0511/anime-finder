// 画面に表示する日本語ラベルをまとめたファイルです。
// AniList の API は英語の値を返すので、ここで日本語に置き換えます。

/** AniList のジャンル（英語）→ 日本語表示 */
export const GENRE_LABELS: Record<string, string> = {
  Action: "アクション",
  Adventure: "冒険",
  Comedy: "コメディ",
  Drama: "ドラマ",
  Ecchi: "お色気",
  Fantasy: "ファンタジー",
  Horror: "ホラー",
  "Mahou Shoujo": "魔法少女",
  Mecha: "ロボット",
  Music: "音楽",
  Mystery: "ミステリー",
  Psychological: "心理・サスペンス",
  Romance: "恋愛",
  "Sci-Fi": "SF",
  "Slice of Life": "日常",
  Sports: "スポーツ",
  Supernatural: "超常・オカルト",
  Thriller: "スリラー",
};

/** 検索画面で選べるジャンル（成人向けジャンルは除外） */
export const SEARCHABLE_GENRES = Object.keys(GENRE_LABELS);

/** よく使うタグ（英語）→ 日本語表示。診断やタグ表示で使います。 */
export const TAG_LABELS: Record<string, string> = {
  School: "学園",
  Isekai: "異世界",
  Historical: "歴史・時代もの",
  Office: "お仕事・職場",
  Work: "お仕事",
  Tragedy: "悲劇",
  Iyashikei: "癒やし",
  "Super Power": "超能力",
  Survival: "サバイバル",
  Space: "宇宙",
  Food: "グルメ",
  Medicine: "医療",
  Military: "軍隊・戦争",
  Detective: "探偵",
  "Coming of Age": "青春・成長",
  Revenge: "復讐",
  Magic: "魔法",
  "Martial Arts": "格闘技",
  Samurai: "侍",
  Idol: "アイドル",
  Delinquents: "不良",
  Josei: "女性向け",
  Seinen: "青年向け",
  Shounen: "少年向け",
  Shoujo: "少女向け",
  "Post-Apocalyptic": "終末世界",
  Dystopian: "ディストピア",
  "Time Manipulation": "タイムリープ",
  Baseball: "野球",
  Basketball: "バスケ",
  Football: "サッカー",
  Boxing: "ボクシング",
  "Family Life": "家族",
  "Cute Girls Doing Cute Things": "かわいい日常",
  "Primarily Adult Cast": "大人が主役",
  "Male Protagonist": "男性主人公",
  "Female Protagonist": "女性主人公",
  Rural: "田舎",
  Urban: "都会",
  Episodic: "1話完結",
  Band: "バンド",
  Robots: "ロボット",
  "Real Robot": "リアルロボット",
  "Super Robot": "スーパーロボット",
  Vampire: "吸血鬼",
  Zombie: "ゾンビ",
  Ensemble: "群像劇",
  "Video Games": "ゲーム",
  Cooking: "料理",
};

/** 放送状況 */
export const STATUS_LABELS: Record<string, string> = {
  RELEASING: "放送中",
  FINISHED: "放送終了",
  NOT_YET_RELEASED: "放送予定",
  HIATUS: "休止中",
  CANCELLED: "中止",
};

/** 形式（TVアニメ・劇場版など） */
export const FORMAT_LABELS: Record<string, string> = {
  TV: "TVアニメ",
  TV_SHORT: "ショートアニメ",
  MOVIE: "劇場版",
  OVA: "OVA",
  ONA: "Web配信",
  SPECIAL: "特番・スペシャル",
};

/** 放送クール（季節） */
export const SEASON_LABELS: Record<string, string> = {
  WINTER: "冬（1〜3月）",
  SPRING: "春（4〜6月）",
  SUMMER: "夏（7〜9月）",
  FALL: "秋（10〜12月）",
};

/** 原作の種類 */
export const SOURCE_LABELS: Record<string, string> = {
  ORIGINAL: "オリジナル",
  MANGA: "漫画",
  LIGHT_NOVEL: "ライトノベル",
  NOVEL: "小説",
  WEB_NOVEL: "Web小説",
  VISUAL_NOVEL: "ノベルゲーム",
  VIDEO_GAME: "ゲーム",
  GAME: "ゲーム",
  WEB_MANGA: "Web漫画",
  DOUJINSHI: "同人誌",
  ANIME: "アニメ",
  MULTIMEDIA_PROJECT: "メディアミックス",
  PICTURE_BOOK: "絵本",
  COMIC: "コミック",
  LIVE_ACTION: "実写作品",
  OTHER: "その他",
};

/** スタッフの役割（よく出るものだけ日本語に。上から順に判定します） */
const STAFF_ROLE_LABELS: [RegExp, string][] = [
  [/^Original Creator|^Original Story/i, "原作"],
  [/^Chief Director/i, "総監督"],
  [/^Director\b/i, "監督"],
  [/^Series Composition/i, "シリーズ構成"],
  [/^Original Character Design/i, "原作キャラクターデザイン"],
  [/^Character Design/i, "キャラクターデザイン"],
  [/^Chief Animation Director/i, "総作画監督"],
  [/^Music\b/i, "音楽"],
  [/^Art Director/i, "美術監督"],
  [/^Sound Director/i, "音響監督"],
];

/** 並び順 */
export const SORT_OPTIONS: { value: string; label: string }[] = [
  { value: "POPULARITY_DESC", label: "人気順" },
  { value: "SCORE_DESC", label: "評価が高い順" },
  { value: "TRENDING_DESC", label: "いま話題順" },
  { value: "START_DATE_DESC", label: "新しい順" },
  { value: "START_DATE", label: "古い順" },
];

export const genreLabel = (g: string) => GENRE_LABELS[g] ?? g;
export const tagLabel = (t: string) => TAG_LABELS[t] ?? t;
export const statusLabel = (s: string | null | undefined) =>
  s ? (STATUS_LABELS[s] ?? s) : "不明";
export const formatLabel = (f: string | null | undefined) => (f ? (FORMAT_LABELS[f] ?? f) : "不明");
export const seasonLabel = (s: string | null | undefined) => (s ? (SEASON_LABELS[s] ?? s) : "");
/** 「春」「秋」のような短い季節名 */
export const seasonShort = (s: string | null | undefined) => seasonLabel(s).replace(/（.*）/, "");
export const sourceLabel = (s: string | null | undefined) => (s ? (SOURCE_LABELS[s] ?? s) : "不明");

/** スタッフの役割を日本語に。ここで扱わない役割は null（表示しない） */
export function staffRoleLabel(role: string): string | null {
  for (const [re, label] of STAFF_ROLE_LABELS) if (re.test(role)) return label;
  return null;
}

/** キャラクターの立ち位置 */
export function characterRoleLabel(role: string): string {
  return ({ MAIN: "メイン", SUPPORTING: "サブ", BACKGROUND: "その他" } as Record<string, string>)[role] ?? role;
}

/** 日付から、その時期の放送クール（年と季節）を求めます */
export function seasonOf(date: Date): { season: string; year: number } {
  const m = date.getMonth() + 1;
  const season = m <= 3 ? "WINTER" : m <= 6 ? "SPRING" : m <= 9 ? "SUMMER" : "FALL";
  return { season, year: date.getFullYear() };
}
