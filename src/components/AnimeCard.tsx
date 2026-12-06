// アニメ1作品分のカード（画像・タイトル・形式・放送状況・ジャンル）です。

import Link from "next/link";
import { displayTitle, type AnimeSummary } from "@/lib/anilist";
import { formatLabel, genreLabel, seasonShort, statusLabel } from "@/lib/labels";

type Props = {
  anime: AnimeSummary;
  rank?: number;
  match?: number;
  reasons?: string[];
};

/** 「2024年 春 ・ TVアニメ ・ 全12話」のような短い説明 */
export function cardMeta(a: AnimeSummary): string {
  const when = a.seasonYear && a.season ? `${a.seasonYear}年 ${seasonShort(a.season)}` : a.startDate.year ? `${a.startDate.year}年` : "放送時期不明";
  const parts = [when, formatLabel(a.format)];
  if (a.format !== "MOVIE" && a.episodes) parts.push(`全${a.episodes}話`);
  return parts.join(" ・ ");
}

export function AnimeCard({ anime, rank, match, reasons }: Props) {
  const title = displayTitle(anime);
  return (
    <Link href={`/anime/${anime.id}`} className="card">
      <div className="card-cover" style={{ backgroundColor: anime.coverImage.color ?? undefined }}>
        {anime.coverImage.large && (
          // 外部サイトの画像なので通常の img タグを使います
          // eslint-disable-next-line @next/next/no-img-element
          <img src={anime.coverImage.large} alt={`${title} のキービジュアル`} loading="lazy" />
        )}
        {rank !== undefined && <span className="card-rank">{rank}</span>}
        <span className={`badge badge-${(anime.status ?? "unknown").toLowerCase()}`}>{statusLabel(anime.status)}</span>
      </div>
      <div className="card-body">
        <h3 className="card-title">{title}</h3>
        <p className="card-meta">
          {cardMeta(anime)}
          {anime.averageScore ? ` ・ ★${(anime.averageScore / 20).toFixed(1)}` : ""}
        </p>
        {match !== undefined && <p className="card-match">マッチ度 {match}%</p>}
        <ul className="chips chips-small">
          {(reasons ?? anime.genres.slice(0, 3).map(genreLabel)).map((g) => (
            <li key={g} className="chip">
              {g}
            </li>
          ))}
        </ul>
      </div>
    </Link>
  );
}

export function AnimeGrid({ items, rankFrom }: { items: AnimeSummary[]; rankFrom?: number }) {
  if (items.length === 0) return <p className="empty">該当するアニメが見つかりませんでした。条件を変えてみてください。</p>;
  return (
    <div className="grid">
      {items.map((m, i) => (
        <AnimeCard key={m.id} anime={m} rank={rankFrom !== undefined ? rankFrom + i : undefined} />
      ))}
    </div>
  );
}
