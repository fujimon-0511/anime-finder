// 作品の詳細ページ：AniList の情報 ＋ 楽天ブックスの日本語あらすじ ＋ 公式PV ＋ 声優・スタッフ
//                  ＋ 配信サービスへのリンク ＋ 原作漫画（マンガさがし）へのリンク ＋ 似ている作品

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AnimeCard } from "@/components/AnimeCard";
import {
  cleanDescription,
  displayTitle,
  getAnime,
  personName,
  sourceManga,
  subTitle,
  trailerEmbedUrl,
} from "@/lib/anilist";
import { formatFuzzyDate } from "@/lib/dates";
import {
  TAG_LABELS,
  characterRoleLabel,
  formatLabel,
  genreLabel,
  seasonShort,
  sourceLabel,
  staffRoleLabel,
  statusLabel,
  tagLabel,
} from "@/lib/labels";
import { mangaSiteLink, officialLinks, streamingSearchLinks, translateLink } from "@/lib/links";
import { discType, formatSalesDate, getRakutenDiscs, isRakutenConfigured } from "@/lib/rakuten";

export const revalidate = 3600;

type Props = { params: Promise<{ id: string }> };

async function load(idText: string) {
  const id = Number.parseInt(idText, 10);
  if (!Number.isInteger(id) || id <= 0) notFound();
  const anime = await getAnime(id);
  if (!anime) notFound();
  return anime;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  try {
    const m = await load((await params).id);
    return { title: displayTitle(m) };
  } catch {
    return { title: "作品詳細" };
  }
}

/** 同じ人が複数の役割にいるときは1行にまとめます（例：監督・シリーズ構成） */
function groupStaff(edges: Awaited<ReturnType<typeof load>>["staff"]["edges"]) {
  const byPerson = new Map<number, { name: string; roles: string[] }>();
  for (const e of edges) {
    const role = staffRoleLabel(e.role);
    if (!role) continue;
    const p = byPerson.get(e.node.id) ?? { name: personName(e.node), roles: [] };
    if (!p.roles.includes(role)) p.roles.push(role);
    byPerson.set(e.node.id, p);
  }
  return [...byPerson.values()].slice(0, 10);
}

/** 次回放送日時（日本時間） */
function formatAiring(unixSeconds: number): string {
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "long",
    day: "numeric",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(unixSeconds * 1000));
}

