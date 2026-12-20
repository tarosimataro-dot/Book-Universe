# 本の図解サービス（検証版）

設計書：「本の図解サービス 本番実装設計書（v0.1）」。いまは進め方の「1. 土台」。

## 動かす

```bash
npm install
npm run dev        # http://localhost:3000/admin
npm test           # 図解の自動チェック・DBの権限を確かめる
```

Supabase の契約前でも動くように、既定では手元のPostgres（PGlite、`.local/pgdata`）を使う。
初回起動時に `supabase/migrations` と `supabase/seed.sql` を流す。やり直すときは `npm run db:reset`。

## 中身

| 場所 | 中身 |
| --- | --- |
| `supabase/migrations/0001_init.sql` | テーブル・公開の制約・権限（RLS） |
| `supabase/seed.sql` | 試作206冊の初期データ（自動生成。すべて下書き） |
| `src/lib/diagram/` | 図解の描画関数（試作の型テンプレート12種と自動チェックを移植） |
| `src/lib/thinking.ts` | 思考の型 v0 と、図解の型との対応 |
| `src/app/admin/` | 管理画面（一覧・確認して公開・思考の型の確定） |
| `scripts/extract-prototype.cjs` | 試作から `data/prototype-seed.json` を書き出す |
| `scripts/build-seed.ts` | JSON から `seed.sql` を作る（図解の自動チェックも走らせる） |

## 決まりごと

- 試作から入れた中身はすべて「下書き・出典=試作」。人が確認するまで読者には見えない。
- 自動チェックを通らない図はデータベースの制約で公開できない。図解のない本も公開しない。
- 思考の型は図解の型からの自動割り当てを初期値にし、確認者が確定する。直した件数は `source='human'` で数える。

## 本番（Supabase ＋ Vercel）

環境変数（Vercel の Project Settings → Environment Variables）：

| 名前 | 値 |
| --- | --- |
| `DATA_MODE` | `supabase` |
| `DATABASE_URL` | Supabase の接続文字列（Connect → Transaction pooler、ポート 6543） |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase の Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase の anon（public）キー |
| `SETUP_TOKEN` | 初回セットアップ用の合言葉。終わったら消す |

初回だけ：

1. Supabase の Authentication → Users → Add user で、自分のメールの利用者を作る（Auto Confirm）。
2. `https://<VercelのURL>/api/setup?token=<SETUP_TOKEN>&editor=<自分のメール>` を開く。テーブル・初期データが入り、自分が作り手になる。
3. Vercel から `SETUP_TOKEN` を消して再デプロイする（セットアップの入口が閉じる）。
4. `/login` でメールにリンクを送ってログインする。

管理画面はサーバーからデータベースに直接つなぐ（RLS を通らない）。そのため、画面と操作の入口で「作り手か」を必ず確かめている（`src/lib/auth.ts`）。
