// 検索ページ：URL の条件で AniList を検索し、結果を一覧表示します。
// 制作会社が指定されたときは、名前に合う制作会社の候補も表示します。

import type { Metadata } from "next";
import Link from "next/link";
import { AnimeGrid } from "@/components/AnimeCard";
import { SearchForm } from "@/components/SearchForm";
import { AniListError, searchAnime, searchStudios, type SearchResult, type Studio } from "@/lib/anilist";
import { formatLabel, genreLabel, seasonShort, statusLabel } from "@/lib/labels";
import {
  hasAnyCondition,
  hasWorkCondition,
  parseSearchParams,
  toQueryString,
  toSearchVariables,
  type RawParams,
  type SearchForm as Form,
} from "@/lib/search-params";

export const metadata: Metadata = { title: "アニメを検索" };

type Props = { searchParams: Promise<RawParams> };

export default async function SearchPage({ searchParams }: Props) {
  const form = parseSearchParams(await searchParams);
  let result: SearchResult | null = null;
  let studios: Studio[] | null = null;
  let error: string | null = null;
  try {
    [result, studios] = await Promise.all([
      hasWorkCondition(form) ? searchAnime(toSearchVariables(form)) : null,
      form.studio ? searchStudios(form.studio) : null,
    ]);
  } catch (e) {
    error = e instanceof AniListError ? e.message : "検索に失敗しました。";
  }

  return (
    <>
      <h1 className="page-title">アニメを検索</h1>
      {/* key を付けて、URL が変わったらフォームを初期化し直す */}
      <SearchForm key={toQueryString(form)} initial={form} />

      {!hasAnyCondition(form) && (
        <p className="empty">キーワードを入れるか、ジャンル・形式・放送時期・制作会社を選んで検索してください。</p>
      )}
      {error && <p className="error-box">{error}</p>}

      {studios && (
        <section className="panel">
          <h2>「{form.studio}」に当てはまる制作会社</h2>
          {studios.length === 0 ? (
            <p className="help">見つかりませんでした。英語表記（例：Kyoto Animation、MAPPA）でも試してみてください。</p>
          ) : (
            <>
              <div className="chips">
                {studios.map((s) => (
                  <Link key={s.id} href={`/studio/${s.id}`} className="chip chip-link">
                    {s.name}
                    {!s.isAnimationStudio && <span className="help">（製作・配給）</span>}
                  </Link>
                ))}
              </div>
              <p className="help">制作会社を選ぶと、その会社が制作した作品の一覧が見られます。</p>
            </>
          )}
        </section>
      )}

      {result && (
        <section>
          <p className="result-summary">
            {summary(form)} …{" "}
            {/* AniList の件数は 5,000 件で頭打ちになるため、その場合は「以上」と表示 */}
            <strong>{result.pageInfo.total.toLocaleString()}</strong> 件{result.pageInfo.total >= 5000 ? "以上" : ""}
          </p>
          {form.season && !form.seasonYear && (
            <p className="help">※季節は年とセットで指定したときだけ使われます。</p>
          )}
          <AnimeGrid items={result.media} />
          <Pagination form={form} hasNext={result.pageInfo.hasNextPage} />
        </section>
      )}
    </>
  );
}

function summary(f: Form): string {
  const parts: string[] = [];
  if (f.q) parts.push(`「${f.q}」`);
  if (f.genres.length) parts.push(f.genres.map(genreLabel).join("×"));
  if (f.formats.length) parts.push(f.formats.map(formatLabel).join("・"));
  if (f.status) parts.push(statusLabel(f.status));
  if (f.seasonYear) parts.push(`${f.seasonYear}年${f.season ? ` ${seasonShort(f.season)}` : ""}`);
  if (f.fromY || f.toY) {
    const d = (y: string, m: string, dd: string) => (y ? `${y}年${m ? `${m}月` : ""}${m && dd ? `${dd}日` : ""}` : "");
    parts.push(`${f.dateField === "end" ? "放送終了" : "放送開始"} ${d(f.fromY, f.fromM, f.fromD)}〜${d(f.toY, f.toM, f.toD)}`);
  }
  return parts.join(" ・ ") || "検索結果";
}

function Pagination({ form, hasNext }: { form: Form; hasNext: boolean }) {
  if (form.page === 1 && !hasNext) return null;
  return (
    <nav className="pagination" aria-label="ページ移動">
      {form.page > 1 ? (
        <Link className="btn" href={`/search?${toQueryString({ ...form, page: form.page - 1 })}`}>← 前へ</Link>
      ) : (
        <span />
      )}
      <span>{form.page} ページ目</span>
      {hasNext ? (
        <Link className="btn" href={`/search?${toQueryString({ ...form, page: form.page + 1 })}`}>次へ →</Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
