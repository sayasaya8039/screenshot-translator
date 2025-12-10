# Screenshot Translator

スクリーンショットや画像からテキストを抽出し、翻訳・要約するChrome拡張機能です。

## 機能

- 現在のタブをキャプチャして解析
- クリップボードから画像を貼り付けて解析
- 画像内のテキストを抽出（原文）
- 日本語への翻訳
- 内容の要約（3行）
- 各セクション（原文・翻訳・要約）を個別にコピー可能

## 対応AIプロバイダー

- **OpenAI** - GPT-4o
- **Google Gemini** - Gemini 2.0 Flash

## インストール

1. このリポジトリをクローンまたはダウンロード
2. Chromeで `chrome://extensions` を開く
3. 「デベロッパーモード」を有効化
4. 「パッケージ化されていない拡張機能を読み込む」をクリック
5. ダウンロードしたフォルダを選択

## 設定

1. 拡張機能のアイコンをクリック
2. 歯車アイコンから設定画面を開く
3. 使用するAIプロバイダーを選択
4. 対応するAPIキーを入力して保存

### APIキーの取得

- **OpenAI**: [OpenAI Platform](https://platform.openai.com/api-keys)
- **Google Gemini**: [Google AI Studio](https://aistudio.google.com/app/apikey)

## 使い方

1. 翻訳したい画像が表示されているページを開く
2. 拡張機能のアイコンをクリック
3. 「現在のタブをキャプチャ」または「クリップボードから貼り付け」を選択
4. 解析結果が表示される
5. 必要なセクションの「コピー」ボタンで内容をコピー

## ファイル構成

```
screenshot-translator/
├── manifest.json          # 拡張機能マニフェスト
├── background/
│   └── background.js      # Service Worker
├── popup/
│   ├── popup.html         # ポップアップUI
│   ├── popup.js           # ポップアップロジック
│   └── popup.css          # ポップアップスタイル
├── options/
│   ├── options.html       # 設定画面UI
│   ├── options.js         # 設定画面ロジック
│   └── options.css        # 設定画面スタイル
├── lib/
│   ├── openai.js          # OpenAI API連携
│   ├── gemini.js          # Gemini API連携
│   └── storage.js         # 設定保存
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

## 必要な権限

- `activeTab` - 現在のタブをキャプチャ
- `storage` - 設定の保存
- `clipboardRead` - クリップボードからの画像読み取り

## ライセンス

MIT License
