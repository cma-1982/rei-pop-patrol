# 足立オブザデッド — 人類救済FPS

足立レイの非公式ファンゲーム。通常時は主人公の3Dモデルを描画せず、一人称視点と右下のオリジナルドット絵で操作や状態を表現します。

## 起動
Node.jsをインストールし、このフォルダで `node server.cjs` を実行して http://127.0.0.1:4173/ を開きます。

## 操作
WASD: 移動 / Shift: ダッシュ / マウス: 視点 / 左クリック: 射撃 / E・右クリック: 近接 / F長押し: 救助 / R: 装填 / Space: ジャンプ / Esc: 休憩。
ポインタロックが利用できない環境では左ドラッグで視点を操作します。画面右上で音とカメラ揺れを切り替えられます。

## 作戦
1. マーカーを追い、生存者1と生存者2をF長押しで救助。
2. 近くを歩いて2人を通信地点01まで護衛。離れすぎると待機します。
3. 通信地点で18秒間、2人を守ります。プレイヤーと2人が範囲内にいる間に通信が進みます。
4. 脱出地点02へ全員で移動し、3秒待機してクリア。
プレイヤーか生存者のHPが0になると作戦失敗です。修復部品（電池・ネジ・ギア）はプレイヤーのHPを35、近くの救助済み生存者を25回復します。

## 戦闘
通常弾1ダメージ、頭3ダメージ、近接2ダメージ。通常・高速・重装の3タイプが出現します。敵のオレンジ色の円は攻撃予告です。距離を取って避けるか、命中させて攻撃を中断できます。弾薬は18発、予備弾は無限です。

## 構成と確認
- dist/mission-game.js: 作戦、FPS、戦闘、敵・生存者の状態管理
- dist/navigation.js: 障害物の回避と経路探索
- dist/portrait-simple.js: 右下のドット絵と表情・動作
- dist/world.js: 夜の街
- dist/audio.js: 合成効果音
- `node verify-fps.cjs`: 戦闘・経路探索・救助中断・護衛・防衛・脱出・失敗・再出撃のチェック

Three.js 0.170.0 / MIT。ライセンスは dist/vendor/THREE-LICENSE.txt に同梱。キャラクターの配色・髪型の参照: https://mechanicalgirl.jp/adachi-rei/

近接時は白い袖と武器を持つ腕が一時表示されます。4種（チェーンソー、ドリル、ハンマー、回転のこぎり）から毎回等確率で選び、個別のアニメーションと合成効果音を再生します。威力・範囲・クールダウンは共通です。

## 射撃・環境・敵の更新
弾速140m/sの実体弾に変更。重力でわずかに落下し、移動・ダッシュ・ジャンプ・連射で拡散が増えます。静止して間隔を空けると精度が戻ります。銃声は合成の破裂音・低音・機械音を重ねた音です。
木箱はHP3、ゴミ箱はHP2。射撃または近接で壊せます。壊すと銃弾の遮蔽・移動の障害物が除去され、敵と生存者は経路を再計算します。再出撃で復元します。
敵は通常・高速・重装・側面攻撃・遠距離攻撃・突進の6種類。遠距離型は距離を取りながら遅い飛び道具を放ち、突進型は予告後に固定方向へ突進します。横移動で回避できます。
近接は右手から自然に振る軌道に調整し、振りの接触タイミングでダメージが入ります。

## 左手の指射撃と足立ミサイル
主射撃は左腕が変形した銃身の先端を発射点にします。照準への収束と既存の弾速・拡散を使います。通常の討伐1体でゲージ20%、満タン時Qまたはゲージボタンで足立ミサイルを発射します。ミサイルは半径5mの範囲攻撃で木箱やゴミ箱も壊せます。ミサイル討伐は1体5%を再充填します。予備弾は消費しません。

## 5連ミサイルと方向表示
Qのミサイルは5発が垂直上昇し、上空で展開した後、前方の広い範囲へ降下します。着弾予定地点を円で表示します。画面周囲の8方向マーカーは14m以内の敵を表示し、4m以内・攻撃予告中・突進中は赤くなります。生存者は生存者1・生存者2と表示します。ハンマーはヘッドの打撃面を振り下ろす方向へ向けました。

