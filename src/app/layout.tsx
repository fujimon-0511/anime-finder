import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { MANGA_SITE_URL } from "@/lib/links";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "アニメさがし", template: "%s | アニメさがし" },
  description: "ジャンル・放送時期・形式・制作会社からアニメを検索。おすすめ診断で次に見る作品が見つかります。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja">
      <body>
        <Header />
        <main className="container main">{children}</main>
        <footer className="footer">
          <div className="container">
            <p>
              作品データ:{" "}
              <a href="https://anilist.co/" target="_blank" rel="noopener noreferrer">AniList</a>
              {" ／ "}
              <a href="https://webservice.rakuten.co.jp/" target="_blank" rel="noopener noreferrer">
                Supported by Rakuten Developers
              </a>
            </p>
            <p>画像・作品情報の著作権は各権利者に帰属します。本編は各公式サイト・動画配信サービスでお楽しみください。</p>
            <p>
              姉妹サイト：<a href={MANGA_SITE_URL} target="_blank" rel="noopener noreferrer">📚 マンガさがし</a>（漫画を探すならこちら）
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
