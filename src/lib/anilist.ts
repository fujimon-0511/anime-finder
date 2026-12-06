// AniList（無料の漫画・アニメデータベース）からアニメの情報を取得する処理です。
// API の説明: https://docs.anilist.co/
// この関数たちはサーバー側（Next.js のサーバー）で動きます。

const ENDPOINT = "https://graphql.anilist.co";

/** このサービスは日本のアニメだけを扱います（中国・韓国などの作品は除外） */
export const COUNTRY = "JP";

/**
 * 何も指定しないときに対象にする形式。
 * 特番（SPECIAL）とミュージックビデオ（MUSIC）は一覧が埋まってしまうので、
 * 形式で明示的に選んだときだけ表示します。
 */
export const DEFAULT_FORMATS = ["TV", "TV_SHORT", "MOVIE", "OVA", "ONA"];

export type MediaTag = { name: string; rank: number; isMediaSpoiler: boolean };
export type ExternalLink = { site: string; url: string; type: string | null; language: string | null };
export type FuzzyDateValue = { year: number | null; month: number | null; day: number | null };
export type Studio = { id: number; name: string; isAnimationStudio: boolean };

export type AnimeSummary = {
  id: number;
  title: { native: string | null; romaji: string | null; english: string | null };
  coverImage: { large: string | null; color: string | null };
  format: string | null;
  status: string | null;
  season: string | null;
  seasonYear: number | null;
  startDate: FuzzyDateValue;
  endDate: FuzzyDateValue;
  genres: string[];
  averageScore: number | null;
  popularity: number | null;
  episodes: number | null;
  duration: number | null;
  countryOfOrigin: string | null;
};

export type CharacterEdge = {
  role: string;
  node: { id: number; name: { native: string | null; full: string | null }; image: { medium: string | null } };
  voiceActors: { id: number; name: { native: string | null; full: string | null } }[];
};

export type StaffEdge = { role: string; node: { id: number; name: { native: string | null; full: string | null } } };

export type RelationEdge = {
  relationType: string;
  node: { id: number; type: string; format: string | null; title: AnimeSummary["title"]; countryOfOrigin: string | null };
};

export type AnimeDetail = AnimeSummary & {
  description: string | null;
  source: string | null;
  tags: MediaTag[];
  externalLinks: ExternalLink[];
  siteUrl: string;
  trailer: { id: string | null; site: string | null } | null;
  nextAiringEpisode: { episode: number; airingAt: number } | null;
  studios: { edges: { isMain: boolean; node: Studio }[] };
  staff: { edges: StaffEdge[] };
  characters: { edges: CharacterEdge[] };
  relations: { edges: RelationEdge[] };
  recommendations: { nodes: { mediaRecommendation: AnimeSummary | null }[] };
};

export type PageInfo = { total: number; currentPage: number; lastPage: number; hasNextPage: boolean };

const SUMMARY_FIELDS = `
  id
  title { native romaji english }
  coverImage { large color }
  format
  status
  season
  seasonYear
  startDate { year month day }
  endDate { year month day }
  genres
  averageScore
  popularity
  episodes
  duration
  countryOfOrigin
`;

export class AniListError extends Error {
  constructor(message: string, public status?: number) {
    super(message);
  }
}

/** AniList に GraphQL で問い合わせる共通関数（結果は1時間キャッシュ） */
async function query<T>(gql: string, variables: Record<string, unknown>): Promise<T> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ query: gql, variables }),
    next: { revalidate: 3600 },
  });
  const json = await res.json().catch(() => null);
  if (!res.ok || !json || json.errors) {
    const msg = json?.errors?.[0]?.message ?? `HTTP ${res.status}`;
    throw new AniListError(
      res.status === 429
        ? "アクセスが集中しています。少し時間をおいてからもう一度お試しください。"
        : `アニメデータの取得に失敗しました（${msg}）`,
      res.status,
    );
  }
  return json.data as T;
}

