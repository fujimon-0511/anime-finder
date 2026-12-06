// ランキングページ：話題・今期・人気・高評価・放送終了・劇場版を切り替えて表示します。

import type { Metadata } from "next";
import Link from "next/link";
import { AnimeCard } from "@/components/AnimeCard";
import { AniListError, searchAnime } from "@/lib/anilist";
import { RANKINGS, findRanking } from "@/lib/rankings";

export const metadata: Metadata = { title: "ランキング" };

type Props = { searchParams: Promise<{ type?: string }> };

export default async function RankingPage({ searchParams }: Props) {
  const ranking = findRanking((await searchParams).type);

  let items: Awaited<ReturnType<typeof searchAnime>>["media"] = [];
  let error: string | null = null;
  try {
    items = (await searchAnime({ ...ranking.vars(), perPage: 30 })).media;
  } catch (e) {
    error = e instanceof AniListError ? e.message : "読み込みに失敗しました。";
  }

  return (
    <>
      <h1 className="page-title">おすすめランキング</h1>
      <nav className="tabs" aria-label="ランキングの種類">
        {RANKINGS.map((r) => (
          <Link key={r.type} href={`/ranking?type=${r.type}`} className={`tab ${r.type === ranking.type ? "is-on" : ""}`}>
            {r.title}
          </Link>
        ))}
      </nav>
      <p className="help">{ranking.description()}</p>
      {error ? (
        <p className="error-box">{error}</p>
      ) : items.length === 0 ? (
        <p className="empty">まだ作品が登録されていません。</p>
      ) : (
        <div className="grid">
          {items.map((m, i) => (
            <AnimeCard key={m.id} anime={m} rank={i + 1} />
          ))}
        </div>
      )}
    </>
  );
}
