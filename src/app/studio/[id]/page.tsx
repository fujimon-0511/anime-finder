// 制作会社ページ：その会社が主に制作した作品を、人気順・新しい順などで一覧表示します。

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AnimeGrid } from "@/components/AnimeCard";
import { getStudio } from "@/lib/anilist";
import { toInt } from "@/lib/dates";

export const revalidate = 3600;

const SORTS = [
  { value: "POPULARITY_DESC", label: "人気順" },
  { value: "SCORE_DESC", label: "評価が高い順" },
  { value: "START_DATE_DESC", label: "新しい順" },
  { value: "START_DATE", label: "古い順" },
];

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ sort?: string; page?: string }>;
};

async function load(props: Props) {
  const id = toInt((await props.params).id);
  if (!id || id <= 0) notFound();
  const sp = await props.searchParams;
  const sort = SORTS.some((s) => s.value === sp.sort) ? sp.sort! : SORTS[0].value;
  const page = Math.min(Math.max(toInt(sp.page) ?? 1, 1), 100);
  const studio = await getStudio(id, page, sort);
  if (!studio) notFound();
  return { studio, sort, page };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  try {
    const { studio } = await load(props);
    return { title: `${studio.name} の作品` };
  } catch {
    return { title: "制作会社" };
  }
}

export default async function StudioPage(props: Props) {
  const { studio, sort, page } = await load(props);
  const href = (p: { sort?: string; page?: number }) => {
    const q = new URLSearchParams();
    const s = p.sort ?? sort;
    if (s !== SORTS[0].value) q.set("sort", s);
    if ((p.page ?? 1) > 1) q.set("page", String(p.page));
    const qs = q.toString();
    return `/studio/${studio.id}${qs ? `?${qs}` : ""}`;
  };

  return (
    <>
      <h1 className="page-title">🎨 {studio.name} の作品</h1>
      <p className="help">
        {studio.isAnimationStudio ? "アニメーション制作会社" : "製作・配給などにかかわる会社"}が、
        メインで手がけた作品の一覧です。
      </p>
      <nav className="tabs" aria-label="並び順">
        {SORTS.map((s) => (
          <Link key={s.value} href={href({ sort: s.value })} className={`tab ${s.value === sort ? "is-on" : ""}`}>
            {s.label}
          </Link>
        ))}
      </nav>
      <AnimeGrid items={studio.media.nodes} />
      {(page > 1 || studio.media.pageInfo.hasNextPage) && (
        <nav className="pagination" aria-label="ページ移動">
          {page > 1 ? <Link className="btn" href={href({ page: page - 1 })}>← 前へ</Link> : <span />}
          <span>{page} ページ目</span>
          {studio.media.pageInfo.hasNextPage ? <Link className="btn" href={href({ page: page + 1 })}>次へ →</Link> : <span />}
        </nav>
      )}
      <p className="help">
        <a href={studio.siteUrl} target="_blank" rel="noopener noreferrer">AniList の制作会社ページ ↗</a>
      </p>
    </>
  );
}