/** 検索条件。null や undefined の項目は「指定なし」として無視されます。 */
export type SearchVariables = {
  search?: string | null;
  genre_in?: string[] | null;
  tag_in?: string[] | null;
  format_in?: string[] | null;
  status?: string | null;
  season?: string | null;
  seasonYear?: number | null;
  startDate_greater?: number | null;
  startDate_lesser?: number | null;
  endDate_greater?: number | null;
  endDate_lesser?: number | null;
  popularity_greater?: number | null;
  sort?: string[] | null;
  page?: number;
  perPage?: number;
};

const SEARCH_QUERY = `
query (
  $search: String, $genre_in: [String], $tag_in: [String], $format_in: [MediaFormat], $status: MediaStatus,
  $season: MediaSeason, $seasonYear: Int,
  $startDate_greater: FuzzyDateInt, $startDate_lesser: FuzzyDateInt,
  $endDate_greater: FuzzyDateInt, $endDate_lesser: FuzzyDateInt,
  $popularity_greater: Int,
  $sort: [MediaSort], $page: Int, $perPage: Int
) {
  Page(page: $page, perPage: $perPage) {
    pageInfo { total currentPage lastPage hasNextPage }
    media(
      type: ANIME, isAdult: false, format_in: $format_in,
      search: $search, genre_in: $genre_in, tag_in: $tag_in, status: $status,
      season: $season, seasonYear: $seasonYear,
      startDate_greater: $startDate_greater, startDate_lesser: $startDate_lesser,
      endDate_greater: $endDate_greater, endDate_lesser: $endDate_lesser,
      countryOfOrigin: ${COUNTRY}, popularity_greater: $popularity_greater,
      sort: $sort
    ) {
      ${SUMMARY_FIELDS}
      tags { name rank isMediaSpoiler }
    }
  }
}`;

export type SearchResult = { pageInfo: PageInfo; media: (AnimeSummary & { tags: MediaTag[] })[] };

/** 空の条件を取り除きます（AniList は送らなかった項目を「指定なし」として扱います） */
export function cleanVariables(vars: SearchVariables): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(vars)) {
    if (v === null || v === undefined || v === "") continue;
    if (Array.isArray(v) && v.length === 0) continue;
    cleaned[k] = v;
  }
  cleaned.format_in ??= DEFAULT_FORMATS;
  cleaned.page ??= 1;
  cleaned.perPage ??= 24;
  return cleaned;
}

/** アニメを条件で検索します */
export async function searchAnime(vars: SearchVariables): Promise<SearchResult> {
  const data = await query<{ Page: SearchResult }>(SEARCH_QUERY, cleanVariables(vars));
  return data.Page;
}

const DETAIL_QUERY = `
query ($id: Int) {
  Media(id: $id, type: ANIME) {
    ${SUMMARY_FIELDS}
    isAdult
    description(asHtml: false)
    source
    siteUrl
    trailer { id site }
    nextAiringEpisode { episode airingAt }
    tags { name rank isMediaSpoiler }
    externalLinks { site url type language }
    studios { edges { isMain node { id name isAnimationStudio } } }
    staff(perPage: 25, sort: RELEVANCE) {
      edges { role node { id name { native full } } }
    }
    characters(perPage: 12, sort: [ROLE, RELEVANCE, ID]) {
      edges {
        role
        node { id name { native full } image { medium } }
        voiceActors(language: JAPANESE, sort: RELEVANCE) { id name { native full } }
      }
    }
    relations {
      edges { relationType node { id type format countryOfOrigin title { native romaji english } } }
    }
    recommendations(perPage: 12, sort: RATING_DESC) {
      nodes { mediaRecommendation { ${SUMMARY_FIELDS} isAdult } }
    }
  }
}`;

/** 1作品の詳しい情報を取得します。見つからなければ null */
export async function getAnime(id: number): Promise<AnimeDetail | null> {
  try {
    const data = await query<{ Media: (AnimeDetail & { isAdult: boolean }) | null }>(DETAIL_QUERY, { id });
    const m = data.Media;
    // 日本以外・成人向けの作品は「見つからない」扱い。おすすめも同じ条件で絞る
    if (!m || m.countryOfOrigin !== COUNTRY || m.isAdult) return null;
    m.recommendations.nodes = m.recommendations.nodes.filter((n) => {
      const r = n.mediaRecommendation as (AnimeSummary & { isAdult?: boolean }) | null;
      return r && r.countryOfOrigin === COUNTRY && !r.isAdult;
    });
    return m;
  } catch (e) {
    if (e instanceof AniListError && e.status === 404) return null;
    throw e;
  }
}

