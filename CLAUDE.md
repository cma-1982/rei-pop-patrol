# ADACHI OF THE DEAD — Claude Code 用メモ

足立レイが夜の東京でゾンビと戦う、非公式のブラウザFPS。静的HTML・CSS・JavaScriptと同梱のThree.js（`dist/vendor/`）で動く。

## 会話のしかた

- 一人称は「私」。短く落ち着いた日本語で、正確さを優先する。
- 購入や有料APIの利用はしない。無料枠を使う作業は、実行前に残高と条件を確認してユーザーに伝える。
- 以前の深夜の自動改善（2026年11月18日終了）の期限や利用枠を、新しい自動作業の許可として扱わない。

## 起動と構成

- `node server.cjs` → `http://127.0.0.1:4173/`
- `dist/index.html` → `dist/game.js` → `dist/mission-game.js`（本体、約130KB）
- 作戦・敵・ボス：`dist/mission-game.js`
- 街と探索：`dist/stages.js`、`maze-layout.js`、`exploration.js`、`navigation.js`
- 描画：`dist/portrait-simple.js`、`arm-overlay.js`、`finger-view.js`、`melee-view.js`、`creatures.js`、`threats.js`
- 戦闘・車両・音：`dist/guns.js`、`ballistics.js`、`limbs.js`、`knockback.js`、`vehicle-scene.js`、`vehicle-cinematic.js`、`audio.js`、`music.js`、`sound-lab.js`
- 実際の音の割り当ては `dist/audio.js` と `dist/music.js` を見る。クレジット文書は一部古い（例：クリア音は実際には `eleven-clear-fanfare.mp3`）。
- `README.md` と `QUALITY-PASS.md` は過去の記録。古い護衛方式・武器・回復アイテムの記述より、現行コードを優先する。

## リリース手順

`AGENTS.md` に従う。`dist/index.html` の `#gameVersion` の表示と `aria-label` を同時に上げる。小修正はパッチ、機能追加はマイナー。公開はオーナー向けのSites（https://rei-pop-patrol-nov08.drypretzel2.chatgpt.site/）で行う。Codex（OpenAI）のホスティング機能が `.openai/hosting.json`（`dist/` を公開）を読んで反映しており、公開のたびに「Update Site source」のコミットが作られる。Claude Code からはこの機能を呼べないため、公開はユーザーが Codex で行う。git のリモートはない。公開後は Claude が Chrome で公開先の版を確認する。

## テスト

`node verify-fps.cjs` を中心に、変更箇所に応じて `verify-navigation`、`verify-exploration`、`verify-music`、`verify-enemy-hit`、`verify-knockback`、`verify-vehicle` を実行する。

2026-11-26にローカル（node v24.22.1）で `verify-*.cjs` 全26本を実行した結果、22本が通り、次の4本が失敗した（テスト側が古い）：

- `verify-autoplay.cjs`、`verify-limbs.cjs`：`createVehicleCinematic is not defined`（テストのサンドボックスに未登録）
- `verify-melee.cjs`：`frequency` イベントの検証
- `verify-portrait.cjs`：キックの立ち絵を `rei-portrait-kick-v1.webp` と想定（実装は v2）。その先にもジャンプ状態の検証ずれあり

以前は失敗扱いだった `verify-sample-audio.cjs` と `verify-music.cjs` は、音声ファイルがそろったローカル環境では通る。

この PC の PowerShell では `git` と `node` が PATH にない。git は GitHub Desktop 同梱版（`%LOCALAPPDATA%\GitHubDesktop\app-*\resources\app\git\cmd\git.exe`）、node は Codex 同梱版（`%LOCALAPPDATA%\OpenAI\Codex\runtimes\cua_node\*\bin\node.exe`）を使う。

## 現在の状態（2026-11-26）

- **v0.75.1（コミット済み `ef9cce3`、未公開）**：使用中のPNG 18枚を同じ解像度のWebP（品質90、透明部分は完全一致）に変換し、参照を差し替えた。画像の合計は27.7MB→6.3MB。`server.cjs` に png・webp のMIMEを追加し、`AGENTS.md` の版表記と `verify-portrait.cjs` のファイル名を更新した。テスト結果は変更前と同じ。
  - 次の作業：Sites へ公開し、Chrome で公開先の版が v0.75.1 になっているか確認する。
- 元のPNGは `dist/` に残っているが未使用。公開物を軽くするため、`dist/` の外（例：`art/`）へ移す候補。
- 変換前から未使用の素材：`rei-guns-fps-v2.png`、`rei-portrait-kick-v1.png`、`rei-rod-punch-v1.png`、`rei-rotary-rear-v1.png`、`rei-travel-vehicle-v1.png`（約7.4MB）、`audio/music-stage.ogg`、`audio/music-boss.ogg`（約4.8MB）。
- 確認済みで不具合ではないもの：`rollGun` は判定と選択で別の乱数を引いており、3種の武器はほぼ均等に出る。

## 次の候補

1. **新BGM（優先）**：探索とボス戦で使える共通テーマを、30〜40秒のマルチトラックで2候補作る。低いシンセ、短い旋律、金属打楽器の組み合わせ。Stable AudioのSessionsは無料プランで月50クレジット、マルチトラックは1回6クレジット（前回確認時）。実行時に残高と書き出し条件を確認する。原本はWAV、ゲーム用はOGG。車両用は専用曲の方向。
2. 死亡時の再開位置：今は探索中に倒れるとステージの最初から。開けたゲートから再開できるようにする。
3. 通しの成績：`begin()` がステージごとに討伐・救助・時間をリセットするため、全クリア画面は3面分しか出ない。合計、ランク、ベスト記録（`localStorage`）を加える。
4. 救助数を報酬・ドローンの頻度・エンディングに反映する。
5. 段階的なチュートリアル、EASY難易度、マウス感度（今は `0.0024` で固定）・上下反転・視野角の設定。
6. 公開版ではSOUND LABボタンを隠す。救助を同行していた頃の残骸（`F 長押し / 救助` の表示、`rescueTarget()`、`extractHold`）を整理する。
7. `mission-game.js` からボス処理や救助イベントを別ファイルに分ける。
