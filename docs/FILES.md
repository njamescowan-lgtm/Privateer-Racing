# File Map

Scripts load in this order (see `index.html`). They share one global scope, so a later file can use what an earlier file defines. A function defined in two files silently overrides the first one; the smoke test fails on that.

| # | File | Feature | Main entry points |
|---|------|---------|-------------------|
| 1 | `js/program.js` | Strength program data: phases, workouts, gym swaps, warm-ups | `PHASES`, `GYM`, `START_DEFAULT`, `skillsFor` |
| 2 | `js/core.js` | Store (IndexedDB + localStorage), save status, plan maths, migrations, error catcher | `Store`, `planAt`, `applyProgStart`, `setProgStart`, `saveResult`, `MIGRATIONS` |
| 3 | `js/views.js` | Today tab, Daily Alignment, weight, season cards, Settings, sheets | `render`, `renderToday`, `openDaily`, `saveDaily`, `openSettings`, `openSheet` |
| 4 | `js/garage-skills.js` | Week recap advice, bikes and garage, crash log, skills, breathing | `adviceFor`, `openBike`, `openCrash`, `skillsCard`, `openBreath` |
| 5 | `js/race.js` | Races, season phases, intervals, training load, race tab, race-day sheets | `seasonPhases`, `ivSuggest`, `renderRace`, `openRace`, `raceDayHtml` |
| 6 | `js/crew.js` | Crew roles and briefs, crew list, crew page statuses (one each), Helmsman page (skills, tracks, track library), daily streak, goals, mind training, nutrition | `TEAM`, `renderTeam`, `crewListHtml`, `renderRole`, `briefCard`, `mindCard`, `dailyStreakInfo` |
| 7 | `js/runner.js` | Workout player: steps, timers, rep and weight logging | `startRun`, `drawRunner`, `saveSession` |
| 8 | `js/backup-commute.js` | Backup, restore, safety copies, CSV export, commutes, power tests, drop-in reset, ride debrief | `doBackup`, `doRestore`, `exportData`, `safetyCopy`, `openCommute`, `openReset` |
| 9 | `js/habits-bikes.js` | Habit counting, water, sleep, bike chips, page watcher (sheet headers, Title Case) | `habCount`, `waterGoal`, `isRestDay`, `bandSheet`, `titleCase` |
| 10 | `js/life.js` | Life store (private habits, ratings, notes), Monthly tab | `Life`, `renderLife`, `avoidStreak` |
| 11 | `js/boot.js` | Skills picker, setup testing, line plans and POV study (cards on Helmsman), autosave, shortcuts, startup | `openSkillsPicker`, `openLinePlan`, `dqAutosave`, `runShortcut` |
| 12 | `js/alignment.js` | Habit icons, Daily Alignment panes | `HAB_ICOS`, `dqPanes` |
| 13 | `js/weekly.js` | Weekly Alignment rows, drawers, flags | `wkItems`, `wkHtml`, `openWeekly`, `isoWeek` |
| 14 | `js/tabs.js` | Weekly page, Plan history, one-orange-button rule | `renderWeeklyPage`, `renderHistory`, `weeklyRow`, `markPrimary` |
| 15 | `js/mottos.js` | Mottos and daily tip | `mottoHtml`, `tipHtml`, `mottosCard` |
| 16 | `js/habitpage.js` | Habit page: add, edit, order, hide | `openHabit`, `openAddHabit`, `setHabMeta` |
| 17 | `js/habitstats.js` | Rated-habit stats card on Monthly | `renderRatedStats` |
| 18 | `js/flair.js` | Plunder page and Race page black flag card, New PB toast and Trophy Case, Crew Rank, A-race Readiness, Park Day Punch Card, Phase Patches, race week, Phase Heat, habit streaks | `openPlunder`, `plunderCard`, `pbList`, `rankCard`, `raceReadyCard`, `punchCard`, `patchesCard`, `phaseSegs`, `flairDraw`, `habStreak`, `streaksTodayCard` |
| 19 | `js/bonus.js` | Bonus 15-min workouts (Core, Upper Body): Today card on rest days or after the day's session, preview, runner steps; logged as act "bonus", never counts toward Strength | `BONUS`, `bonusCard`, `openBonus`, `bonusSteps` |

## Where to Look

- **Something does not save:** `Store` and `saveResult` in `core.js`; `Life.save` in `life.js`.
- **A screen is built in steps:** functions such as `openDaily` and `render` list their steps in order; each step is a named function next to it.
- **Old data needs a fix:** add a step to `MIGRATIONS` in `core.js`. Restore runs any step the backup has not had yet.
- **New file:** add it to `index.html`, to `JS` in `sw.js`, and to the table above.