## 腕の変形演出
主射撃時、左手を畳んで装甲を開き、銃身を展開してから射撃します。連射中は銃形態を維持し、しばらく撃たないと手に戻ります。装填中は排出口からカートリッジを1個排出します。右腕は手を収納して4種類の武器へ展開し、接触タイミングで攻撃、腕へ収納します。

変形演出の確認: `node verify-transforms.cjs`（銃形態への展開・収納、カートリッジ排出・落下・清掃、4種類の腕武器の展開・収納）。

左腕は射撃後1秒で自然に下がり、次の射撃・装填で再展開します。回復アイテムは電池・ネジ・ギアの3種類（回復量は共通）。右下のレイは64×80の描き直したドット絵で、目線、まばたき、移動、変形攻撃、装填、被弾、救助に連動します。

右下のレイは承認済みの原画から生成した12パターンのドット絵を使用。待機・まばたき・歩行2枚・射撃・装填・近接・被弾・修復・ミサイル・救助成功・低出力をゲーム状態に連動させます。画像ロード失敗時は従来の描画に戻ります。

戦闘音を重厚な金属音に統一。非整数倍の共鳴音、低域の衝撃、短い摩擦音を重ね、射撃・命中・被弾・変形・装填・近接・爆発ごとに響きと減衰を調整。各発音の微小な変化とコンプレッサーで連射時の聴感を整えます。

Update: ADACHI OF THE DEAD is the English display title; pause heading is PAUSE. The portrait uses a 16-frame bust animation sheet with uninterruptible action sequences, plus cropped support poses. Combat samples are from Kenney Impact Sounds and Sci-fi Sounds, CC0; see dist/audio/CREDITS.md and included licenses. Assets load locally, with synthesized fallback on load failure.

Campaign: 3 escalating stages inspired by Shibuya (Shibuya ward), Shinjuku (Shinjuku ward), and Asakusa (Taito ward). Ruined facades, rubble and burning vehicles distinguish the districts. Rescue 2 survivors, defend the radio, escort them into the exit beam; evacuated NPCs disappear and cannot be targeted. Each stage ends in a giant boss with HP bar and telegraphed area slam; later bosses add projectiles. Stage clear advances to the next district, defeat retries the same district. Scenery vehicles block navigation and bullets; collision objects are removed/recreated on stage changes. The HUD portrait holds its cannon during continuous fire and uses a dedicated 4-frame row for each melee weapon.

Combat balance: arm cannon projectile speed 48m/s, gravity 9m/s², initial vertical lift 1.2m/s, firing interval 0.32s. Melee forward reach 4.2m with wider arc; weapon models enlarged ~1.5x while arm size stays fixed. Mechanical footsteps combine concrete and light metal samples, with separate walk/run timing and landing sound, silent when idle or airborne.

Route campaign update: enclosed forward streets lead from start z21 through rescue points to radio z-8 and extraction z-19. Street wall collisions prevent plaza roaming. Enemy and boss HP doubled. Destroyed props have 45% chance of dropping an Assault Arm (24+72), Scatter Arm (6+24, six pellets), or Pile Cannon (5+15, high damage). Automatic close-range pickup replaces the arm cannon; each acquired weapon has a finite magazine and reserve, consumed by reload and fire. The default arm cannon retains infinite reserve as a fallback starting weapon. Stage entry resets equipment. Melee pushes ordinary enemies up to 5m in collision-safe increments and stuns them; bosses resist part of the push. Bosses use warned slams, 3-way projectiles and later-stage locked-direction charges.

Knockback now uses continuous horizontal impulse, gravity, lift, drag, wall collision and landing rather than instant displacement. Killed melee victims briefly fly as non-targetable corpses before cleanup. SOUND LAB in the header pauses play and previews all sample-based effects; choose material, gain and playback pitch/rate, save per-effect settings to the same browser, reset or export JSON. Preview awaits sample decoding and cancels when closed.

