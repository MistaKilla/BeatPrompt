\# TASK.md — BeatPrompt MVP Specification



\## 1. Project Overview

\*\*BeatPrompt\*\* is an open-source, cross-platform desktop application (Windows, macOS, Linux) designed like a simplified DAW (Digital Audio Workstation). It allows users to load an audio track (`.mp3` / `.wav`), play it back, and visually annotate time intervals across multiple tag tracks (e.g., `lip-sync`, `camera zoom`, `scene change`) in real time.



The annotated project automatically saves its state and exports a structured Markdown (`.md`) file with the same name as the audio file, ready to be fed into LLMs or AI video generation pipelines.



\---



\## 2. Tech Stack \& Tooling

\* \*\*Package Manager:\*\* \*\*`npm`\*\* (Strictly use `npm` and `package-lock.json` for all dependency installations and scripts; do not use yarn, pnpm, or bun).

\* \*\*Framework:\*\* Tauri v2 (React + TypeScript + Vite on frontend, Rust backend for native file system access and dialogs).

\* \*\*Styling \& UI:\*\* Tailwind CSS + `lucide-react` icons.

\* \*\*Audio \& Waveform:\*\* `wavesurfer.js` (v7+) for waveform rendering, playback control, scrubbing, and zoom.

\* \*\*State Management:\*\* Zustand (with clean separation of UI state, timeline state, and file persistence).

\* \*\*Theme:\*\* Dark mode by default (`#0f0f12` background, `#18181c` panels, `#27272a` borders), architected using CSS variables / Tailwind `dark` class to allow easy Light/Dark theme toggling in future updates.



\---



\## 3. UI Layout \& Components



\### A. Top Toolbar (Header)

1\. \*\*Open File / Project (`Open` button):\*\*

&#x20;  \* Opens a native file dialog accepting `.mp3`, `.wav`, or an existing `.beatprompt.json` project file.

&#x20;  \* When an audio file (e.g., `my\_song.mp3`) is opened:

&#x20;    \* Project Name becomes `my\_song`.

&#x20;    \* Checks if `my\_song.beatprompt.json` exists in the same folder; if yes, loads existing tracks and segments. If no, initializes a new project with default tag tracks.

2\. \*\*Tag Selector \& Track Adder:\*\*

&#x20;  \* \*\*Tag Dropdown / List:\*\* Displays available tags. Out-of-the-box presets:

&#x20;    \* `Lip-sync` (Color: `#ec4899` / Pink)

&#x20;    \* `Camera Zoom` (Color: `#3b82f6` / Blue)

&#x20;    \* `Camera Pan` (Color: `#06b6d4` / Cyan)

&#x20;    \* `Scene Cut` (Color: `#f59e0b` / Amber)

&#x20;    \* `Action / Motion` (Color: `#10b981` / Emerald)

&#x20;  \* \*\*Add Track (`+` button):\*\* Clicking a preset or `+` adds a new horizontal lane (Track) to the timeline below the waveform.

&#x20;  \* \*\*Create Custom Tag (`+ Custom Tag` modal/popover):\*\* Allows user to enter a custom tag name and pick a color, adding it to the preset list and creating a track for it.

3\. \*\*Transport Controls \& Timecode:\*\*

&#x20;  \* Play / Pause button, Stop/Rewind button.

&#x20;  \* Current timestamp / Total duration display (`MM:SS.ms`).

&#x20;  \* Horizontal Zoom slider (synced with mouse wheel zoom).



\### B. Main Workspace (Synchronized Timeline)

The workspace consists of a vertically scrollable container with horizontally synchronized scrolling and zooming:

1\. \*\*Master Audio Track (Top sticky pane):\*\*

&#x20;  \* Renders the audio waveform via `wavesurfer.js`.

&#x20;  \* Displays a time ruler (seconds/milliseconds) and a vertical red/white playhead line spanning across the waveform and all tag tracks below.

&#x20;  \* Clicking anywhere on the waveform or ruler seeks the playhead to that exact timestamp.

2\. \*\*Tag Tracks (Lower panes):\*\*

&#x20;  \* A vertical list of horizontal tracks corresponding to added tags (e.g., Track 1: `Lip-sync`, Track 2: `Camera Zoom`).

&#x20;  \* \*\*Left Track Header (\~180px fixed width):\*\* Shows the tag color badge, tag name, active selection indicator, and a delete track button.

&#x20;  \* \*\*Track Lane (Timeline area):\*\* Displays colored rectangular blocks (Segments) representing annotated intervals `\[startTime, endTime]`.

&#x20;  \* \*\*Active Track Selection:\*\* Clicking a track highlights it as the \*\*Selected Track\*\* (visual border/glow). Only one track is selected at a time.



