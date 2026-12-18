# SpoolStack

**SpoolStack** is a fast-paced 5-rod color ring sorting puzzle game inspired by the classic physical tabletop ring-stacking challenge.

Play live at **[spoolstack.amitkhichar.in](https://spoolstack.amitkhichar.in/)**

## How the Game Works

- **Board Setup:** 5 vertical rods (capacity of **8 rings** each). The middle rod (`3`) starts **empty**, and the other 4 rods each start with **8 mixed spool rings** — **2 of each color** (**Red**, **Blue**, **Amber**, **Silver**).
- **Goal:** Move one top ring at a time onto any rod with available space (`< 8` rings) until **4 rods each hold 8 rings of a single color** (and 1 rod remains empty) before time runs out.
- **Timer:** Starts automatically on your first move. Defaults to **2 minutes** (`02:00`) and can be adjusted from **1 to 10 minutes** in the top-right selector.

## Controls

- **Mouse / Touch:** Click or tap any rod (or its numbered `1`–`5` base button) to lift its top ring, then click another rod with space to drop it.
- **Keyboard Shortcuts:**
  - `1`–`5`: Select / place a ring on rods 1–5
  - `Z` or `Backspace`: Undo last move
  - `R`: Reset current board
  - `N`: Shuffle a new board
  - `Esc`: Deselect lifted ring

## Repo Setup

Clone the repository, install dependencies, and start the dev server in one step:

```bash
npm install && npm run dev
```

### Other Scripts

- `npm run build` — Type-check and build for production
- `npm run lint` — Run ESLint checks
- `npm run preview` — Preview the production build locally
