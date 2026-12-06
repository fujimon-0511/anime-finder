// 楽天ブックスDVD・Blu-ray検索API から、日本語のあらすじ・発売日・パッケージ画像を取得する処理です。
// 使うには楽天ウェブサービス（https://webservice.rakuten.co.jp/）でアプリを登録し、
// 次の環境変数を設定してください（.env.local または Vercel の Environment Variables）。
//   RAKUTEN_APP_ID      … アプリID（applicationId）
//   RAKUTEN_ACCESS_KEY  … アクセスキー（pk_ で始まる値）
//   RAKUTEN_REFERER     … 登録した「許可するサイト」のURL（例: https://xxxx.vercel.app/）※任意
// 設定されていない場合は、楽天の情報なしでサイトは普通に動きます。

const ENDPOINT =
  process.env.RAKUTEN_DVD_ENDPOINT ??
  "https://openapi.rakuten.co.jp/services/api/BooksDVD/Search/20170404";

export type RakutenDisc = {
  title: string;
  /** 出演者など（DVD では artistName） */
  artist: string;
  /** 発売元（DVD では label） */
  label: string;
  salesDate: string;
  itemCaption: string;
  itemUrl: string;
  largeImageUrl: string;
  /** 商品コード（JAN） */
  jan: string;
  itemPrice: number | null;
};

export function isRakutenConfigured(): boolean {
  return Boolean(process.env.RAKUTEN_APP_ID && process.env.RAKUTEN_ACCESS_KEY);
}

/** API の結果（新旧どちらの形式でも）を RakutenDisc の配列にそろえます */
export function normalizeRakutenItems(json: unknown): RakutenDisc[] {
  const items = (json as { Items?: unknown[] } | null)?.Items;
  if (!Array.isArray(items)) return [];
  return items
    .map((raw) => {
      // formatVersion=1 は { Item: {...} }、formatVersion=2 は {...} の形
      const it = ((raw as { Item?: unknown }).Item ?? raw) as Record<string, unknown>;
      const str = (...keys: string[]) => {
        for (const k of keys) if (typeof it[k] === "string" && it[k]) return it[k] as string;
        return "";
      };
      const price = Number(it.itemPrice);
      return {
        title: str("title"),
        artist: str("artistName", "author"),
        label: str("label", "publisherName"),
        salesDate: str("salesDate"),
        itemCaption: str("itemCaption"),
        itemUrl: str("itemUrl"),
        largeImageUrl: str("largeImageUrl"),
        jan: str("jan", "isbn"),
        itemPrice: Number.isFinite(price) && price > 0 ? price : null,
      };
    })
    .filter((b) => b.title);
}

/** タイトルを比べやすい形にそろえます（全角→半角、空白・記号を除去、小文字化） */
export function normalizeTitle(s: string): string {
  return s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s・･:：!！?？、。,.\-‐―~〜'"“”「」『』【】]/g, "");
}

/** 商品名からディスクの巻数（Vol.1、第1巻 など）を読み取ります。なければ null */
export function discNumber(discTitle: string): number | null {
  const t = discTitle.normalize("NFKC");
  const m = t.match(/(?:vol\.?|第)\s*(\d+)/i) ?? t.match(/(\d+)\D{0,3}$/);
  return m ? Number(m[1]) : null;
}

/** ディスクの種類（Blu-ray か DVD か） */
export function discType(discTitle: string): "Blu-ray" | "DVD" {
  return /blu-?ray|ブルーレイ|ＢＤ|\bBD\b/i.test(discTitle.normalize("NFKC")) ? "Blu-ray" : "DVD";
}

export type DiscInfo = {
  /** 同じ作品の DVD・Blu-ray（発売日の古い順） */
  discs: RakutenDisc[];
  /** 日本語のあらすじ（できるだけ最初に発売されたもの） */
  caption: string | null;
  /** あらすじを取った商品の名前 */
  captionFrom: string | null;
};

