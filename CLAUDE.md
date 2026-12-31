# ADACHI OF THE DEAD — Claude Code 用メモ

足立レイが夜の東京でゾンビと戦う、非公式のブラウザFPS。静的HTML・CSS・JavaScriptと同梱のThree.js（`dist/vendor/`）で動く。

## 会話のしかた

- 一人称は「私」。短く落ち着いた日本語で、正確さを優先する。
- 購入や有料APIの利用はしない。無料枠を使う作業は、実行前に残高と条件を確認してユーザーに伝える。
- 以前の深夜の自動改善（2026年11月18日終了）の期限や利用枠を、新しい自動作業の許可として扱わない。

## 公開の状況（2026-12-31）

v0.84.0（`a90c791`）まで公開済み。それより後の版が公開済みかどうかは、`git status -sb` と公開先の版表示で確かめる。`main` への push は一般公開になるので、ユーザーの了承を得てから行い、公開後に版を確認する。

人が遊んで確かめることが残っている：立ち絵が縮む間合い、ランクの基準、再開地点からの難しさ、看板や光の強さ、音。ユーザーが外出中やリモートのときは、PCから音を出さない。

滑らかさは確認済み。RTX 4060・2560×1440・ミュートしたheadless Chromeで、v0.75.2・v0.80.0・v0.81.0 のどれもほぼ60fps。

## 起動と構成

- `node server.cjs` → `http://127.0.0.1:4173/`
- `dist/index.html` → `dist/game.js` → `dist/mission-game.js`（本体、約130KB）
- 作戦・敵・ボス・再開地点：`dist/mission-game.js`
- 通しの成績とランク：`dist/campaign.js`
- 地区ごとの街並み：`dist/district-dressing.js`
- 街と探索：`dist/stages.js`、`maze-layout.js`、`exploration.js`、`navigation.js`
- 描画：`dist/portrait-simple.js`、`arm-overlay.js`、`finger-view.js`、`melee-view.js`、`creatures.js`、`threats.js`
- 戦闘・車両・音：`dist/guns.js`、`ballistics.js`、`limbs.js`、`knockback.js`、`vehicle-scene.js`、`vehicle-cinematic.js`、`audio.js`、`music.js`、`sound-lab.js`
- 実際の音の割り当ては `dist/audio.js` と `dist/music.js` を見る。クレジット文書は一部古い（例：クリア音は実際には `eleven-clear-fanfare.mp3`）。
- `README.md` と `QUALITY-PASS.md` は過去の記録。古い護衛方式・武器・回復アイテムの記述より、現行コードを優先する。

## リリース手順

`AGENTS.md` に従う。`dist/index.html` の `#gameVersion` の表示と `aria-label` を同時に上げる。小修正はパッチ、機能追加はマイナー。公開先は GitHub Pages（https://cma-1982.github.io/rei-pop-patrol/、一般公開、SNS での紹介用）。`main` に push すると `.github/workflows/pages.yml` が `dist/` だけを公開する。Claude がコミットして push し、Actions の完了後に Chrome で公開先の版を確認する。`dist/` に置いたものはすべて公開されるので、未使用の素材や原本は `art/` に置く。SNS カード用に `dist/index.html` の OGP タグと `dist/og-image.png`（1200×630）がある。

以前の公開先は Codex（OpenAI）のホスティング機能によるオーナー向けの Sites（https://rei-pop-patrol-nov08.drypretzel2.chatgpt.site/、設定は `.openai/hosting.json`）。Claude Code からは操作できない。消さずに残しているが、更新はしていない。

## テスト

`node verify-fps.cjs` を中心に、変更箇所に応じて `verify-campaign`、`verify-checkpoint`、`verify-district-dressing`、`verify-portrait-size`、`verify-navigation`、`verify-exploration`、`verify-music`、`verify-enemy-hit`、`verify-knockback`、`verify-vehicle`、`verify-creatures`、`verify-controls`、`verify-rescue-effects`、`verify-difficulty`、`verify-preferences`、`verify-guide`、`verify-hit-direction`、`verify-display`、`verify-story`、`verify-upgrades` を実行する。

2027-01-01に、古くなっていた4本（`verify-autoplay`・`verify-limbs`・`verify-melee`・`verify-portrait`）を今の実装に合わせ、ローカルでは全本が通る。クラウドでは音声ファイルが必要な `verify-sample-audio`・`verify-music`・`verify-melee` が失敗することがある。`verify-autoplay.cjs` は自動操縦で1ステージを遊ぶ。`node verify-autoplay.cjs 1 713` のように、ステージ（0〜2）と乱数の種を渡せる。操縦は単純なので、負けても不具合とは限らない。

