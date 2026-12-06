// 通信を使わない「計算だけの関数」のテストです。`npm test` で実行できます。
import { describe, expect, it } from "vitest";
import { DEFAULT_FORMATS, cleanDescription, cleanVariables, displayTitle, sourceManga, trailerEmbedUrl, type AnimeSummary } from "../anilist";
import { formatFuzzyDate, fromBound, toBound } from "../dates";
import { seasonOf, staffRoleLabel } from "../labels";
import { mangaSiteLink, officialLinks, streamingSearchLinks } from "../links";
import { QUESTIONS, buildProfile, candidateQueries, isComplete, rankCandidates } from "../quiz";
import { RANKINGS } from "../rankings";
import { discNumber, discType, extractStory, formatSalesDate, normalizeRakutenItems, pickDiscs, type RakutenDisc } from "../rakuten";
import { hasAnyCondition, hasWorkCondition, parseSearchParams, toQueryString, toSearchVariables } from "../search-params";

describe("dates", () => {
  it("年だけの指定は、その年の1月1日〜12月31日を含む範囲になる", () => {
    expect(fromBound(2020)).toBe(20200100);
    expect(toBound(2020)).toBe(20201232);
  });
  it("年月日すべての指定", () => {
    expect(fromBound(2020, 4, 1)).toBe(20200400);
    expect(toBound(2020, 4, 1)).toBe(20200402);
  });
  it("年がなければ指定なし", () => {
    expect(fromBound(null, 4)).toBeNull();
  });
  it("日付の表示", () => {
    expect(formatFuzzyDate({ year: 1997, month: 7, day: 22 })).toBe("1997年7月22日");
    expect(formatFuzzyDate({ year: 1997, month: null, day: null })).toBe("1997年");
    expect(formatFuzzyDate(null)).toBe("不明");
  });
});

describe("labels", () => {
  it("日付から放送クールを求める", () => {
    expect(seasonOf(new Date(2024, 0, 15))).toEqual({ season: "WINTER", year: 2024 });
    expect(seasonOf(new Date(2024, 3, 1))).toEqual({ season: "SPRING", year: 2024 });
    expect(seasonOf(new Date(2024, 8, 30))).toEqual({ season: "SUMMER", year: 2024 });
    expect(seasonOf(new Date(2024, 11, 31))).toEqual({ season: "FALL", year: 2024 });
  });
  it("スタッフの役割を日本語にする（表示しない役割は null）", () => {
    expect(staffRoleLabel("Director")).toBe("監督");
    expect(staffRoleLabel("Chief Director")).toBe("総監督");
    expect(staffRoleLabel("Original Creator")).toBe("原作");
    expect(staffRoleLabel("Episode Director (ep 3)")).toBeNull();
    expect(staffRoleLabel("Key Animation")).toBeNull();
  });
});

describe("rankings", () => {
  it("今期のアニメは今の季節と年で探す", () => {
    const v = RANKINGS.find((r) => r.type === "season")!.vars();
    expect(v.season).toMatch(/WINTER|SPRING|SUMMER|FALL/);
    expect(v.seasonYear).toBe(new Date().getFullYear());
  });
});

