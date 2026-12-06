// 検索ページの URL（?q=...&genres=... など）を、AniList の検索条件に変換する処理です。
// URL に条件が入っているので、検索結果のページをそのままブックマーク・共有できます。

import type { SearchVariables } from "./anilist";
import { fromBound, toBound, toInt } from "./dates";
import { FORMAT_LABELS, SEARCHABLE_GENRES, SEASON_LABELS, SORT_OPTIONS, STATUS_LABELS } from "./labels";

export type RawParams = Record<string, string | string[] | undefined>;

/** 検索フォームの状態（すべて文字列で持つ） */
export type SearchForm = {
  q: string;
  genres: string[];
  formats: string[];
  status: string;
  /** 放送クール：年と季節 */
  seasonYear: string;
  season: string;
  /** 制作会社の名前 */
  studio: string;
  dateField: "start" | "end";
  fromY: string;
  fromM: string;
  fromD: string;
  toY: string;
  toM: string;
  toD: string;
  sort: string;
  page: number;
};

export const EMPTY_FORM: SearchForm = {
  q: "",
  genres: [],
  formats: [],
  status: "",
  seasonYear: "",
  season: "",
  studio: "",
  dateField: "start",
  fromY: "",
  fromM: "",
  fromD: "",
  toY: "",
  toM: "",
  toD: "",
  sort: "",
  page: 1,
};

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function parseSearchParams(p: RawParams): SearchForm {
  const list = (v: string | string[] | undefined, allowed: string[]) =>
    [...new Set(first(v).split(",").filter((x) => allowed.includes(x)))];
  const status = first(p.status);
  const season = first(p.season);
  const sort = first(p.sort);
  return {
    q: first(p.q).trim().slice(0, 100),
    genres: list(p.genres, SEARCHABLE_GENRES),
    formats: list(p.formats, Object.keys(FORMAT_LABELS)),
    status: status in STATUS_LABELS ? status : "",
    seasonYear: digits(first(p.seasonYear), 4),
    season: season in SEASON_LABELS ? season : "",
    studio: first(p.studio).trim().slice(0, 60),
    dateField: first(p.dateField) === "end" ? "end" : "start",
    fromY: digits(first(p.fromY), 4),
    fromM: digits(first(p.fromM), 2),
    fromD: digits(first(p.fromD), 2),
    toY: digits(first(p.toY), 4),
    toM: digits(first(p.toM), 2),
    toD: digits(first(p.toD), 2),
    sort: SORT_OPTIONS.some((o) => o.value === sort) ? sort : "",
    page: Math.min(Math.max(toInt(first(p.page)) ?? 1, 1), 200),
  };
}

function digits(v: string, max: number): string {
  return /^\d+$/.test(v) ? v.slice(0, max) : "";
}

/** 作品を検索する条件が入っているか（制作会社だけの場合は、制作会社の候補だけを表示します） */
export function hasWorkCondition(f: SearchForm): boolean {
  return Boolean(
    f.q || f.genres.length || f.formats.length || f.status || f.seasonYear || f.season || f.fromY || f.toY || f.sort,
  );
}

/** 何か条件が入っているか（何もなければ検索しない） */
export function hasAnyCondition(f: SearchForm): boolean {
  return hasWorkCondition(f) || Boolean(f.studio);
}

/** フォームの状態 → AniList の検索条件 */
export function toSearchVariables(f: SearchForm): SearchVariables {
  const from = fromBound(toInt(f.fromY), toInt(f.fromM), toInt(f.fromD));
  const to = toBound(toInt(f.toY), toInt(f.toM), toInt(f.toD));
  const vars: SearchVariables = {
    search: f.q || null,
    genre_in: f.genres.length ? f.genres : null,
    format_in: f.formats.length ? f.formats : null,
    status: f.status || null,
    season: f.season || null,
    // 季節だけ選んで年が空のときは、季節の指定は使いません（AniList は年とセットで指定する必要があるため）
    seasonYear: toInt(f.seasonYear),
    page: f.page,
    perPage: 24,
  };
  if (vars.season && !vars.seasonYear) vars.season = null;
  if (f.dateField === "end") {
    vars.endDate_greater = from;
    vars.endDate_lesser = to;
  } else {
    vars.startDate_greater = from;
    vars.startDate_lesser = to;
  }
  // キーワードがあるときは「キーワードに近い順」を優先
  vars.sort = f.sort ? [f.sort] : f.q ? ["SEARCH_MATCH"] : ["POPULARITY_DESC"];
  return vars;
}

/** フォームの状態 → URL のクエリ文字列（空の項目は省く） */
export function toQueryString(f: Partial<SearchForm>): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) {
    if (k === "page" && v === 1) continue;
    if (k === "dateField" && v === "start") continue;
    if (Array.isArray(v)) {
      if (v.length) p.set(k, v.join(","));
    } else if (v !== "" && v !== undefined && v !== null) {
      p.set(k, String(v));
    }
  }
  return p.toString();
}
