# 🌤️ 天気予報アプリ

OpenWeatherMap API を使った天気予報 Web アプリです。  
任意の場所または現在地の天気（気温・天気・湿度・降水確率）を最大5日間表示できます。

---

## 📋 機能

- **場所の検索**: 都市名（日本語・英語）で場所を検索
- **現在地取得**: ブラウザの位置情報で自動取得
- **日付カレンダー**: 今日から4日後まで日付を選択
- **天気情報の表示**:
  - 気温（現在・最高・最低）
  - 天気の状態（絵文字アイコン + テキスト）
  - 湿度
  - 降水確率
  - 時間別予報（3時間ごと）

---

## 🚀 セットアップ手順

### 必要なもの

- [Node.js](https://nodejs.org/) v18 以上（`node -v` で確認）
- [npm](https://www.npmjs.com/) v8 以上（`npm -v` で確認）
- [Git](https://git-scm.com/)
- [GitHub アカウント](https://github.com/)
- [Vercel アカウント](https://vercel.com/)（GitHub アカウントで登録可能）
- OpenWeatherMap API キー（取得方法は下記参照）

---

## 🔑 OpenWeatherMap API キーの取得

1. [OpenWeatherMap](https://openweathermap.org/) にアクセスし、**Sign Up** でアカウント作成
2. メール認証を完了する
3. ログイン後、右上のアカウント名 → **My API keys** をクリック
4. デフォルトのキーをコピー（または「Generate」で新しいキーを作成）
5. **注意**: 新規作成後、API キーが有効になるまで最大10分かかります

---

## 💻 ローカルでの起動方法

### 1. リポジトリをクローン

```bash
git clone https://github.com/<あなたのユーザー名>/weather-forecast.git
cd weather-forecast
```

### 2. パッケージをインストール

```bash
npm install
```

### 3. 環境変数ファイルを作成

プロジェクトのルートに `.env.local` ファイルを作成します。

```bash
cp .env.local.example .env.local
```

次に `.env.local` をテキストエディタで開き、取得した API キーを入力します。

```
OPENWEATHER_API_KEY=ここにAPIキーを貼り付ける
```

> ⚠️ `.env.local` は `.gitignore` に含まれているため、Git にコミットされません。API キーが公開されることはありません。

### 4. 開発サーバーを起動

```bash
npm run dev
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開くと表示されます。

---

## 🌐 GitHub リポジトリの作成とプッシュ

### 1. GitHub でリポジトリを作成

1. [GitHub](https://github.com/) にログイン
2. 右上の **+** → **New repository** をクリック
3. Repository name: `weather-forecast`（任意）
4. **Public** または **Private** を選択
5. **「Initialize this repository with a README」のチェックは外す**
6. **Create repository** をクリック

### 2. ローカルリポジトリを GitHub に接続してプッシュ

```bash
git init
git add .
git commit -m "初回コミット: 天気予報アプリ"
git branch -M main
git remote add origin https://github.com/<あなたのユーザー名>/weather-forecast.git
git push -u origin main
```

---

## ☁️ Vercel へのデプロイ

### 1. Vercel にログイン

[Vercel](https://vercel.com/) にアクセスし、**「Continue with GitHub」** でログイン。

### 2. プロジェクトをインポート

1. ダッシュボードで **「Add New Project」** をクリック
2. GitHub のリポジトリ一覧から `weather-forecast` を選択
3. **「Import」** をクリック

### 3. 環境変数を設定（重要）

デプロイ設定画面の **「Environment Variables」** セクションで以下を入力します：

| Name | Value |
|------|-------|
| `OPENWEATHER_API_KEY` | 取得した API キー |

> ⚠️ ここで設定した環境変数は Vercel のサーバー内でのみ使われ、ブラウザには一切公開されません。

### 4. デプロイ

**「Deploy」** ボタンをクリック。数分後に URL が発行されます（例: `https://weather-forecast-xxx.vercel.app`）。

### 5. 環境変数を後から変更する場合

1. Vercel ダッシュボード → プロジェクトを選択
2. **Settings** タブ → **Environment Variables**
3. 変更後、**Deployments** タブ → **「Redeploy」** でリデプロイ

---

## 🗂️ プロジェクト構成

```
weather-forecast/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── weather/route.ts   # 天気データAPI（サーバー側）
│   │   │   └── geocode/route.ts   # 場所検索API（サーバー側）
│   │   ├── globals.css            # グローバルスタイル
│   │   ├── layout.tsx             # レイアウト
│   │   └── page.tsx               # メインページ
│   ├── components/
│   │   └── WeatherApp.tsx         # 天気アプリ本体（クライアント）
│   ├── lib/
│   │   └── utils.ts               # ユーティリティ関数
│   └── types/
│       └── weather.ts             # TypeScript 型定義
├── .env.local                     # 環境変数（Git 管理外・自分で作成）
├── .env.local.example             # 環境変数のサンプル
└── README.md
```

---

## 🔒 API キーのセキュリティについて

このアプリでは、API キーを安全に扱うために以下の設計をしています：

- **サーバーサイド API**: `/api/weather` と `/api/geocode` は Next.js の API ルートとして実装されており、API キーはサーバー側（Vercel のサーバー）でのみ使われます
- **ブラウザ非公開**: `OPENWEATHER_API_KEY` は `NEXT_PUBLIC_` プレフィックスがないため、ブラウザには一切送信されません
- **`.env.local` の管理**: `.gitignore` で除外済みのため、Git にコミットされません

---

## 🛠️ 使用技術

| 技術 | 説明 |
|------|------|
| [Next.js 16](https://nextjs.org/) | React フレームワーク（App Router） |
| [TypeScript](https://www.typescriptlang.org/) | 型安全な JavaScript |
| [Tailwind CSS v4](https://tailwindcss.com/) | ユーティリティファーストCSS |
| [react-day-picker v10](https://daypicker.dev/) | カレンダーコンポーネント |
| [date-fns v4](https://date-fns.org/) | 日付操作ライブラリ |
| [OpenWeatherMap API](https://openweathermap.org/api) | 天気データ API（無料プラン対応） |
| [Vercel](https://vercel.com/) | ホスティング・デプロイ |

---

## ❓ よくある質問

**Q: 天気が表示されない**  
A: `.env.local` の API キーが正しいか確認してください。新規作成したキーは有効化に最大10分かかります。

**Q: 現在地が取得できない**  
A: ブラウザのアドレスバー付近に表示される「位置情報へのアクセス許可」を「許可」にしてください。

**Q: ビルドエラーが出る**  
A: `node_modules` を削除して `npm install` を再実行してください。

```bash
# Windows (PowerShell)
Remove-Item -Recurse -Force node_modules
npm install

# Mac / Linux
rm -rf node_modules
npm install
```
