# Autonomous quality pass

Started: 2026-11-10 08:00:12 JST
Deadline: 2026-11-10 22:00:12 JST
Budget: included plan only, no purchased credits, no paid API. Check usage at each milestone and before publication. Pause at either remaining allowance 0%; five-hour reset may permit resume within deadline. Do not redeem resets.

Current baseline: v0.14.1

## Priorities
1. Fix boss attack cancellation by ordinary bullet hits. Verify live-fire boss attacks, not only isolated timers.
2. Improve boss telegraphs, enemy projectile readability, hit confirmation and damage formatting.
3. Correct input, pause, projectile and cleanup corner cases observed by playtesting.
4. Improve first-person 2D arms and tool animation, preserving collision anchors.
5. Give the three districts distinct visible street fronts and route landmarks, retaining reliable traversal.
6. Test a complete rescue/defense/evacuation/boss loop and failure/retry. Publish stable milestones.

## Evidence found
- damageEnemy unconditionally sets windupLeft=0, including bosses. Sustained shots therefore suppress every boss windup.
- Projectile orb material replaces a StandardMaterial without disposing the replaced allocation.
- Main game camera uses random shake each frame even at paused state through external callbacks; check pause time and animation freezes.
- Survivor extraction HUD describes a three-second boarding timer even though evacuation currently occurs immediately on arrival.

## Completed
- Initial usage: five-hour remaining 96%, weekly remaining 53%; purchased-credit balance unchanged at 408.972455.

## v0.15.0 milestone
- Fixed boss attack cancellation by gunfire and added regression assertion.
- Slam radius now matches floor ring; charge lane and volley target rings use enemy-owned resources. Attack HUD shows countdown and recovery.
- Boss turns toward the player even at its stopping distance. Slam respects cover and charge hit detection uses a swept segment.
- Brighter enemy orbs and stage-scaled boss projectile damage. Removed an orphaned orb material allocation.
- Added hit flash, clean decimal formatting, elimination feedback; rescue progress resets on target change and extraction HUD uses actual evacuation count.
- FPS integration, knockback, viewmodel transformations and portrait tests passed. Browser QA: live boss attacks and deterministic charge telegraph, no console errors.

## v0.16.0 milestone
- Added street-visible Shibuya crossing/signs, Shinjuku tower facades, Asakusa timber shutters/lanterns and gate.
- Fixed sign material tint after browser comparison; decoration remains clear of the route.
- Verified 15 stage rebuilds with stable mesh/obstacle counts, navigable routes and texture/material disposal. FPS integration passes.
- Browser screenshots saved for all three districts, no errors.
- v0.15.0 publication and live version verified. Latest allowance: 90% five-hour and 52% weekly remaining, purchased credits unchanged.


## v0.17.0 milestone
- Added extruded metal faces/edges, bolts and highlights for all four tools, animated elliptical circular blade and chain teeth.
- Smooth dedicated tool poses, with hammer striking face aligned to downward/inward travel (regression test).
- Hand folds away during gun deployment; wrist armor opens; reload socket/cartridge animation and casing spawn align with arm.
- Four tools visually checked in browser, no errors. FPS, transforms, melee, stage resource and tool-path checks passed.
- v0.16.0 publication and live version verified. Last usage: 86% five-hour and 51% weekly remaining; purchased credits unchanged.


## Publication verification issue
- v0.17.0 saved as Sites version 29, source a4887da82007bf1f55c0bd852dee779ba06428ed. Native deployment succeeded, but IAB still serves badge v0.16.0 and falls back to old HTML for new tool-art.js.
- Archive locally verified to contain v0.17.0; saved provenance matches. Redeployed the exact saved version once; display still stale. Audience remains owner-private.
- Do not report v0.17.0 as live-verified until this resolves. Continue independent local QA and recheck after subsequent work; avoid repeated resaves.


## v0.18.0 milestone
- Normal-gameplay seeded pilot completed rescue, escort, defense, evacuation and boss across all three districts. Default seed completion 45/55/63 sec; no teleporting or damage cheats. Pilot uses actual head visibility, movement keys, finite ammo, melee and missiles.
- Found boss was behind evacuation route; moved spawn ahead, made it face the player, added regression.
- Added distinct recorded-sample metal mixes for pickup guns, pickup floor halos/proximity hint, low-magazine color; fixed overwritten weapon-drop notification.
- Intro now builds current street instead of legacy plaza. Restore original enemy materials on defeat.
- v0.17.0 live badge eventually verified after delayed service propagation. Preserve the same saved version on retry; no need to resave.

