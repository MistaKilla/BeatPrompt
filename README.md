# BeatPrompt

A lightweight, DAW-like timeline editor for annotating songs. Mark lip-sync, camera moves and scene beats on tag lanes while the track plays, and BeatPrompt keeps a lossless project file plus an AI-ready Markdown export next to the audio.

**English** · [Русская версия](README.ru.md)

[![CI](https://github.com/MistaKilla/BeatPrompt/actions/workflows/ci.yml/badge.svg?branch=develop)](https://github.com/MistaKilla/BeatPrompt/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/MistaKilla/BeatPrompt)](https://github.com/MistaKilla/BeatPrompt/releases/latest)

**[Download the latest Windows release](https://github.com/MistaKilla/BeatPrompt/releases/latest)** — installer or portable exe.

![BeatPrompt timeline](docs/screenshots/timeline.png)

![Segment selected with the note inspector](docs/screenshots/segment-note.png)

## Status

Steps 1–5 of [`TASK.md`](./TASK.md) are implemented:

- Tauri v2 + React 19 + TypeScript + Vite + Tailwind CSS v4.
- Native open dialog, scoped file-system access, dark theme by default (CSS-variable based, light theme already wired).
- WaveSurfer waveform with transport, seeking, ruler, playhead and cursor-anchored `Ctrl + wheel` zoom.
- Bottom seek bar for dragging through the song without hunting for the waveform.
- Horizontal scroll/zoom synchronized across the waveform, ruler and every tag lane.
- Tag lanes with presets and custom tags, segment recording via the two-step Spacebar flow.
- Segment selection, edge resizing, deletion and a bottom inspector for notes.
- Debounced auto-save of `<song>.beatprompt.json` and `<song>.md`, flushed before the window closes.

## Prerequisites

- Node.js 20.18+ and npm (the project intentionally uses `npm` + `package-lock.json`).
- Rust stable (resolved against Tauri 2.12 / Rust 1.93).
- Tauri v2 platform prerequisites: on Windows, MSVC Build Tools **and** a Windows SDK, plus the WebView2 runtime. Check with `npx tauri info`.
- `npx tauri info` can report a false negative for the SDK when it was installed standalone rather than as a Visual Studio component; `cargo build` is the source of truth.
- npm packages are pinned to the Tauri 2.12 minor and Rust crates to versions compatible with Rust 1.93 (`tauri-plugin-fs` 2.7.1, `tauri-plugin-dialog` 2.8.4). Keep them in sync: a major/minor mismatch between the `tauri` crate and `@tauri-apps/api` is rejected by the CLI.

## Commands

```bash
npm install          # install dependencies
npm run dev          # Vite only (no native file access)
npm run desktop:dev  # run the real desktop app
npm run desktop:build
npm run typecheck
npm test             # Vitest: time, serializer, project normalization, shortcuts, resize math
npm run build
```

`npm run desktop:build` writes a portable `src-tauri/target/release/beatprompt.exe` and an NSIS
installer under `src-tauri/target/release/bundle/nsis/`. Build with
`npx tauri build --bundles nsis` to skip the WiX/MSI step.

## Shortcuts

| Key | Action |
| --- | --- |
| `Space` (track selected) | Open a segment at the playhead; press again to close it |
| `Space` (no track selected) / `Shift + Space` | Play / pause |
| `Delete` / `Backspace` | Delete the selected segment |
| `Esc` | Cancel recording, close the inspector, close menus |
| `Ctrl`/`Cmd` + wheel | Zoom around the pointer |
| `Shift` + wheel | Pan the timeline horizontally |
| Horizontal wheel / trackpad tilt | Pan the timeline from anywhere in the workspace |
| Wheel | Scroll the tag lanes vertically |
| Click / drag the waveform | Seek the playhead |
| Drag the bottom seek bar | Seek the playhead |
| Click a tag lane | Select that track without moving the playhead |
| Drag a segment edge | Resize the segment without moving the playhead |

## Persistence contract

Opening `my_song.mp3` derives the project name from the file name. Everything stays next to the song:

| File | Purpose |
| --- | --- |
| `my_song.beatprompt.json` | Lossless project: tracks, colors, exact float timestamps, notes, custom tags |
| `my_song.md` | Human-readable / LLM-ready export, regenerated on every save |

The Markdown serializer is deterministic (no timestamps), so a save only rewrites the file when the annotation actually changed. An existing `my_song.beatprompt.json` is restored automatically when the audio file is opened.

Every mutation marks the project dirty; [`startAutoSave()`](./src/lib/persistence.ts) debounces writes by 500 ms, serializes them, and writes both files. Closing the window flushes pending edits first.

## File-system permissions

Capabilities live in [`src-tauri/capabilities/default.json`](./src-tauri/capabilities/default.json). The main window gets:

- `core:default` and `core:window:allow-destroy` (flush-on-close).
- `dialog:allow-open` / `dialog:allow-message`.
- `fs:allow-read-text-file`, `fs:allow-write-text-file`, `fs:allow-read-file`, `fs:allow-write-file`, `fs:allow-exists`, `fs:allow-read-dir`, `fs:allow-stat`, scoped to `**`.

The app never invents a path: the folder is always the one the user picked in the native dialog. Audio bytes are read through the fs plugin and decoded from memory, so no custom asset protocol is exposed.

## Architecture

```
src/
  types/project.ts          Project / Track / Segment / TagPreset + on-disk constants
  lib/
    project.ts              path derivation, factories, JSON parse/normalize
    markdown.ts             deterministic Markdown serializer
    persistence.ts          debounced two-file auto-save + flush
    annotation.ts           Spacebar annotation flow (start / close / finish)
    shortcuts.ts            pure Spacebar decision logic
    timeline.ts             zoom, ticks, pixel/time conversion, scroll clamping
    segmentEdit.ts          resize math with duration + minimum length
    tags.ts                 built-in tag presets + custom-tag palette
    time.ts                 MM:SS.cc formatting, timecode parsing, ruler labels
    fs.ts                   native dialog + fs wrappers (desktop-only guard)
    theme.ts                theme persistence / document class
  store/
    projectStore.ts         project data + open/save state + track/segment mutations
    audioStore.ts           WaveSurfer instance, transport, playhead, scroll, zoom
    uiStore.ts              selection, pending annotation, modals, theme, zoom
  components/
    AppHeader.tsx           Open / tags / custom tag / save state / theme
    editor/                 tag menu, custom-tag dialog, transport bar, workspace, inspector
    timeline/               waveform, ruler, playhead, lanes, segment blocks, pending block
src-tauri/
  capabilities/default.json ACL for dialog + fs
  tauri.conf.json           window, bundle
  src/lib.rs                Tauri builder with the dialog/fs plugins
```

### Notes on decisions

- WaveSurfer renders the waveform into tiled canvases, so deep zoom stays cheap even for long songs.
- The waveform owns the horizontal scroll position; the ruler and all lanes follow it with a CSS translate, which keeps every row pixel-aligned without nested scrollbars.
- The Spacebar flow is a pure state machine (`shortcuts.ts`) with store side effects in `annotation.ts`, so the two-step logic is unit-tested independently of audio.
- Custom tags are per-project (stored in the JSON) and survive reloads.

## Verification

- `npm run typecheck`, `npm test` (63 tests) and `npm run build` pass.
- `cargo check`, `cargo fmt --check` and `npx tauri build --debug --no-bundle` pass with Rust 1.93 and the Windows 11 SDK.
- A browser smoke run with a mocked Tauri IPC layer covers: open audio, add preset/custom lanes, record a segment with Space, edit a note, resize a segment by dragging, zoom, auto-save to both files, and restoring the project after reload.