`verify-fps.cjs` などのテストは `mission-game.js` の import を取り除いて動かすので、新しいモジュールを import したら、各テストのサンドボックスにも登録する。

この PC の PowerShell では `git` と `node` が PATH にない。git は GitHub Desktop 同梱版（`%LOCALAPPDATA%\GitHubDesktop\app-*\resources\app\git\cmd\git.exe`）、node は Codex 同梱版（`%LOCALAPPDATA%\OpenAI\Codex\runtimes\cua_node\*\bin\node.exe`）を使う。

## 現在の状態（2026-12-31）

- **v0.75.1（コミット済み `ef9cce3`）**：使用中のPNG 18枚を同じ解像度のWebP（品質90、透明部分は完全一致）に変換し、参照を差し替えた。画像の合計は27.7MB→6.3MB。`server.cjs` に png・webp のMIMEを追加し、`AGENTS.md` の版表記と `verify-portrait.cjs` のファイル名を更新した。テスト結果は変更前と同じ。
- **v0.75.2**：GitHub Pages への移行。未使用の PNG 23枚（WebP の原本18枚と、変換前から未使用の5枚）と `music-stage.ogg`・`music-boss.ogg` を `art/` へ移し、`dist/` は 471ファイル・約25MB になった。Pages 用のワークフロー、OGP タグ、サムネイルを追加した。
- **v0.76.0（2026-12-25）**：3ステージ通しの成績を追加した。集計とランク判定とベスト記録は `dist/campaign.js` にある。中間のクリア画面に通算の救助・討伐・時間を出す。全クリア画面には地区別の表、再出撃の回数と時間、合計、ランク、ベスト記録（`localStorage` の `adachi-campaign-best-v1`）を出す。合計時間には、やられた挑戦の時間も含める。ボス戦の再試行では、チェックポイント以降の分だけを足す。ランクは S＝9人救助・再出撃なし、A＝7人以上・1回以内、B＝5人以上・3回以内、それ以外は C。ヘッドショット数は命中回数なのでランクには使わない。TEST MODE を使った回と、途中から始めた回は記録しない。サンドボックスで動かすテスト（`verify-fps`・`verify-autoplay`・`verify-limbs`）に `campaign.js` を登録した。ゲーム画面の確認は、クラウド上の音を出さないheadless Chromeで行った。
- **v0.77.0（2026-12-31）**：渋谷のステージと、全ステージの敵の見た目を作り直した。街の装飾は `dist/district-dressing.js` にまとめ、`DISTRICT_STYLE` に設定がある地区だけに適用する。追加したものは、外周の高層ビル群、スクランブル交差点、壊れた大型ビジョンの塔（`fog:false` で霧の中でも光る）、屋上に支えられた高架と脱線車両、通り沿いの1階の店構え（シャッター・営業中の店・荒らされた店など8種類を重み付きで選ぶ）、上の階の窓、縦看板、ネオン帯、屋上設備、上の階の張り出し、看板の下の光だまり、建物の間の電線。どれも当たり判定は持たない。テクスチャはキャンバスで描き、1地区あたりのアトラスは4枚。加算光・電線・点滅する看板以外は `static-batch` でまとめて描く。描画呼び出しの増加は、同じ位置で比べて約5〜8%。渋谷では霧を `24〜108` に広げ、`stages.js` で地区ごとに霧の範囲を設定し直す（それ以外は従来の `22〜75`）。敵は `body()` を作り直し、くすんだ肌、光る黄色い目、開いた口と歯、血、破れた服、傾いた頭にした。種類ごとに体形も変えた（フランカーは細身でフードと爪、スピッターは光る喉袋と膨れた腹、チャージャーは肩の装甲と骨の角、ランナーは細身でフード、ヘビーは防護ベストとヘルメット）。生存者は従来どおり明るい服と暗い目。
- **v0.78.0（2026-12-31）**：新宿と浅草にも `district-dressing.js` の装飾を広げた。地区ごとの色・光・地面・店・看板・空の高さは `DISTRICT_STYLE`、目印は `shibuya()`・`shinjuku()`・`asakusa()` で作る。新宿は燃える双塔、倒れかかった高層ビル、ネオンのアーチ「新宿夜光街」、路面の赤い亀裂、舞う火の粉。浅草は雷門風の提灯の門、五重塔、遠くの電波塔、石畳、瓦屋根、軒の提灯、降る灰。環境光と平行光の色も地区ごとに変える（車両戦は別シーンなので変わらない）。敵には地区ごとの色を付けた（新宿は焦げと火の筋、浅草は灰。`districtTint`・`districtMarks`）。アーチと門の柱だけは当たり判定を持つ。ボスが飛び乗る屋上（`roofHeight` あり）には物を置かない。縦看板の裏面が鏡文字だった点と、重なった壁の店構えのちらつきは全地区で直した。`verify-district-dressing.cjs` は、ランダムな迷路45個で最初の鍵とゲートまで歩けることを確かめる。
- **v0.79.0（2026-12-31）**：右下の立ち絵を戦闘中だけ約半分に縮める。普段は大きいまま（ユーザーの希望）。判定は `threatInView()`：4m以内の敵、15m以内で壁に遮られていない敵、またはボス戦。敵が見えなくなってから2.5秒で元に戻る。状態は `.rei-monitor` の `data-combat`、大きさは `style.css` の末尾。テストは `verify-portrait-size.cjs`。
- **v0.80.0（2026-12-31）**：探索中に倒れても、最後の到達点から再開できる。到達点は、車両に乗ったとき（車両戦から）、車両を降りたとき、ゲート2・3を開けたとき。`saveGateCheckpoint()` が保存し、`retryGate()` が復元する。討伐数・救助・弾薬・ミサイル・時間は到達時点へ戻り、HPは全回復、迷路は同じもの（`scenery.set(index, variant)`）。再出撃の回数には数える。「このステージの最初から」も選べる。車両を降りた地点が車両と壁で囲まれ、進行不能になる迷路が約1割あった不具合を直した（`stages.js` の `usable()` と `placeAtArrival()`）。1人目の生存者を助けずに車両で進んだときに、戻れない場所の生存者が目的地のままになる点も直した。テストは `verify-checkpoint.cjs`（壊せる木箱の壁は壊してから経路を調べる）。
- **v0.81.0（2026-12-31）**：ゾンビ以外の敵の見た目を作り直した。小型のクモと鳥、TOWER WEAVER、ASH RAPTOR は `dist/creatures.js`、CROSSING COLOSSUS の衣装は `dist/boss-style.js`。クモは焦げた殻と節の間の火、TOWER WEAVER は背中に崩れたビル、鳥は骨と灰と胸の残り火、ASH RAPTOR は燃える羽としめ縄、COLOSSUS は信号機の頭と横断歩道の胸板。関節の位置・頭と胴の当たり判定は変えない（手足は部品の形で判定するので、羽と脚の判定は見た目に合わせて少し変わる）。TOWER WEAVER の背中のビルだけ胴の判定を足した（`extraBounds`）。光る部分は攻撃の予備動作で明るくなる。四角錐の部品は `actor-batch.js` でまとめて描く。テストは `verify-creatures.cjs`。
- **v0.82.0（2026-12-31）**：効果音を見直した。割り当ては `dist/audio.js` の `sampleEvents`（素材・音量・速さ・遅れ・長さ・開始位置）。素材の頭の無音を開始位置で飛ばし、散弾銃の約0.1秒の遅れをなくした。連射銃を大きく、薬莢を小さくした。同じ瞬間の同じ音は3回までで、2回目以降は半分ずつ小さくする。音ごとに同時発音数の上限（`VOICES`）と音程の揺れ（`DRIFT`）を設定した。ボスの咆哮、クモと鳥の攻撃、小型の敵の攻撃予告、キック、装填完了、ミサイル充填完了、生存者の被弾、鍵の入手、作戦失敗に専用の音を割り当てた（すべて同梱済みの素材）。一時停止で鳴っている効果音を消す（`hush()`）。数値で測って調整し、ユーザーが試聴して公開した。
- **v0.82.1（2026-12-31）**：木箱の壁とゴミ箱への着弾音・破壊音を小さく短くし（`wood_hit`・`bin_hit`・`crate_break`・`bin_break`）、着弾音は0.11秒に1回までにした（`MIN_GAP`）。壊れる瞬間は破壊音だけを鳴らす。普通の壁への着弾には、もともと音がない。
- **v0.83.0（2026-12-31）**：細かい演出を足した。`dist/impact-fx.js` に、壁の弾痕と火花、発砲の光、爆発の焦げ跡と煙、着地の土ぼこりをまとめた。数の上限が固定で、ライトの数も変えない。弾痕は、付いた壁（敵が突き破る壁など）が消えると一緒に消える。連射銃の発砲の光は、点滅にならないよう弱く保つ。ほかに、着地の沈み込み（`landDip`）、横移動の傾き（`lean`）、HP30未満で画面の縁が赤くなる `#lowPower`、連射中の煙の削減、爆発の火球の描き直し。「揺れ OFF」では沈み込み・傾き・赤い縁の明滅を止める。テストは `verify-impact-fx.cjs`。
- **v0.84.0（2026-12-31）**：PAUSE画面に操作設定（マウス感度・視野角・上下反転・初期値に戻す）を追加した。処理は `dist/controls.js`、保存先は `localStorage` の `adachi-controls-v1`。感度は×0.2〜3（×1が従来の速さ）、視野角は縦60〜90°（従来は72°）で、ダッシュ中は従来どおり5°広がる。視野角を変えても腕と銃口が画面の同じ位置に出るよう、`viewRig` で拡大率を補正する。車両の銃座戦には反映しない。再開ボタンを操作説明の上へ移し、PAUSE画面をHUDより手前に出した。テストは `verify-controls.cjs`。
- **v0.85.0（2027-01-01）**：救助した人数を、ボス戦の補給ドローンとエンディングに反映した。ドローンはそのステージの救助人数で決まる（`dist/boss-supply.js` の `SUPPLY_SCHEDULE`。初回／間隔が、0人は従来と同じ18／38秒、3人は9／22秒）。人数はボス戦が始まった時点で読むので、再試行でも保たれる。エンディングは3ステージの合計で5通り（9人・6〜8人・3〜5人・1〜2人・0人）。文と絵は `dist/ending.js`。絵には救助した人数だけ人が並び、残りは小さな灯りになる。クリア画面はHUDより手前に出し、次へ進むボタンは常に見えるようにした。テストは `verify-rescue-effects.cjs`。
- **v0.86.0（2027-01-01）**：難易度 EASY を追加した。数値は `dist/difficulty.js` の `DIFFICULTIES`。機体と車両の受けるダメージが半分になり、救助の制限時間は20秒から32秒になる。NORMALは従来と同じ。タイトル画面のほか、PAUSE画面でも進行を失わずに切り替えられる。選択は `localStorage` の `adachi-difficulty-v1` に保存する。一度でもEASYを使った回は、別のベスト記録（`adachi-campaign-best-easy-v1`）に入る。NORMALで2回倒れると、EASYの案内を出す。テストは `verify-difficulty.cjs`。
- **v0.87.0（2027-01-01）**：効果音とBGMの音量をPAUSE画面で変えられるようにした。「揺れ」「BGM」「音」の切り替えも次回に引き継ぐ（`dist/preferences.js`、`localStorage` の `adachi-preferences-v1`。BGM音量だけは従来の `adachi-bgm-volume`）。OSで動きを減らす設定にしている人は、最初から「揺れ OFF」になる。SOUND LAB は調整用なので、ローカルサーバーか、URLに `?lab` を付けたときだけ出す。救助した人を連れて歩いていた頃の残骸（`#interactPrompt`・`rescueTarget()`・`extractHold` など）を消した。テストは `verify-preferences.cjs`。
- **v0.88.0（2027-01-01）**：はじめて遊ぶ人向けの操作ガイドを追加した（`dist/guide.js`）。移動・射撃・近接・ダッシュ・地図を1つずつ左上に出し、実際に操作すると次へ進む。全部終えるか、100秒遊ぶと消え、次回からは出ない（`localStorage` の `adachi-guide-done-v1`）。TEST MODE、車両、一時停止の間は出さない。タッチ操作だけの端末では、タイトル画面にPCで開くよう案内する。タイトルと結果の画面では、体力・弾数・方位の表示を隠す。テストは `verify-guide.cjs`。
- **v0.89.0（2027-01-01）**：通路をふさぐ木箱の壁に初めて近づくと、壊せることを知らせる（`hintCrateWall()`、ステージごとに1回）。PAUSE画面に「タイトルへ戻る」を足した（進行が失われるので2回押す）。全クリア画面に、ランク・救助・討伐・時間・結末を文章でコピーする「結果をコピー」を足した（`campaign.js` の `shareText()`。記録に残らない回では出さない）。`dist/favicon.svg` を追加した。`verify-autoplay.cjs` の自動操縦は、道がないときに木箱の壁を壊して進む。直す前に「進行不能」に見えた回は、すべてこの壁が原因だった。
- **v0.90.0（2027-01-01）**：攻撃を受けた方向を、照準のまわりの赤い弧で示す（`dist/hit-direction.js`）。1.3秒で消え、振り向くと弧も動く。足元の炎と、つかまれている間のダメージには出ない。STARTボタンは読み込みが終わるまで押せない（`dist/game.js`）。WebGLが使えないときと読み込みに失敗したときは、理由と対処をタイトル画面に出す。テストは `verify-hit-direction.cjs`。
- **v0.91.0（2027-01-01）**：PAUSE画面に「描画解像度」（50〜100%）を追加した（`dist/display.js`、`localStorage` の `adachi-display-v1`）。100%は従来と同じ。車両の銃座戦（別の描画）には反映しない。プレイ中に6秒間の平均が40fpsを下回ると、この設定があることを1回だけ知らせる。タイトルや停止中に、選んだボタンをSpaceキーで押せるようにした。テストは `verify-display.cjs`。
- **v0.92.0（2027-01-01）**：物語の演出を加えた。セリフと、誰を救えたかの記録は `dist/story.js`。筋は2本で、浅草から呼びかける「臨時放送」のアカリ（最後の生存者）と、渋谷のハルと浅草の姉ナギ（ハルの結果でナギの会話が変わる）。生存者9人に名前と言葉を付けた。STARTの後に11秒のプロローグ（状態 `prologue`）が入り、クリックかキーで飛ばせる。戦闘中の会話は左の `#radioCall` に出るだけで、操作は止めない。ボス登場、ボスの体力が半分のとき、HP30未満のとき、撃破時にもセリフがある。地区間の移動は4秒から9秒に延ばし（クリックで飛ばせる）、救えた人の名前を読み上げる。クリア画面に名前の一覧、エンディングに後日談が付く。救えた人の記録は再開地点とボス戦の再試行でも保たれる（`snapshot()`・`restore()`）。プロローグとボス登場の間は操作表示を隠す（`style.css` の末尾）。Esc直後の再開でマウス固定を断られても、ドラッグ操作に切り替わったままにならないようにした（`everLocked`）。声や新しい音は入れていない。テストは `verify-story.cjs`。
- **v0.93.0（2027-01-01）**：選んで育てる強化を加えた（`dist/upgrades.js`）。生存者を1人救うたびと、次の地区へ進むたびに、3枚のカードから1枚選ぶ。Fキーで好きなときに開き（状態 `upgrade`、その間は時間が止まる）、1〜3かクリックで選ぶ。強化は11種類で各3段階（射撃・近接・機体・ミサイル）。決まった2種類をLv2にすると「進化」が候補に出る：貫通弾（徹甲弾＋拡張弾倉）、放電弾（高速薬室＋充填回路）、加速装填（急速装填＋脚部モーター）、反撃装甲（複合装甲＋近接出力）、再起動（自己修復＋熱回収）。通しで引き継ぎ、「このステージの最初から」ではその地区の開始時点に、再開地点とボス戦の再試行ではその時点に戻る。車両戦には影響しない。銃やHPのお礼は従来どおり。`verify-autoplay.cjs` は強化を自動で選ぶ（`--no-upgrades` で無効、`--start-upgrades=3` で開始時に付与）。クモと鳥の頭を正しく狙うようにも直した。以前「新宿のボスに全敗」と見えたのは操縦側の狙いのずれが原因で、直した後の新宿は、強化なしで5回中2勝、強化ありで5回中4勝。テストは `verify-upgrades.cjs`。
- **v0.93.1（2027-01-01）**：薬莢が地面に落ちる音をなくした（ユーザーの希望。うるさく感じられたため）。薬莢の見た目と、飛び出すときの音は残した。素材と `cartridge_land` の定義は SOUND LAB 用に残っているが、ゲーム中は鳴らさない。
- 確認済みで不具合ではないもの：`rollGun` は判定と選択で別の乱数を引いており、3種の武器はほぼ均等に出る。

## 次の候補

1. **新BGM（優先。ユーザーのログインと試聴が必要）**：探索とボス戦で使える共通テーマを、30〜40秒のマルチトラックで2候補作る。低いシンセ、短い旋律、金属打楽器の組み合わせ。Stable AudioのSessionsは無料プランで月50クレジット、マルチトラックは1回6クレジット（前回確認時）。実行時に残高と書き出し条件を確認する。原本はWAV、ゲーム用はOGG。車両用は専用曲の方向。
2. `mission-game.js` からボス処理や救助イベントを別ファイルに分ける。