## v0.19.0 milestone
- Boss failure offers checkpoint retry with two rescued survivors safe, pre-boss weapon/ammo/missile charge and mission stats retained. Full stage restart remains available. Checkpoints are in memory, not persisted across reload.
- Retry begins at a safe distance with full HP. Regression and browser button-flow verification passed.
- Removed evacuation rings/beacons immediately at boss entry.
- v0.18.0 live version verified; its new heavy-cannon SFX preview loaded successfully in browser with no errors.
- Last allowance: 66% five-hour, 48% weekly remaining; purchased-credit balance unchanged.

## v0.20.0 milestone
- Three district-specific boss armor/helmet silhouettes, animated light accents; all three visually reviewed.
- Moved boss HUD above its head region and hide redundant goal compass during boss combat.
- Fixed ownership hazard: restore original materials before disposing a hit-flashed enemy. Regression checks owned materials are disposed and shared flash material is not.
- Head/body collision now follows actual actor transforms during airborne knockback, lean and boss scaling; impact sparks use contact positions. Regression checks for rotations, nearest actor and cover cutoff pass.
- Charge lane width now covers the actual swept hit radius; locked volley target/world orientation checks pass.
- v0.19.0 live version verified.

## v0.21.0 milestone
- ASH GUARDIAN low-health overheat phase marks three fire zones for 1.5 sec before four-second ember fields.
- Fields use the exact marked radius, respect cover via main damage callback, can be jumped, and clear on finish/retry. Expiry, safety and resource disposal tests passed.
- Browser verified warning/active zones and HUD, no errors. FPS integration explicitly forces the new phase; three seeded normal-gameplay clears pass (44/52/60 sec).
- v0.20.0 live version verified. Last allowance: 53% five-hour and 46% weekly remaining; purchased credits unchanged.

## v0.22.0 milestone
- Tool defaults now layer recorded saw/drill/grinder clips with light motor body; source licenses unchanged (existing CC0 assets).
- Recorded metallic warning pings and spit use stereo pan and distance gain. Unsupported panners fall back to centre. Per-event tuning is preserved.
- Stereo regression checks left/right pan without overwriting tuning. Actual browser combat and drill preview ran without errors.
- v0.21.0 live version verified.
- Performance baseline (QA-only metrics, Shinjuku start, 5-second window): 18 fps, 1525 draw calls, 38418 triangles, 1798 uploaded geometries, 8 textures. Static batching is next; compare under same conditions.

## v0.23.0 milestone
- Static world and per-district opaque geometry batch by material/shadow flags. Textured signs, transparent smoke and moving flames stay independent. Original ray collider geometry retained.
- Root-transform bounds, invisible collider raycast, grouping/exclusion regressions and stage resource lifecycle checks passed; gameplay integration passes.
- Same 5-second QA benchmark: 22 fps / 449 draw calls / 55870 triangles / 448 geometries / 8 textures, versus 18 fps / 1525 calls / 38418 triangles / 1798 geometries before. Larger batches render more off-screen triangles but sharply reduce driver calls. FPS values are specific to this browser QA environment.
- v0.22.0 live version verified. Latest allowance: 38% five-hour / 44% weekly; purchased credits unchanged.

## v0.24.0 milestone
- Animated zombie/survivor source skeletons now draw through shared box/sphere instance buffers. Bosses render separately; evacuation and airborne corpse transforms retained.
- Buffer growth, transformed dimensions, movement, hidden evacuees and removal/restoration regression passed. FPS integration and seeded final-district clear pass.
- IMPORTANT benchmark correction: earlier FPS readings were contaminated by multiple agent-created game tabs running together. After closing them, a 3-second warmup / 5-second single-tab comparison measured 60fps for BOTH legacy actors and instanced actors. Calls reduce 449 to 243; uploaded geometry count 450 to 242 at DPR 1.25, identical triangle count 55870. Do not claim the contaminated 18/22fps values as user-facing performance gains.
- Future browser QA: keep one game tab running, close owned temporary pages after each part. Error page tab 24 cannot be bound through URL policy; leave it for normal end-of-turn cleanup (no game rendering).
- v0.23.0 live version verified; latest allowance 25% five-hour / 42% weekly, credits unchanged.