/**
 * 検索結果から「その作品の DVD・Blu-ray」だけを選び、あらすじを決めます。
 * 楽天のタイトル検索は部分一致なので、関連商品（ライブ映像など）が混ざることがあり、
 * 商品名が作品タイトルで始まるものだけを使います。
 * アニメのDVDの説明文には特典の案内だけのものもあるので、「ストーリー」らしい説明を優先します。
 */
export function pickDiscs(items: RakutenDisc[], title: string): DiscInfo {
  const target = normalizeTitle(title);
  const same = items
    .filter((b) => normalizeTitle(b.title).startsWith(target))
    .sort((a, b) => a.salesDate.localeCompare(b.salesDate) || (discNumber(a.title) ?? 9999) - (discNumber(b.title) ?? 9999));
  const candidates = same.filter((b) => b.itemCaption.trim().length >= 40);
  const story =
    candidates.find((b) => /ストーリー|STORY|あらすじ|物語/i.test(b.itemCaption)) ??
    candidates.find((b) => !/特典|封入|仕様|収録内容/.test(b.itemCaption.slice(0, 60))) ??
    null;
  return {
    discs: same.slice(0, 6),
    caption: story ? extractStory(story.itemCaption) : null,
    captionFrom: story?.title ?? null,
  };
}

/**
 * 説明文に「＜ストーリー＞」などの見出しがあれば、そこから次の見出しまでを取り出します。
 * 見出しがなければ全文を返します（長すぎる場合は 600 文字で切ります）。
 */
export function extractStory(caption: string): string {
  const text = caption.trim();
  const m = text.match(/[【＜<《■◆●［\[]\s*(?:ストーリー|STORY|あらすじ|イントロダクション|INTRODUCTION)\s*[】＞>》］\]]?\s*([\s\S]+)/i);
  let body = m ? m[1] : text;
  // 次の見出し（【スタッフ】【キャスト】【特典】など）の手前まで
  const next = body.search(/[【＜<《■◆●［\[]\s*(?:スタッフ|STAFF|キャスト|CAST|特典|仕様|収録|封入|映像特典|音声特典|商品仕様)/i);
  if (next > 0) body = body.slice(0, next);
  body = body.trim();
  return body.length > 600 ? `${body.slice(0, 600)}…` : body;
}

/**
 * タイトルで DVD・Blu-ray を検索し、その作品の情報を返します。
 * 未設定・エラーのときは空の結果を返します（サイト全体は止めない）。
 */
export async function getRakutenDiscs(title: string): Promise<DiscInfo> {
  return pickDiscs(await searchRakutenDiscs(title, 30), title);
}

/**
 * タイトルで DVD・Blu-ray を検索します（発売日の古い順）。
 * 楽天APIは1秒に1回までの制限があるため、結果は1日キャッシュします。
 */
export async function searchRakutenDiscs(title: string, hits = 30): Promise<RakutenDisc[]> {
  if (!isRakutenConfigured() || !title.trim()) return [];
  const params = new URLSearchParams({
    applicationId: process.env.RAKUTEN_APP_ID!,
    accessKey: process.env.RAKUTEN_ACCESS_KEY!,
    format: "json",
    formatVersion: "2",
    title: title.slice(0, 60),
    sort: "+releaseDate",
    hits: String(hits),
    outOfStockFlag: "1",
  });
  const headers: Record<string, string> = { accessKey: process.env.RAKUTEN_ACCESS_KEY! };
  if (process.env.RAKUTEN_REFERER) {
    headers.Referer = process.env.RAKUTEN_REFERER;
    headers.Origin = new URL(process.env.RAKUTEN_REFERER).origin;
  }
  try {
    const res = await fetch(`${ENDPOINT}?${params}`, { headers, next: { revalidate: 86400 } });
    if (!res.ok) {
      console.warn(`[rakuten] HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
      return [];
    }
    return normalizeRakutenItems(await res.json());
  } catch (e) {
    console.warn("[rakuten] request failed", e);
    return [];
  }
}

/** 楽天の発売日（例: "2020年04月03日頃"）を短く整えます */
export function formatSalesDate(s: string): string {
  return s.replace(/頃$/, "").replace(/年0?/, "年").replace(/月0?/, "月");
}
