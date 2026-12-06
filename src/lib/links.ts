// 「どこで見られるか」を案内するリンクを作る処理です。
// アニメの映像をこのサイトに載せることは著作権上できないため、
// 公式サイトや動画配信サービスへ案内します。

import type { ExternalLink } from "./anilist";

/** 姉妹サイト「マンガさがし」（原作漫画の案内に使います） */
export const MANGA_SITE_URL = "https://manga-finder-three.vercel.app";

export type WatchLink = { label: string; url: string; note: string };

/** AniList に登録されている公式リンク（SNS は除く） */
export function officialLinks(links: ExternalLink[]): WatchLink[] {
  const seen = new Set<string>();
  const out: WatchLink[] = [];
  for (const l of links) {
    if (l.type === "SOCIAL") continue;
    const lang = l.language ? `（${languageLabel(l.language)}）` : "";
    // 同じURL・同じサイト名（同じ言語）の重複は1つにまとめる
    const key = `${l.site}${lang}`;
    if (seen.has(l.url) || seen.has(key)) continue;
    seen.add(l.url);
    seen.add(key);
    out.push({
      label: `${l.site}${lang}`,
      url: l.url,
      note: l.type === "STREAMING" ? "公式の配信ページ（配信地域が海外の場合もあります）" : "公式・関連サイト",
    });
  }
  // 日本語のサイトを先頭に
  return out.sort((a, b) => Number(b.label.includes("日本語")) - Number(a.label.includes("日本語")));
}

function languageLabel(lang: string): string {
  const map: Record<string, string> = {
    Japanese: "日本語",
    English: "英語",
    Korean: "韓国語",
    Chinese: "中国語",
    French: "フランス語",
    Spanish: "スペイン語",
    German: "ドイツ語",
    Portuguese: "ポルトガル語",
    Italian: "イタリア語",
  };
  return map[lang] ?? lang;
}

/** 動画配信サービスの検索ページ（配信中かどうか・見放題かどうかは各サービスでご確認ください） */
export function streamingSearchLinks(title: string): WatchLink[] {
  const q = encodeURIComponent(title);
  return [
    { label: "dアニメストア", url: `https://animestore.docomo.ne.jp/animestore/sch_pc?searchKey=${q}`, note: "アニメ専門の配信サービス" },
    { label: "Prime Video", url: `https://www.amazon.co.jp/s?k=${q}&i=instant-video`, note: "見放題・レンタル" },
    { label: "Netflix", url: `https://www.netflix.com/search?q=${q}`, note: "見放題" },
    { label: "U-NEXT", url: `https://video.unext.jp/freeword?query=${q}`, note: "見放題・レンタル" },
    { label: "ABEMA", url: `https://abema.tv/search?q=${q}`, note: "無料配信がある作品も" },
    { label: "Hulu", url: `https://www.hulu.jp/search?q=${q}`, note: "見放題" },
  ];
}

/** 英語のあらすじを Google 翻訳で日本語にして読むためのリンク */
export function translateLink(text: string): string {
  return `https://translate.google.com/?sl=en&tl=ja&op=translate&text=${encodeURIComponent(text.slice(0, 1500))}`;
}

/** 「マンガさがし」の作品ページへのリンク（AniList の作品IDは漫画・アニメ共通なのでそのまま使えます） */
export function mangaSiteLink(mangaId: number): string {
  return `${MANGA_SITE_URL}/manga/${mangaId}`;
}