## v0.25.0 milestone
- Moved unreachable props from outside walls/inside parked cars into usable street positions. All ten have reachable approaches and no vehicle overlap.
- Pickup gun projectile damage now applies to props; a heavy-round regression destroys a crate in one shot. Added brief emissive hit glow and chips.
- Prop reachability/glow, FPS integration and all three seeded clear checks passed. Browser screenshot verifies visible crate hit response and nearby weapon pickup hint, no errors.
- v0.24.0 live version verified.

## v0.26.0 milestone
- Cosmetic debris capped at 280 by recycling older chips; all five fireballs/rings and airborne corpse physics remain.
- One fixed explosion light replaces create/remove light churn; pause freezes it and retry clears it.
- Regression checks particle pressure, corpse preservation, persistent light count and all explosion volumes. Browser multi-explosion scene has no errors.
- Stabilized the exact-hit test fixture: aim at the head centre with camera shake cleared, rather than testing the upper edge under random shake. Product spread/recoil unchanged.

## v0.27.0 / user-directed combat update
- Campaign advances once through Shibuya, Shinjuku, Asakusa. Removed modulo wrapping; final victory returns to a clean title screen. New district-specific rescue/radio/exit points and street obstructions (charred bus, stalls) differentiate routes.
- Individual animated arm/leg ray regions and health. Missing limbs do not absorb bullets. Broken arms cannot punch/grab; each broken leg slows movement, including charges. Boss limbs use larger durability and disabled arms reduce/prevent slams.
- Severed limbs fly as owned mesh copies. Melee kills scatter visible body pieces with gravity, rotation, bounce and cleanup; capped at 80 parts independently of small cosmetic chips.
- Player/enemy contact obstructs movement while allowing tangential sliding. Zombies telegraph periodic grabs; grab limits movement and applies timed damage. E/right-click melee immediately releases and knocks captor back, with a short regrab immunity.
- Boss periodically telegraphs and summons up to 3 minions, at most 6 alive. Spawn candidates avoid player overlap and blocked locations. HUD displays intact boss limbs.
- All 17 verification cases pass, including all district normal-gameplay autopilots. New regression covers limb rays/removed-hit regions, fists, movement, debris flight, contact/sliding, grab reset/escape/immunity, safe bounded summons and campaign ending.
- Browser QA verified missing limbs, shattering, summon/boss HUD, new street route, actual keyboard grab escape, normal movement/melee/pause and portrait rendering. No browser errors. Frozen fixture portrait blanks are a zero-time QA artifact; regular gameplay portrait is present.
- Included allowance recovered at task start. Purchased credits unchanged; no paid APIs used. Original quality-pass deadline remains 2026-11-10 22:00 JST.

## v0.38.3 — 2026-11-12 quality pass
- Restored the seeded normal-gameplay pilot after the boss-defeat state was added; it now waits through the full cinematic and confirms victory on all three districts (seed 713).
- Boss BGM continues during the defeat animation and fades near the end; pause/resume keeps the fade progress. Boss explosion camera shake now updates during the animation.
- All 17 verification scripts passed; browser preview starts and displays v0.38.3. Live badge requires an authenticated browser session.

## v0.38.4 — 2026-11-12 quality pass
- Hidden ambush enemies no longer show up as approaching threats or trigger proximity dialogue before the encounter starts.
- Pausing now freezes the shared animation clock and notification timeout. Low health has a readable, unobtrusive visual warning; it respects both pause and the reduced-motion setting.
- Threat-direction, pause, low-health, music, full gameplay and all three seed-713 district clear checks passed. Additional five-seed runs per stage cleared 13 of 15 cases; two boss losses demonstrate challenging outcomes and do not indicate a blocked route.