describe("search-params", () => {
  it("URL の条件を検索条件に変換する", () => {
    const f = parseSearchParams({
      q: "フリーレン", genres: "Action,Comedy,Hentai", formats: "TV,MOVIE,MUSIC", status: "RELEASING", fromY: "1990", toY: "1999",
    });
    expect(f.genres).toEqual(["Action", "Comedy"]); // 成人向け・不明なジャンルは除外
    expect(f.formats).toEqual(["TV", "MOVIE"]); // 選べない形式は除外
    const v = toSearchVariables(f);
    expect(v.search).toBe("フリーレン");
    expect(v.format_in).toEqual(["TV", "MOVIE"]);
    expect(v.status).toBe("RELEASING");
    expect(v.startDate_greater).toBe(19900100);
    expect(v.startDate_lesser).toBe(19991232);
    expect(v.sort).toEqual(["SEARCH_MATCH"]);
  });
  it("放送クールで探す", () => {
    const v = toSearchVariables(parseSearchParams({ seasonYear: "2024", season: "SPRING" }));
    expect(v.seasonYear).toBe(2024);
    expect(v.season).toBe("SPRING");
  });
  it("季節だけで年がないときは季節を使わない", () => {
    const v = toSearchVariables(parseSearchParams({ season: "SPRING" }));
    expect(v.season).toBeNull();
    expect(v.seasonYear).toBeNull();
  });
  it("終了日で探すときは endDate を使う", () => {
    const v = toSearchVariables(parseSearchParams({ dateField: "end", fromY: "2020", fromM: "3" }));
    expect(v.endDate_greater).toBe(20200300);
    expect(v.startDate_greater).toBeUndefined();
  });
  it("制作会社だけのときは作品検索をしない", () => {
    const f = parseSearchParams({ studio: " MAPPA " });
    expect(f.studio).toBe("MAPPA");
    expect(hasAnyCondition(f)).toBe(true);
    expect(hasWorkCondition(f)).toBe(false);
  });
  it("不正な値は無視する", () => {
    const f = parseSearchParams({ status: "DROP TABLE", sort: "x", page: "-5", fromY: "abc", season: "RAINY", seasonYear: "20xx" });
    expect(f.status).toBe("");
    expect(f.sort).toBe("");
    expect(f.page).toBe(1);
    expect(f.fromY).toBe("");
    expect(f.season).toBe("");
    expect(f.seasonYear).toBe("");
  });
  it("URL に戻すと空の項目は省かれる", () => {
    expect(toQueryString({ q: "a", genres: ["Action"], formats: [], status: "", page: 1, dateField: "start" })).toBe("q=a&genres=Action");
  });
});

describe("anilist helpers", () => {
  it("日本語タイトルを優先する", () => {
    expect(displayTitle({ title: { native: "進撃の巨人", romaji: "Shingeki no Kyojin", english: null } })).toBe("進撃の巨人");
  });
  it("あらすじの HTML タグを取り除く", () => {
    expect(cleanDescription("Hello<br><br>\n<i>World</i>")).toBe("Hello\n\nWorld");
  });
  it("形式の指定がなければ、特番・MV以外の形式で探す", () => {
    expect(cleanVariables({ search: "", genre_in: [] })).toEqual({ format_in: DEFAULT_FORMATS, page: 1, perPage: 24 });
    expect(cleanVariables({ format_in: ["SPECIAL"] }).format_in).toEqual(["SPECIAL"]);
  });
  it("YouTube の公式PVだけを埋め込む", () => {
    expect(trailerEmbedUrl({ id: "abc123XYZ_-", site: "youtube" })).toBe("https://www.youtube-nocookie.com/embed/abc123XYZ_-");
    expect(trailerEmbedUrl({ id: "x1", site: "dailymotion" })).toBeNull();
    expect(trailerEmbedUrl({ id: "../evil?x=1", site: "youtube" })).toBeNull();
    expect(trailerEmbedUrl(null)).toBeNull();
  });
  it("原作の日本の漫画（小説は除く）だけを取り出す", () => {
    const title = { native: null, romaji: null, english: null };
    const got = sourceManga([
      { relationType: "SOURCE", node: { id: 1, type: "MANGA", format: "MANGA", title, countryOfOrigin: "JP" } },
      { relationType: "SOURCE", node: { id: 2, type: "MANGA", format: "NOVEL", title, countryOfOrigin: "JP" } },
      { relationType: "SEQUEL", node: { id: 3, type: "ANIME", format: "TV", title, countryOfOrigin: "JP" } },
      { relationType: "SOURCE", node: { id: 4, type: "MANGA", format: "MANGA", title, countryOfOrigin: "KR" } },
    ]);
    expect(got.map((m) => m.id)).toEqual([1]); // 小説・続編・海外作品は除く
  });
});

