# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Portfolio of Sameer Baiju (sameerbaiju.com.np): Next.js 16 App Router, React 19, three.js, no backend. `/` is a 3D walk through a Newar town at dusk; `/classic` is the older scrolling site.

## Commands

```
npm ci                 # install
npm run dev            # http://localhost:3000
npm run typecheck      # the only type check: next.config.mjs sets ignoreBuildErrors, so a build passes with type errors
npm run build
npm run smoke          # needs a build; drives installed Chrome/Edge, screenshots go to .next/smoke
npm run verify         # typecheck + build + smoke; run before calling a change done
```

There are no unit tests and no linter. The smoke test cannot judge looks: after a visual change, open the screenshots.

`package-lock.json` and `pnpm-lock.yaml` are both committed. When dependencies change, update both.

## Architecture of the town (`app/components/town/`)

- `content.ts` holds every word shown: chapters, projects, skills, cards, contact, credits, licences. Text changes belong here only. `TownText.tsx` renders the same data as plain HTML for search engines, screen readers and browsers without WebGL.
- `TownExperience.tsx` is the React shell: menu, story, cards, marks, keyboard, loader. It imports `engine.ts` dynamically and talks to it through callbacks (`onChapter`, `onPick`, ...) and the returned `Town` object.
- `engine.ts` owns the renderer, the frame loop, camera, input, time of day (`setTime("day" | "evening" | "night")`; evening is the start, `setNight` is the lamp), and adaptive resolution. It is plain three.js; `@react-three/*` is imported only by `SkillsGallery.tsx` and `SkillsSphere.tsx`, which nothing uses.
- Scene building: `square.ts` (buildings, layout constants) and `life.ts` (props, clickable spots, the forest on the hills) place things; `nyatapola.ts` is the great temple, measured from photographs and the published survey (`NYA` holds the terraces and stairs that statues, plaques, lamps and `BOXES` in `people.ts` depend on); `workshop.ts` carves the project boards; `craft.ts` is the carver's yard in front of them (nothing there may stand higher than about 1.2 m, or it hides boards); `hills.ts` is the ring of terraced hills with villages between 285 and 800 m, in front of the photographed ridges and peaks that `sky.ts` draws; `trees.ts` plants the 3D trees; `kit.ts` supplies the geometry builders (`Batch` merges triangles per material, `Stamp` places repeated shapes); `materials.ts` loads assets and holds `U`, the uniforms all shaders share.

- The townspeople: `rig.ts` ties the unrigged figures to a skeleton when the page loads and poses them from captured motion (`motion.bin`); `gait.ts` moves the legs of whoever walks (the foot is planted first, hip height and knee follow from it; the captured clips only give arms, hips and chest, because their knees never straighten); `people.ts` gives them errands, path finding, greetings and talk. They use their own random numbers. New things standing in the square must be added to `ROUND` or `BOXES` in `people.ts`, or people walk through them.
- The town's shadow map is drawn once and kept. Moving people have a second one, read by every `weather()` material (`folkShade`). It must be drawn once before the first frame, or those materials do not draw at all.
- The joints in `FRAMES` (`rig.ts`) must match the mesh. `man_walk` was sculpted mid-step, with one foot tipped up and the other down.
- Houses outside the square use the light parts in `kit.ts` (`farWindow`, `farBay`, `farDoor`, `farWalls`, `terrace`), not the detailed ones.

The interface is quiet on purpose: dark neutral panels and lime-white text (`--panel`, `--lime`, `--dim` in `town.module.css`), with one muted brass (`--mark`) for the current place. The owner rejected a brighter blue and gold version, and painted, gilded project boards: keep both plain. The owner also does not want the box about a place on screen while exploring: `told` in `TownExperience.tsx` shows it only at the start, during the self-playing walk, or when the visitor asks for it.

Pictures of project sites (`shot` in `content.ts`) are in `public/town/w/`, 800 x 500 webp.

Units are metres, y is up, north is -z, and builders draw facades at z = 0 facing +z. Layout uses the seeded `rnd()`; an extra call shifts everything placed after it, up to the next `reseed()`.

### Things linked by position or id

- A clickable spot needs the same id in three places: `SPOTS` in `TownExperience.tsx`, `spot(...)` in `life.ts`, and `CARDS` in `content.ts` (`lamp` has no card). The smoke test checks this.
- Chapter numbers are indexes: `CHAPTERS` order must match `stop:` values in `WALK` (`engine.ts`), and literal numbers appear in `storyShift` and the frame loop, in `TownExperience.tsx`, and in the destructuring in `TownText.tsx`.
- The workshop holds exactly 12 boards. The count is built into the texture atlas (3 x 4) and the two rows of six in `workshop.ts`, and into the arrow-key wrap in `TownExperience.tsx`. Replacing a project is a text edit plus an emblem under its id in `EMBLEM` (`workshop.ts`); adding a 13th is a scene change.
- `GUARDS` has five entries, matched by index to the statues in `square.ts`.

### Debugging the scene

In dev, or in production with `#debug` in the URL, the engine is `window.T`: `T.jump(T.stops[4])` goes to a chapter, `T.debug([x,y,z], [lookX,lookY,lookZ])` places the camera, `T.setTime("day")` changes the light, `T.people.all` lists the people, `T.r.info.render` shows draw calls. Set `window.LOCK_QUALITY = 1` to stop adaptive resolution.

## Assets

`public/town/` holds generated files. The Python and Node scripts in `scripts/town/` make them from source scans and photos that are not in this repo, and their packages are not in `package.json`, so they cannot be rerun from a fresh clone. Two exceptions take downloads that anyone can repeat: `motion.mjs` (CMU motion capture, BVH) and `trees.mjs` (Poly Haven trees; its GLBs hold a near and a far version, in that order). Every normal in a GLB must have a length: one zero normal turns the whole picture black through the bloom. Many sources are CC BY or CC BY-SA: keep `ATTRIBUTION` in `content.ts` in step with any asset added or removed.

## Classic site

`/classic` has its own copy of the text inside `app/components/*Section.tsx`, so a change of facts (job, projects, contact) must be made there and in `content.ts`.

## Constraints

- Keep what the town already supports: reduced motion, keyboard control, phones, and the plain-text fallback.
- Personal facts and claims come from the owner. Do not invent projects, dates or skills.