## v0.38.5 — 2026-11-12 quality pass
- During the boss defeat cinematic, objective and mission status now stay on the boss-clear state instead of reverting to rescue/standby. Ambient fires and rescued survivor movement continue during the cinematic; enemies remain inactive.
- Full gameplay regression, stage resource checks, music/threat checks and all three seed-713 district clear checks passed; browser preview displayed v0.38.5.

## v0.38.6 — 2026-11-12 quality pass
- Simultaneous damage numbers spread into separate lanes instead of stacking; melee values continue to track the launched actor or fragment.
- During the boss warning, the objective arrow points to the planned arrival location, with spatial warning audio. If the player approaches it, the warning and spawn point move away to maintain separation.
- All 19 verification scripts passed, including multi-hit display and boss-spawn safety; all three normal-play seed-713 district clears passed. Browser preview displayed v0.38.6.

## v0.38.7 — 2026-11-12 quality pass
- Boss defeat immediately hides remaining bullets/missiles and safely releases their meshes and markers after the current impact. Missile iteration stops as soon as the defeat begins, preventing additional salvo impacts during the cinematic.
- Verified both an actual homing impact and a direct defeat with five missiles already in flight; game integration and final-stage seed-713 playthrough passed. Browser preview displayed v0.38.7.

## v0.38.8 — 2026-11-12 quality pass
- Low-power sustained gunfire no longer cancels every zombie attack forever: the first hit interrupts, then a brief resistance period permits a counterattack. Heavy hits and melee still interrupt; the hit flinch moves the arms coherently.
- Integration checks verified resistance expiry, sustained-fire counterattack and strong/melee interruption. All three standard seeded clears passed. Additional five-seed runs per district cleared 14/15; one final-stage boss fight ended in defeat, without a route softlock.

## v0.38.9 — 2026-11-12 quality pass
- Used the original illustrated collar texture for two additional animated sections of the rotary barrel. The collar markings now move with the barrel while the receiver and arm remain stationary. Checked two actual rendered phases in an isolated local fixture.
- Rotation freezes on pause, remains static when stopped, and still tracks the existing spin-up state. Arm-overlay, full gameplay and sampled-audio checks passed.
- Current user request: continue this quality pass until approximately 2026-11-12 05:09 JST, using only included Codex allowance, no purchased credits or paid API. Check 5-hour and weekly windows every 10 minutes; stop work when either reaches 0% or cannot be verified. The existing separately authorized recurring night schedule remains in place.

## v0.38.10 — 2026-11-12 quality pass
- Held fire now resumes after the short damage stagger, while releasing the trigger or pausing prevents a delayed shot. Rotary spin-up still applies after recovery.
- Tests cover the held, released and pause cases, plus melee and normal campaign play. Browser preview confirmed the version and active mission screen.

## v0.38.11 — 2026-11-12 quality pass
- Enlarged normal zombie, crawling zombie, boss punch and grab warning circles to cover the actual strike/contact distance, including body scale and intermediate crawling poses. Actual damage and attack timings are unchanged.
- Integration measured the animated fist path across seven crawl states and three actor scales; grab and boss warning sizes and all three campaign clears passed.
- 00:50 JST allowance check: 7% of the five-hour window and 70% of the weekly window remained; protect the user's purchased credits and stop when plan availability is exhausted. Five-hour window resets around 04:16 JST, before the current request's 05:09 JST deadline.

## v0.38.12 — 2026-11-12 quality pass
- The boss's three-projectile volley now marks each projectile's complete path as well as the locked target, making the incoming attack easier to anticipate and evade. The markers hide after the windup and during other attacks.
- Verified marker endpoints and collision-width coverage, normal game interactions and seeded campaign clears. Five-hour allowance had recovered at 04:20 JST; the existing nightly schedule was resumed.

## v0.38.13 — 2026-11-12 quality pass
- Charger zombies now project a ground warning in their locked charge direction, covering the travel and contact distance. The warning follows the existing pulsing ring without changing combat values and clears on interruption or other attacks.
- Checked multiple warning sizes and directions, interruption, the full gameplay suite, limb destruction and a seeded campaign clear.

## v0.38.14 — 2026-11-12 quality pass
- Zombie and boss charge attacks now check the whole movement path, preventing a fast attacker from passing through a target between frames. Cover blocks the contact, matching the other melee attacks.
- Tested fast and stationary contact, near misses and both sides of a wall, plus the gameplay and limb suites and seeded clears for all three districts.