describe("quiz", () => {
  const allAnswers = Object.fromEntries(QUESTIONS.map((q) => [q.id, [q.options[0].id]]));

  const base: AnimeSummary & { tags: [] } = {
    id: 0,
    title: { native: null, romaji: null, english: null },
    coverImage: { large: null, color: null },
    format: "TV",
    status: "FINISHED",
    season: "SPRING",
    seasonYear: 2018,
    startDate: { year: 2018, month: 4, day: 1 },
    endDate: { year: 2018, month: 6, day: 30 },
    genres: [],
    averageScore: 75,
    popularity: 10000,
    episodes: 12,
    duration: 24,
    countryOfOrigin: "JP",
    tags: [],
  };

  it("全問答えると完了になる", () => {
    expect(isComplete({})).toBe(false);
    expect(isComplete(allAnswers)).toBe(true);
  });

  it("回答からプロフィールと検索条件を作る", () => {
    const p = buildProfile({ ...allAnswers, mood: ["hot", "laugh"] });
    expect(p.genres.Action).toBeGreaterThan(0);
    expect(p.genres.Comedy).toBeGreaterThan(0);
    expect(p.status).toBe("FINISHED");
    expect(p.length).toBe("short");
    const qs = candidateQueries(p);
    expect(qs.length).toBeGreaterThan(0);
    expect(qs[0].genre_in?.length).toBe(1);
    expect(qs[0].format_in).toEqual(["TV", "ONA"]);
    expect(qs[0].startDate_greater).toBe(20150000);
  });

  it("劇場版を選ぶと劇場版だけを探し、「放送中」の希望は使わない", () => {
    const p = buildProfile({ ...allAnswers, length: ["movie"], status: ["releasing"] });
    expect(p.status).toBeNull();
    expect(candidateQueries(p)[0].format_in).toEqual(["MOVIE"]);
  });

  it("好みに合う作品が上位になる", () => {
    const p = buildProfile({ ...allAnswers, mood: ["love"], length: ["any"] });
    const romance = { ...base, id: 1, genres: ["Romance"] };
    const horror = { ...base, id: 2, genres: ["Horror"] };
    const ranked = rankCandidates([[horror], [romance]], p);
    expect(ranked[0].id).toBe(1);
    expect(ranked[0].match).toBeGreaterThan(ranked[1].match);
    expect(ranked[0].reasons).toContain("恋愛");
  });

  it("話数の好みに合う作品が上位になる", () => {
    const p = buildProfile({ ...allAnswers, mood: ["love"], length: ["long"] });
    const short = { ...base, id: 1, genres: ["Romance"], episodes: 12 };
    const long = { ...base, id: 2, genres: ["Romance"], episodes: 50 };
    const movie = { ...base, id: 3, genres: ["Romance"], format: "MOVIE", episodes: 1 };
    const ranked = rankCandidates([[short, long, movie]], p);
    expect(ranked[0].id).toBe(2);
    expect(ranked[0].reasons).toContain("見ごたえ十分");
  });
});

describe("links", () => {
  it("SNS と重複を除いた公式リンク", () => {
    const links = officialLinks([
      { site: "Twitter", url: "https://x.com/a", type: "SOCIAL", language: null },
      { site: "Crunchyroll", url: "https://c/1", type: "STREAMING", language: "English" },
      { site: "Crunchyroll", url: "https://c/1", type: "STREAMING", language: "English" },
      { site: "Official Site", url: "https://o/1", type: "INFO", language: "Japanese" },
    ]);
    expect(links.map((l) => l.url)).toEqual(["https://o/1", "https://c/1"]);
  });
  it("配信サービスの検索リンクはタイトルを URL エンコードする", () => {
    const links = streamingSearchLinks("葬送のフリーレン");
    expect(links.length).toBeGreaterThanOrEqual(5);
    for (const l of links) expect(l.url).toContain(encodeURIComponent("葬送のフリーレン"));
  });
  it("原作漫画はマンガさがしの作品ページへ", () => {
    expect(mangaSiteLink(118586)).toBe("https://manga-finder-three.vercel.app/manga/118586");
  });
});