const STUDIO_SEARCH_QUERY = `
query ($search: String) {
  Page(perPage: 10) {
    studios(search: $search, sort: SEARCH_MATCH) { id name isAnimationStudio }
  }
}`;

/** 制作会社を名前で探します（アニメーション制作会社を先に並べます） */
export async function searchStudios(name: string): Promise<Studio[]> {
  const data = await query<{ Page: { studios: Studio[] } }>(STUDIO_SEARCH_QUERY, { search: name });
  return [...data.Page.studios].sort((a, b) => Number(b.isAnimationStudio) - Number(a.isAnimationStudio));
}

const STUDIO_QUERY = `
query ($id: Int, $page: Int, $sort: [MediaSort]) {
  Studio(id: $id) {
    id name isAnimationStudio siteUrl
    media(isMain: true, sort: $sort, page: $page, perPage: 24) {
      pageInfo { total currentPage lastPage hasNextPage }
      nodes { ${SUMMARY_FIELDS} type isAdult }
    }
  }
}`;

export type StudioWorks = Studio & {
  siteUrl: string;
  media: { pageInfo: PageInfo; nodes: (AnimeSummary & { type: string; isAdult: boolean })[] };
};

/** 制作会社と、その会社が主に制作した作品の一覧を取得します。見つからなければ null */
export async function getStudio(id: number, page = 1, sort = "POPULARITY_DESC"): Promise<StudioWorks | null> {
  try {
    const data = await query<{ Studio: StudioWorks | null }>(STUDIO_QUERY, { id, page, sort: [sort] });
    const s = data.Studio;
    if (!s) return null;
    // アニメ以外・成人向け・日本以外の作品は除く
    s.media.nodes = s.media.nodes.filter((m) => m.type === "ANIME" && !m.isAdult && m.countryOfOrigin === COUNTRY);
    return s;
  } catch (e) {
    if (e instanceof AniListError && e.status === 404) return null;
    throw e;
  }
}

/** 一覧表示用のタイトル（日本語タイトルを優先） */
export function displayTitle(m: Pick<AnimeSummary, "title">): string {
  return m.title.native ?? m.title.romaji ?? m.title.english ?? "（タイトル不明）";
}

/** サブタイトル（ローマ字や英語タイトル）。メインと同じなら null */
export function subTitle(m: Pick<AnimeSummary, "title">): string | null {
  const main = displayTitle(m);
  const sub = m.title.english ?? m.title.romaji;
  return sub && sub !== main ? sub : null;
}

/** 人やキャラクターの名前（日本語を優先） */
export function personName(n: { name: { native: string | null; full: string | null } }): string {
  return n.name.native ?? n.name.full ?? "不明";
}

/** AniList のあらすじには <br> や <i> などのタグが混ざるので取り除きます */
export function cleanDescription(text: string | null): string {
  if (!text) return "";
  return text
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** 公式PVが YouTube にあれば埋め込み用の URL を返します（クッキーを使わない youtube-nocookie を使用） */
export function trailerEmbedUrl(trailer: AnimeDetail["trailer"]): string | null {
  if (!trailer?.id || trailer.site !== "youtube") return null;
  if (!/^[\w-]{6,20}$/.test(trailer.id)) return null;
  return `https://www.youtube-nocookie.com/embed/${trailer.id}`;
}

/** 原作の漫画（日本の漫画）があれば返します */
export function sourceManga(relations: RelationEdge[]): RelationEdge["node"][] {
  return relations
    .filter((e) => e.relationType === "SOURCE" && e.node.type === "MANGA" && e.node.countryOfOrigin === COUNTRY)
    // AniList では小説も type: MANGA なので、マンガさがしが扱う形式（漫画・読み切り）だけにする
    .filter((e) => e.node.format === "MANGA" || e.node.format === "ONE_SHOT")
    .map((e) => e.node);
}