## v0.38.15 — 2026-11-12 quality pass
- Fixed batteries being consumed when the player was at full health merely because an already-rescued survivor nearby was injured. Batteries now restore the player only when needed, and cannot be picked up after play has ended.
- Integration checks cover an injured rescued survivor beside a full-health player, followed by successful pickup and healing after player damage; the gameplay and limb suites pass.

## v0.38.16 — 2026-11-12 quality pass
- Corrected the boss volley warning to start at the actual launch point and continue beyond the aimed position through the projectile's full flight range. This avoids suggesting that the danger stops at the target circles.
- Verified all three trajectories against the actual launch transform and lifetime; gameplay, limb and seeded-clear checks pass.

## v0.38.17 — 2026-11-12 quality pass
- Moved temporary status messages above the ammunition display and separated nearby weapon hints vertically, so combat information remains readable while a message is displayed.
- Compared the active game in a local browser before and after the change at 1280×720. The status message no longer covers the weapon label or ammunition area.

## v0.38.18 — 2026-11-12 quality pass
- Burning vehicles now have rising, fading smoke and a subtle flickering ground glow; the burning bus gains the same atmosphere. These are decorative and do not obstruct movement or attacks.
- Checked 15 stage rebuilds for stable resources and routes, smoke motion and flicker, the full gameplay suite and seeded clears in all three districts. Also checked the street in a local browser.

## v0.38.19 — 2026-11-12 quality pass
- Refined charge cover checks to use the actual wall boundary rather than the navigation safety margin. Attacks still stop at a wall but can connect correctly when both characters are on the same side near it.
- Tested swept contact, both sides of cover, route finding, stage resource cleanup, full gameplay and seeded clears across all three districts.

## v0.38.20 — 2026-11-12 quality pass
- Boss attack warnings, impact, charging and summoning now use the boss's direction and distance for stereo placement, making the source easier to locate. Existing sound choices and tuning are retained.
- Verified warning and impact pan in gameplay, sampled sound playback and BGM controls, and seeded clears across all three districts. An additional 15 automated runs across five varied seeds also cleared all districts on v0.38.19.

## v0.38.21 — 2026-11-12 quality pass
- Extended the physical wall-boundary fix to zombie punches, grabs, boss melee and flame contact. Route finding keeps its safety margin, while combat is no longer incorrectly blocked by that margin on the near side of a wall.
- Integration reproduces a boss slam beside a wall and confirms it lands; gameplay, limb, navigation and seeded clears across all districts pass.

## v0.38.22 — 2026-11-12 quality pass
- Fixed spitter masks, flanker facial features and charger head pieces so they follow the head when a leg-damaged zombie crawls, instead of tilting away with its body.
- Verified attachment and crawl transforms for each variant, batched actor rendering, limb behavior, full gameplay and seeded clears across all three districts.

## v0.38.23 — 2026-11-12 quality pass
- Boss attack warnings now follow the boss during melee knockback, instead of remaining at its old position while the attack windup is temporarily suspended.
- Reproduced the airborne windup case and checked warning tracking, knockback, volley markers, full gameplay and seeded clears in all three districts.

## v0.38.24 — 2026-11-12 quality pass
- Tight groups of zombies now gently move apart, including when they occupy exactly the same position. Their separation is bounded per frame, preserving visible movement while making individual threats easier to read.
- Checked overlap recovery without instant jumps, full gameplay, limb behavior and all three seeded clears. Fifteen varied-seed runs also cleared across the districts during this change.

## v0.38.25 — 2026-11-12 quality pass
- Capped the combined separation movement from a crowd, so many nearby zombies cannot add their pushes into a sudden jump. Normal overlap recovery remains gradual.
- Tested a ten-zombie pileup, ordinary overlap recovery, gameplay, limb behavior and seeded clears across all three districts.

