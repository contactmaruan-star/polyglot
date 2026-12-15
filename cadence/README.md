# Cadence

A personal operating system for the loop **feel refreshed → get focused → execute → repeat**.
Local-first macOS app (Electron, one dev dependency, no runtime dependencies). All data stays on your Mac.

| Section | What it does |
|---|---|
| **Today** | Date and greeting, main mission, priorities (carry-overs are flagged), streak, focused time, completion %, hydration, habits, creative challenge, reflection status, "next best action". Last night's "tomorrow's mission" is offered each morning. |
| **Reset** | Configurable 7-step / ~7-minute ritual with a countdown, per-step completion, a 2-minute *mini reset*, history and stats. A finished reset nudges you toward a mini reset instead of repeating the whole ritual. |
| **Focus** | Pomodoro, deep work, custom timers, task selection, pause/resume, break suggestions, history and stats. Only time the timer was *running* counts. An active session survives relaunch. |
| **Creative Lab** | Daily challenge (curated, shuffle or your own), Inspiration Vault (tags, search, links/files), Ideas board (concept → developing → production → completed), creative streak + heatmap. |
| **Habits** | The eight default habits plus custom ones. Day / week / month views, streaks, 30-day consistency. Some habits complete automatically (water goal, a finished reset, 25 min focus, creative output, a saved reflection). |
| **Reflection** | The five questions, autosaved, searchable history. |
| **Mac Maintenance** | Live CPU, memory + pressure, SSD space, battery health/cycles; Downloads scan, Desktop count, login-items read, app list, Software Update shortcut, and recurring checklists (software and physical). |
| **Workspaces** | Production / Business / Creative Lab, each with its own tasks, backlog and launchable shortcuts (apps, folders, links). |
| **Analytics** | Focused hours, productive days, weekly consistency, most productive weekday, completion trend, habit consistency, resets, creative output, compared with the previous period. |

Shortcuts: `⌘1…⌘9, ⌘0` sections · `⌘N` new priority · `⇧⌘I` capture idea · `⇧⌘P` start/pause focus.

## Run

```bash
cd cadence
npm install
npm start            # launches the app
npm test             # unit tests for streaks, dates and daily statistics
npm run web          # browser preview at http://127.0.0.1:5173 (system features disabled)
npm run package      # builds Cadence.app (Apple Silicon) into dist/
```

## Design decisions

- **Streaks are forgiving.** A day counts if you did something real (≥25 min focus, a task, ≥half your habits, or creative output). One missed day never breaks a streak; two in a row do. Today being unfinished is never a miss.
- **Completion %** = (priorities done + mission + habits done) ÷ (priorities + mission + habits) for the day.
- **Persistence.** One JSON file in the app-data folder, written atomically with a rolling `.bak`; a corrupt file is set aside and the backup restored. Export/import and erase are in Settings.
- **Safety in Mac Maintenance.** Metrics are read-only. Folder scans (Downloads, Desktop, Applications) happen only when you click. The only destructive action is *Move to Trash* for items you tick in `~/Downloads`, after a native confirmation, and it is recoverable. System files and caches are never touched. Login items are read with `osascript`, so macOS may ask for Automation permission.
- **Security.** The UI runs sandboxed with context isolation, a strict CSP and no Node access. It talks to the system only through the narrow API in `preload.js`.

## Layout

```
main.js / preload.js         Electron main process, IPC, menu, system access
renderer/js/logic.js         pure logic (tested)   data.js defaults + content   store.js state + persistence
renderer/js/timers.js        focus engine          views/*.js one file per section
```

Verified in headless Chromium and under real Electron (Linux) in development: all flows, persistence across relaunch, IPC, scan/trash safety.
The macOS-only readers (`ioreg` battery, `memory_pressure`, `vm_stat`, `osascript`, window vibrancy) fall back gracefully but have not been run on a Mac yet, so please sanity-check the Mac Maintenance readouts on your MacBook.