Release version: v0.26.0. The visible version badge is immediately left of the game title in dist/index.html (#gameVersion). Every subsequent game update increments this version and its aria-label; verify the deployed badge matches the intended release before reporting completion. Small fixes increment patch, feature additions increment minor.

v0.9.1: zombie arms face forward; near-range attacks use a visible alternating windup, punch, recovery. Damage is checked once during the fist sweep contact window, with target distance and cover respected. Spitters and chargers punch when close, retaining special attacks at range.

v0.10.0: forward-facing zombie arms, visible punch windup/contact/recovery with swept fist damage and dodge checks. SOUND LAB expanded with the full Kenney Impact Sounds and Sci-fi Sounds libraries (203 source files, plus existing game aliases). Space previews, W/S select events, A/D select samples; arrow keys also select when not editing a slider or native select.

v0.11.0: added 13 real-world field-recording excerpts (workshop metal handling, drill, circular saw and steel grinding) to the front of the SOUND LAB material list. BigSoundBank / Joseph SARDIN, CC0. Existing game sound assignments remain user-selectable; source timestamps and processing metadata are included.

v0.12.0: +104 real-world recordings (100 metal/wood/tools sounds by rubberduck, CC0, and 4 ratchet excerpts by Joseph SARDIN, CC0), category filtering and on-demand decoding for previews. Acquired guns now deal more damage (Assault 1.8, Scatter 1.5 x6, Pile 7), and revert to the starting cannon automatically when both magazine and reserve are exhausted. HUD separates magazine contents/capacity from spare-magazine count and exact reserve bullets (partial magazines count as one). Ordinary and boss HP increased another 50% over v0.11.0 (3x original baseline).

v0.13.0: +23 real motor/tool excerpts with dedicated real-motor and all-engine filters, restoring visibility of earlier drill/saw/grinder clips. Bosses now scale 1.85/1.97/2.09 and arms face forward. Stage-clear Next starts a four-second pixel-art travel interlude: armored vehicle, roof-mounted Rei firing at passing enemies, destination and travel progress, then starts the next district.

v0.13.1: Travel portrait head faces the cannon on both sides; tracers start at its muzzle and aim at the enemy.
v0.14.0: 2D screen-space arm art with smooth recoil/folding, pickup cannon variants, ejected cartridges and four animated melee tools; existing camera-space anchors preserve projectile and hit behavior.

v0.14.1: Foreshortened 2D forearms and cannon with widening near armor, receding muzzle, beveled side planes and lighting.

v0.15.0: Boss windups survive gunfire; accurate slam/charge/volley floor cues and attack countdown; brighter enemy projectiles, hit flashes, elimination confirmation, clean damage numbers; consistent rescue hold targets and evacuation HUD.

v0.16.0: Distinct visible ruined street fronts: Shibuya crossing and signs, Shinjuku tower windows, Asakusa timber shops and lanterns. Road markings, cracked masonry and edge rubble. Geometry and sign textures cleaned on stage changes.

v0.17.0: Dimensional 2D tool art and tool-specific smooth attack poses; hammer striking face follows its downward sweep. Gun wrist plates unfold, hand retracts, reload socket/new cartridge and ejection origin align with the arm.

v0.18.0: Boss appears ahead of the evacuation route, intro shows the current street, pickup halos/hints and low-magazine cue. Distinct metal sample mixes for rifle, shotgun and heavy cannon; corrected drop notifications. Added normal-gameplay seeded autoplay QA.

v0.19.0: In-memory boss checkpoint retry retains rescued survivors, pre-boss loadout and mission stats; optional full-stage retry. Fixed leftover evacuation rings/beacons during boss encounters.

v0.20.0: District-specific boss silhouettes and armor: crossing hazard plating, tower equipment and lantern guardian. Owned-material restoration before hit-flashed actors are disposed.

v0.21.0: ASH GUARDIAN enters a low-health overheat phase, periodically marking three locations before four-second ember fields. Fields respect cover, can be jumped over, and clear on finish/retry.

v0.22.0: Default tool sound mixes use recorded saw/drill/grinder excerpts. Enemy warnings/spit use stereo positioning and distance attenuation while preserving per-event tuning and mono fallback.

v0.23.0: Static opaque city geometry batched by material/shadow flags; original ray colliders retained, dynamic flames and textured signs excluded. Stage resources disposed once by identity.

v0.24.0: Articulated zombie/survivor body parts use shared dynamic instance buffers; original skeletons remain for fists and weak-point math. Boss models render independently, evacuated actors disappear and corpse motion remains visible.

v0.25.0: All destructible props sit inside the playable street without vehicle overlap. Pickup-gun damage applies to props; hit glow/chips improve impact feedback.

v0.26.0: Bound cosmetic debris to 280 active chips while retaining explosion rings/fireballs and corpse motion. Reuse one transient explosion light to avoid per-salvo light/shader churn; pause/retry cleanup verified.