\---



\## 4. Core Interaction Mechanics (Crucial)



\### 1. Real-Time Annotation via `Spacebar`

The workflow is optimized for marking cues by ear while listening to the song:

\* \*\*When a Tag Track IS selected:\*\*

&#x20; \* \*\*1st `Space` press:\*\* Places an \*\*Opening Marker\*\* at the current playhead timestamp (`startTime`). A live, growing semi-transparent block renders from `startTime` to the moving playhead while audio plays.

&#x20; \* \*\*2nd `Space` press:\*\* Places a \*\*Closing Marker\*\* at the current playhead timestamp (`endTime`), finalizing and saving the segment block.

&#x20; \* \*(Note: If audio is paused when pressing Space on a selected track, start playback and place the opening marker simultaneously).\*

\* \*\*When NO Track is selected (or `Shift + Space` is pressed):\*\*

&#x20; \* `Space` toggles standard \*\*Play / Pause\*\* of the audio track.

&#x20; \* \*(Ensure keyboard shortcuts do not fire when typing inside text inputs/modals).\*



\### 2. Mouse Wheel Zoom \& Navigation

\* \*\*`Ctrl + Mouse Wheel` (or `Cmd + Mouse Wheel` on macOS)\*\* anywhere over the timeline smoothly zooms the horizontal scale (pixels per second) of both the waveform and all tag tracks simultaneously, keeping the view centered around the cursor or playhead.

\* \*\*`Shift + Mouse Wheel` (or standard horizontal scroll)\*\* scrolls the timeline left and right.

\* \*\*Standard `Mouse Wheel`\*\* scrolls the vertical list of tag tracks.



\### 3. Manual Editing \& Inspection

\* Clicking an existing segment block selects it, allowing the user to:

&#x20; \* Drag its left/right edges to fine-tune `startTime` / `endTime`.

&#x20; \* Press `Delete` / `Backspace` to remove the segment.

&#x20; \* Add an optional text note / prompt description to that specific segment (shown in a compact bottom or right inspector bar).



\---



\## 5. Auto-Save \& Markdown Export Format



Every change (adding a track, creating/moving/deleting a segment, editing a note) triggers a debounced auto-save (500ms) into two files inside the same directory as the source audio file:



1\. \*\*`<song\_name>.beatprompt.json`\*\* (Internal state for lossless reloading of colors, track order, and exact float timestamps).

2\. \*\*`<song\_name>.md`\*\* (Human-readable \& AI-ready output file).



\### Target `.md` File Structure:

```markdown

\# BeatPrompt Timeline: <song\_name>

\- \*\*Audio File:\*\* `<song\_name>.mp3`

\- \*\*Duration:\*\* `03:24.50`



\## Timeline Segments (Chronological)



| Start | End | Duration | Tag | Notes / Prompt Cue |

| :--- | :--- | :--- | :--- | :--- |

| 00:00.00 | 00:04.20 | 4.20s | Camera Zoom | |

| 00:04.20 | 00:15.80 | 11.60s | Lip-sync | |

| 00:12.00 | 00:14.50 | 2.50s | Camera Pan | |



\## Raw Structured Data (For LLM Prompt Generation)

\- `\[00:00.00 - 00:04.20]` \*\*Camera Zoom\*\*: (no notes)

\- `\[00:04.20 - 00:15.80]` \*\*Lip-sync\*\*: (no notes)

\- `\[00:12.00 - 00:14.50]` \*\*Camera Pan\*\*: (no notes)

```



\---



\## 6. Step-by-Step Implementation Plan for AI

1\. \*\*Scaffold Project:\*\* Initialize Tauri v2 + React + TypeScript + Tailwind CSS using `npm`. Configure Tauri v2 capabilities/permissions (`fs`, `dialog`) to allow reading audio files and writing `.json`/`.md` files in the user-selected folder.

2\. \*\*State \& Data Model:\*\* Create the Zustand store (`Project`, `Track`, `Segment`, `TagPreset`) and the Markdown serializer function.

3\. \*\*Audio Engine \& Zoom:\*\* Integrate `wavesurfer.js` in the top panel with Play/Pause, seeking, time display, and `Ctrl + Wheel` / slider zoom synchronization across all tracks.

4\. \*\*Tracks \& Real-Time Spacebar Logic:\*\* Build the track list UI, track selection state, and the two-step `Spacebar` interval recording mechanism with live visual feedback.

5\. \*\*Segment Editing \& Persistence:\*\* Implement segment resizing/deletion, optional note input, and automatic saving to `.beatprompt.json` and `.md`.