describe("rakuten", () => {
  it("formatVersion 1 と 2 の両方を読める（DVD の項目名にも対応）", () => {
    const v1 = normalizeRakutenItems({ Items: [{ Item: { title: "A", itemPrice: 5000, label: "アニプレックス", jan: "4534530000000" } }] });
    const v2 = normalizeRakutenItems({ Items: [{ title: "B", itemPrice: "0", artistName: "声優X" }] });
    expect(v1[0].title).toBe("A");
    expect(v1[0].itemPrice).toBe(5000);
    expect(v1[0].label).toBe("アニプレックス");
    expect(v1[0].jan).toBe("4534530000000");
    expect(v2[0].artist).toBe("声優X");
    expect(v2[0].itemPrice).toBeNull();
    expect(normalizeRakutenItems(null)).toEqual([]);
  });
  it("発売日の表示を整える", () => {
    expect(formatSalesDate("2020年04月03日頃")).toBe("2020年4月3日");
  });
  it("ディスクの巻数と種類を読む", () => {
    expect(discNumber("葬送のフリーレン Vol.1【Blu-ray】")).toBe(1);
    expect(discNumber("進撃の巨人 第3巻 DVD")).toBe(3);
    expect(discType("葬送のフリーレン Vol.1【Blu-ray】")).toBe("Blu-ray");
    expect(discType("葬送のフリーレン Vol.1 DVD")).toBe("DVD");
  });
  it("説明文からストーリー部分だけを取り出す", () => {
    const caption = "【商品仕様】初回特典つき\n【ストーリー】魔王を倒した勇者一行の、その後の物語。\n【スタッフ】監督：斎藤圭一郎";
    expect(extractStory(caption)).toBe("魔王を倒した勇者一行の、その後の物語。");
    expect(extractStory("見出しのない説明文です。")).toBe("見出しのない説明文です。");
  });
});

describe("rakuten discs", () => {
  const disc = (title: string, itemCaption = "", salesDate = "2024年01月01日"): RakutenDisc => ({
    title, itemCaption, salesDate, artist: "", label: "", itemUrl: "", largeImageUrl: "", jan: title, itemPrice: null,
  });

  it("同じ作品のディスクだけを発売順に選び、ストーリーの説明を使う", () => {
    const s = pickDiscs(
      [
        disc("葬送のフリーレン Vol.2【Blu-ray】", "【特典】ブックレット封入、ノンクレジットOP収録。ここにはストーリーがない説明文です。", "2024年02月01日"),
        disc("フリーレン ライブ映像", "【ストーリー】関係のない商品の説明文です。選ばれてはいけない説明文ですよ。"),
        disc("葬送のフリーレン Vol.1【Blu-ray】", "【ストーリー】魔王を倒した勇者一行の、その後の物語。エルフの魔法使いフリーレンの旅が始まる。", "2024年01月01日"),
      ],
      "葬送のフリーレン",
    );
    expect(s.discs.map((b) => b.title)).toEqual(["葬送のフリーレン Vol.1【Blu-ray】", "葬送のフリーレン Vol.2【Blu-ray】"]);
    expect(s.caption).toContain("エルフの魔法使い");
    expect(s.captionFrom).toBe("葬送のフリーレン Vol.1【Blu-ray】");
  });

  it("特典の案内だけの説明文はあらすじに使わない", () => {
    const s = pickDiscs([disc("ONE PIECE 1", "【特典】ブックレット封入・特製ケース仕様。数量限定の特典つきの商品となっております。")], "ONE PIECE");
    expect(s.discs).toHaveLength(1);
    expect(s.caption).toBeNull();
  });

  it("見つからないときは空", () => {
    expect(pickDiscs([], "なにか")).toEqual({ discs: [], caption: null, captionFrom: null });
  });
});
