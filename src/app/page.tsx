// トップページ：検索ボックス、ジャンル・形式一覧、おすすめ（話題・今期・人気）を表示します。

import Link from "next/link";
import { AnimeCard } from "@/components/AnimeCard";
import { SearchForm } from "@/components/SearchForm";
import { searchAnime } from "@/lib/anilist";
import { FORMAT_LABELS, GENRE_LABELS } from "@/lib/labels";
import { findRanking } from "@/lib/rankings";

export const revalidate = 3600;

const HOME_SECTIONS = ["trending", "season", "popular"].map(findRanking);

/** よく探される制作会社（AniList の制作会社ID） */
const POPULAR_STUDIOS: { id: number; name: string }[] = [
  { id: 2, name: "京都アニメーション" },
  { id: 569, name: "MAPPA" },
  { id: 43, name: "ufotable" },
  { id: 858, name: "Wit Studio" },
  { id: 11, name: "MADHOUSE" },
  { id: 44, name: "シャフト" },
  { id: 21, name: "スタジオジブリ" },
  { id: 18, name: "東映アニメーション" },
  { id: 14, name: "サンライズ" },
  { id: 4, name: "ボンズ" },
  { id: 10, name: "Production I.G" },
  { id: 6222, name: "CloverWorks" },
];

export default async function Home() {
  const lists = await Promise.allSettled(
    HOME_SECTIONS.map((r) => searchAnime({ ...r.vars(), perPage: 6 })),
  );
  return (
    <>
      <section className="hero">
        <h1>次に見るアニメ、ここで見つかる。</h1>
        <p>タイトル・ジャンル・放送時期・形式・制作会社で検索したり、質問に答えておすすめを診断できます。</p>
        <SearchForm />
        <Link href="/quiz" className="quiz-banner">
          <span className="quiz-banner-icon" aria-hidden>🔮</span>
          <span>
            <strong>何を見るか迷ったら「おすすめ診断」</strong>
            <br />
            6つの質問に答えるだけで、あなたに合うアニメを探します →
          </span>
        </Link>
      </section>

      <section>
        <h2 className="section-title">ジャンルから探す</h2>
        <div className="chips">
          {Object.entries(GENRE_LABELS).map(([v, l]) => (
            <Link key={v} href={`/search?genres=${encodeURIComponent(v)}`} className="chip chip-link">
              {l}
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="section-title">形式から探す</h2>
        <div className="chips">
          {Object.entries(FORMAT_LABELS).map(([v, l]) => (
            <Link key={v} href={`/search?formats=${v}`} className="chip chip-link">
              {l}
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="section-title">制作会社から探す</h2>
        <div className="chips">
          {POPULAR_STUDIOS.map((s) => (
            <Link key={s.id} href={`/studio/${s.id}`} className="chip chip-link">
              {s.name}
            </Link>
          ))}
        </div>
      </section>

      {HOME_SECTIONS.map((s, i) => {
        const r = lists[i];
        return (
          <section key={s.type}>
            <div className="section-head">
              <h2 className="section-title">{s.title}</h2>
              <Link href={`/ranking?type=${s.type}`}>もっと見る →</Link>
            </div>
            {r.status === "fulfilled" ? (
              <div className="grid">
                {r.value.media.map((m) => (
                  <AnimeCard key={m.id} anime={m} />
                ))}
              </div>
            ) : (
              <p className="error-box">読み込みに失敗しました。時間をおいて再読み込みしてください。</p>
            )}
          </section>
        );
      })}
    </>
  );
}