## v0.38.26 — 2026-11-12 validation checkpoint
- Checked movement, melee, weapon pickup and rotary firing in a local browser; the console showed no errors. A separate rendered scene confirmed the boss volley lanes are visible from the player's view.
- Across 90 automated district runs with varied seeds, 83 cleared and 7 ended in boss-fight defeat (2 in Shinjuku, 5 in Asakusa). The simple pilot follows a preset route and does not deliberately dodge telegraphed attacks; this is not a substitute for a human balance playtest.
- Remaining follow-up: play the later boss encounters manually and listen to the new directional mix on headphones before deciding whether difficulty or sound levels need adjustment. Do not weaken the bosses solely to make the automated pilot win.

## v0.39.0 — Shibuya exploration
- Added a locked gate, a control-room side route, a guaranteed fuse and a shutter that opens a return shortcut. The gate physically blocks the route until the fuse is returned; discovering the fuse early also works. Boss retry restores the open route.
- Added an M-key street map with the player's position, gate and shortcut states, and a fuse marker after the locked gate is found. Existing rescue and boss progression remain part of the stage.
- Verified locked/open routes using the real navigation grid and destructible props, early collection, reset and boss retry. The gameplay and all existing checks passed; ten varied Shibuya automated runs cleared. Browser checks covered the map, control room, fuse and gate signage.

## v0.40.0 — Three-stage exploration expansion
- Extended each district's street from approximately 100 to 300 metres and added three sequential item-and-gate encounters with return shortcuts in every district. Each district uses its own item names and signs; the map tracks all three gates and the currently discovered item.
- Extended spawn, missile, checkpoint and navigation limits for the longer route. Fixed path selection beside walls and moved destructible props away from control-room entrances.
- Verified all nine gate/item routes, early pickup, boss retry, actual prop placement and all existing checks. The automated pilot reached all three bosses; it cleared Shibuya and was defeated by the later bosses, so human difficulty playtesting remains useful.

## v0.41.0 — Indoor maze routes
- Rebuilt each of the nine item rooms as a roofed, winding interior with alternating layouts and an unlockable return shortcut. Items are now at least 24 metres from their gates. The map displays the indoor walls and updated route geometry.
- Relocated a burnt vehicle, obstructing props and rescue positions to keep narrow street approaches and survivor encounters accessible. Tested all nine routes, key collection, boss retry and actual scenery/prop collisions; nine automated runs reached every boss after opening all gates; five cleared and four ended in later boss fights. Browser checks covered the indoor view and map.

## v0.42.0 — Branching ruined streets

- Replaced the repeated alternating road barriers with three ruined-building junctions in every district, each with routes on both sides and asymmetrical building placement.
- Expanded the walkable street boundaries and floor, preserved the three exploration gates and indoor key routes, and updated the map and player marker scale.
- Added side seals at each gate to prevent bypassing an unopened objective, while retaining opening-wave cover.
- Verified both routes through every junction and gate side seals across all three stages, all nine item/gate routes, stage rebuild cleanup, automated progression, and combat regression checks.

## v0.43.0 — Procedural city mazes

- Rebuilt each district as a broad 5 by 12 grid of connected streets with generated corners, dead ends and indoor key locations. A fresh layout and gate positions are generated on each stage start; the three locked gates still form a fair progression.
- Keys are generated at least 30 world units from their gate and require a winding route. The map is generated from the same walls and updates whenever the layout changes.
- Repositioned rescue, pickups and the boss arena for each generated layout; expanded enemy navigation and boss summoning to the new bounds.
- Checked 300 generated layouts, nine full randomized rescue/key/gate/exit routes, resource cleanup across 15 stage rebuilds, every verification script, and the map in a browser.

## v0.44.0 — Narrow streets and larger encounters

- Kept the generated maze layout and widened the walls to narrow normal passages from about 13.3 to 9.6 world units; all three gate/key routes remain separated.
- Restored district-colored storefront details, signs, grime, damaged roofs and burning vehicles to the generated streets, with collisions for wrecks.
- Reduced normal zombie health to 62.5% of the prior value, increased wave size and maximum enemy count, shortened intervals, and doubled melee and kick damage. Boss health remains unchanged.
- Verified all game checks, 300 generated layout patterns, full rescue and gate progression in 30 randomized mazes, stage resource cleanup, and the in-browser map and HUD.

## v0.45.0 — Rescue rewards and vehicle turret battle