export default async function AnimePage({ params }: Props) {
  const anime = await load((await params).id);
  const title = displayTitle(anime);
  // 楽天ブックスで同じ作品の DVD・Blu-ray を探し、日本語のあらすじを取得
  const discInfo = await getRakutenDiscs(title);
  const description = cleanDescription(anime.description);
  // 日本語訳を用意しているタグだけを表示（ネタバレタグは除外）
  const tags = anime.tags.filter((t) => !t.isMediaSpoiler && t.rank >= 60 && t.name in TAG_LABELS).slice(0, 8);
  const studios = anime.studios.edges.filter((e) => e.isMain && e.node.isAnimationStudio);
  const staff = groupStaff(anime.staff.edges);
  const cast = anime.characters.edges;
  const trailer = trailerEmbedUrl(anime.trailer);
  const mangas = sourceManga(anime.relations.edges);
  const recs = anime.recommendations.nodes.flatMap((n) => (n.mediaRecommendation ? [n.mediaRecommendation] : []));
  const official = officialLinks(anime.externalLinks);
  const isMovie = anime.format === "MOVIE";

  return (
    <article className="detail">
      <div className="detail-top">
        <div className="detail-cover" style={{ backgroundColor: anime.coverImage.color ?? undefined }}>
          {anime.coverImage.large && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={anime.coverImage.large} alt={`${title} のキービジュアル`} />
          )}
        </div>
        <div className="detail-info">
          <h1 className="detail-title">{title}</h1>
          {subTitle(anime) && <p className="detail-sub">{subTitle(anime)}</p>}
          {studios.length > 0 && (
            <p className="detail-authors">
              制作：
              {studios.map((s, i) => (
                <span key={s.node.id}>
                  {i > 0 && " ／ "}
                  <Link href={`/studio/${s.node.id}`}>{s.node.name}</Link>
                </span>
              ))}
            </p>
          )}
          <dl className="facts">
            <div><dt>放送状況</dt><dd><span className={`badge badge-inline badge-${(anime.status ?? "unknown").toLowerCase()}`}>{statusLabel(anime.status)}</span></dd></div>
            <div><dt>形式</dt><dd>{formatLabel(anime.format)}</dd></div>
            {anime.seasonYear && anime.season && (
              <div>
                <dt>放送クール</dt>
                <dd>
                  <Link href={`/search?seasonYear=${anime.seasonYear}&season=${anime.season}`}>
                    {anime.seasonYear}年 {seasonShort(anime.season)}
                  </Link>
                </dd>
              </div>
            )}
            <div><dt>{isMovie ? "公開日" : "放送開始"}</dt><dd>{formatFuzzyDate(anime.startDate)}</dd></div>
            {!isMovie && (
              <div><dt>放送終了</dt><dd>{anime.status === "RELEASING" ? "放送中" : formatFuzzyDate(anime.endDate)}</dd></div>
            )}
            <div>
              <dt>{isMovie ? "上映時間" : "話数"}</dt>
              <dd>
                {isMovie
                  ? anime.duration ? `${anime.duration}分` : "—"
                  : anime.episodes ? `全${anime.episodes}話${anime.duration ? `（1話約${anime.duration}分）` : ""}` : "—"}
              </dd>
            </div>
            {anime.nextAiringEpisode && (
              <div><dt>次回放送</dt><dd>第{anime.nextAiringEpisode.episode}話：{formatAiring(anime.nextAiringEpisode.airingAt)}</dd></div>
            )}
            <div><dt>原作</dt><dd>{sourceLabel(anime.source)}</dd></div>
            <div><dt>評価</dt><dd>{anime.averageScore ? `★${(anime.averageScore / 20).toFixed(1)}（${anime.averageScore}点）` : "—"}</dd></div>
          </dl>
          <ul className="chips">
            {anime.genres.map((g) => (
              <li key={g}>
                <Link className="chip chip-link" href={`/search?genres=${encodeURIComponent(g)}`}>{genreLabel(g)}</Link>
              </li>
            ))}
            {tags.map((t) => (
              <li key={t.name} className="chip chip-muted">#{tagLabel(t.name)}</li>
            ))}
          </ul>
        </div>
      </div>

      <section className="panel">
        <h2>あらすじ</h2>
        {discInfo.caption ? (
          <>
            <p className="description">{discInfo.caption}</p>
            <p className="help">出典：楽天ブックス（{discInfo.captionFrom}）</p>
          </>
        ) : description ? (
          <>
            <p className="description" lang="en">{description}</p>
            <p className="help">
              ※日本語のあらすじが見つからなかったため、英語のあらすじを表示しています。{" "}
              <a href={translateLink(description)} target="_blank" rel="noopener noreferrer">Google翻訳で日本語にして読む ↗</a>
            </p>
          </>
        ) : (
          <p className="help">あらすじは登録されていません。</p>
        )}
      </section>

      {trailer && (
        <section className="panel">
          <h2>公式PV（予告動画）</h2>
          <div className="trailer">
            <iframe
              src={trailer}
              title={`${title} 公式PV`}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
          <p className="help">YouTube の公式動画を再生します。</p>
        </section>
      )}

      <section className="panel">
        <h2>どこで見られる？</h2>
        <p className="help">
          配信の有無・見放題かレンタルかは、時期によって変わります。最新の情報は各サービスでご確認ください。
        </p>
        {official.length > 0 && (
          <>
            <h3>公式サイト・公式配信</h3>
            <ul className="link-list">
              {official.map((l) => (
                <li key={l.url}>
                  <a href={l.url} target="_blank" rel="noopener noreferrer">{l.label} ↗</a>
                  <span className="help"> … {l.note}</span>
                </li>
              ))}
            </ul>
          </>
        )}
        <h3>動画配信サービスで「{title}」を探す</h3>
        <ul className="store-links">
          {streamingSearchLinks(title).map((l) => (
            <li key={l.label}>
              <a href={l.url} target="_blank" rel="noopener noreferrer" className="btn">
                {l.label} ↗
              </a>
              <span className="help">{l.note}</span>
            </li>
          ))}
        </ul>
        {!isRakutenConfigured() && (
          <p className="help">※楽天ブックスAPIの設定をすると、日本語のあらすじや DVD・Blu-ray の情報も表示されます。</p>
        )}
      </section>

      {mangas.length > 0 && (
        <section className="panel">
          <h2>📚 原作漫画を読む</h2>
          <ul className="link-list">
            {mangas.map((m) => (
              <li key={m.id}>
                <a href={mangaSiteLink(m.id)} target="_blank" rel="noopener noreferrer">
                  {displayTitle(m)} ↗
                </a>
                <span className="help"> … 姉妹サイト「マンガさがし」で試し読み・単行本の情報を見る</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {cast.length > 0 && (
        <section className="panel">
          <h2>キャラクター・声優</h2>
          <ul className="cast">
            {cast.map((c) => (
              <li key={c.node.id} className="cast-item">
                {c.node.image.medium ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={c.node.image.medium} alt="" loading="lazy" />
                ) : (
                  <span className="cast-noimg" aria-hidden>👤</span>
                )}
                <span>
                  <span className="cast-name">{personName(c.node)}</span>
                  <span className="help"> （{characterRoleLabel(c.role)}）</span>
                  <br />
                  <span className="cast-va">
                    CV：{c.voiceActors.length ? c.voiceActors.map(personName).join("、") : "—"}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {staff.length > 0 && (
        <section className="panel">
          <h2>スタッフ</h2>
          <dl className="staff">
            {staff.map((s) => (
              <div key={s.name}>
                <dt>{s.roles.join("・")}</dt>
                <dd>{s.name}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {discInfo.discs.length > 0 && (
        <section className="panel">
          <h2>DVD・Blu-ray（楽天ブックス）</h2>
          <ul className="books">
            {discInfo.discs.map((b) => (
              <li key={b.jan || b.itemUrl}>
                <a href={b.itemUrl} target="_blank" rel="noopener noreferrer" className="book">
                  {b.largeImageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={b.largeImageUrl} alt="" loading="lazy" />
                  )}
                  <span className="book-title">{b.title}</span>
                  <span className="help">
                    {discType(b.title)}
                    {b.label ? ` ／ ${b.label}` : ""}
                    <br />
                    発売日：{formatSalesDate(b.salesDate)}
                    {b.itemPrice ? ` ／ ${b.itemPrice.toLocaleString()}円` : ""}
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {recs.length > 0 && (
        <section>
          <h2 className="section-title">この作品が好きな人へのおすすめ</h2>
          <div className="grid">
            {recs.map((m) => (
              <AnimeCard key={m.id} anime={m} />
            ))}
          </div>
        </section>
      )}

      <p className="help">
        <a href={anime.siteUrl} target="_blank" rel="noopener noreferrer">AniList の作品ページ ↗</a>
      </p>
    </article>
  );
}
