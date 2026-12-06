// ランキング（おすすめ一覧）の種類と、その検索条件です。

import type { SearchVariables } from "./anilist";
import { seasonOf, seasonShort } from "./labels";

export type RankingType = "trending" | "season" | "popular" | "score" | "finished" | "movie";

type Ranking = { type: RankingType; title: string; description: () => string; vars: () => SearchVariables };

export const RANKINGS: Ranking[] = [
  {
    type: "trending",
    title: "🔥 いま話題",
    description: () => "最近よく見られ、話題になっている作品",
    vars: () => ({ sort: ["TRENDING_DESC", "POPULARITY_DESC"] }),
  },
  {
    type: "season",
    title: "📺 今期のアニメ",
    description: () => {
      const { season, year } = seasonOf(new Date());
      return `${year}年 ${seasonShort(season)}アニメ（いま放送が始まった作品）の人気順`;
    },
    vars: () => {
      const { season, year } = seasonOf(new Date());
      return { season, seasonYear: year, sort: ["POPULARITY_DESC"] };
    },
  },
  {
    type: "popular",
    title: "🏆 人気ランキング",
    description: () => "多くの人に見られている定番作品",
    vars: () => ({ sort: ["POPULARITY_DESC"] }),
  },
  {
    type: "score",
    title: "⭐ 高評価ランキング",
    description: () => "視聴者の評価が特に高い作品",
    vars: () => ({ sort: ["SCORE_DESC"], popularity_greater: 5000 }),
  },
  {
    type: "finished",
    title: "✅ 放送終了の名作",
    description: () => "最後まで一気見できる高評価のシリーズ",
    vars: () => ({ status: "FINISHED", format_in: ["TV", "ONA"], sort: ["SCORE_DESC"], popularity_greater: 5000 }),
  },
  {
    type: "movie",
    title: "🎬 劇場版の名作",
    description: () => "評価の高い劇場アニメ",
    vars: () => ({ format_in: ["MOVIE"], sort: ["SCORE_DESC"], popularity_greater: 3000 }),
  },
];

export function findRanking(type: string | undefined) {
  return RANKINGS.find((r) => r.type === type) ?? RANKINGS[0];
}