- Distributed breakable weapon sources through the generated districts and reduced battery pickups from fourteen to six. Rescue events now involve three survivors; the survivors provide a health reward when injured or a guaranteed weapon when healthy, then depart after five seconds.
- Increased melee and kick damage, accelerated missile charging to three regular kills, and added a prominent ready announcement.
- Added a mid-stage two-phase vehicle event after the first gate. Its illustrated moving vehicle and dedicated turret are controlled by pointer; front attackers precede rear pursuers, including five-hit heavy enemies. Escaped enemies damage the player, pause/resume is supported, and surviving returns the player beyond the first gate.
- Verified the full game regression suite; exercised survivor rewards/departure, loot placement, missile charge, vehicle trigger/pause/return, and the independent front/rear target, damage, aim, heavy and reset simulation. Visually checked the game and both vehicle phases in a browser.

## v0.46.0 — First-person vehicle turret

- Replaced the side-view vehicle battle with a first-person on-rails view: a perspective street, moving buildings, lamps and road markings, and a mounted gun seen from behind.
- Projected enemy positions and hit areas together so that incoming targets grow as they approach and the cursor hits what is visible. The rear chase reverses scenery motion and announces the viewpoint change; heavy pursuers, damage, pause, and return to the maze are preserved.
- Checked pointer aiming and projected target growth, both battle phases, heavy enemy durability, damage, restart/finish behavior and the complete game verification suite. Inspected both views in a browser.

## v0.47.0 — 3D vehicle turret and arms

- Replaced the vehicle battle's flat scene with a Three.js street and the mission's articulated zombie factory, using the current district's night fog and lighting.
- Added the visible vehicle deck, rails, mounted gun and controls, plus the established Adachi arm art. The gun and arms respond to aim and recoil.
- Aligned the reticle to actual 3D enemy meshes using a camera ray; retained the front/rear phases, heavy pursuers, damage, pause and return to the mission. The ordinary scene does not render behind the active vehicle view.
- Checked 3D enemy projection and ray hits, heavy-enemy durability, phase and reset behavior, all game verification scripts, and the view in a browser.

## v0.48.0 — Vehicle contact, rotation and durability

- The vehicle turret now turns through 180 degrees over two seconds, with continuous 3D scenery on both sides. Enemies are larger and retain their front/rear attack patterns.
- Added an independent vehicle health gauge. Enemies that reach the vehicle cling to it and keep damaging it until shot off; their 3D bodies then fall away. Front enemies killed in a wheel lane fall onto the road and produce a small camera bounce when a tire reaches them.
- Doubled ordinary enemy, boss and vehicle enemy HP; restored missile charge to five regular kills, with the ready effect retained.
- Verified camera angles through the turn, 3D targeting while an enemy is clinging, vehicle-only damage and failure, falling bodies, wheel-triggered bounce, both phases, reset and the full game verification suite. Visually inspected the rotation, contact and vehicle gauge in a browser.


## v0.49.0 — Rescue encounters and vehicle aftermath

- Vehicle occupants are detached and removed on completion; wheel impacts and diagonal pursuit are more pronounced.
- Zombies can enter through a breakable facade, a manhole or from above, and some begin crawling. Temporary entrance geometry is cleaned up.
- Three individual survivor encounters are spread through the maze; threatened survivors flee and each rescue resolves independently.
- Verified vehicle cleanup, vehicle movement, encounters, entrance lifecycle, crawling and existing combat regression checks.


## v0.50.0 — Boss introduction and rescue rewards

- A 3.8-second boss introduction repositions the player to face the boss along a clear corridor, locks controls, animates the boss and restores combat after the threat. It supports pause and boss retry.
- Rescue health, weapons and ammunition are granted directly and displayed in a dedicated reward notice.
- Verified introduction positioning and facing on all districts, pause/resume, battle transition, reward cases, music, navigation and combat regressions. Local browser starts successfully.


## v0.51.0 — ElevenLabs combat sound pass

- Selected fourth variants for arm cannon and mechanical fist; added shotgun, reload and missile explosion samples generated in the free plan.
- Updated 17 combat event mappings; retained electric tool recordings, volume controls and saved sound-lab choices.
- Credits: ElevenLabs (https://elevenlabs.io), free-plan noncommercial sound generations.
