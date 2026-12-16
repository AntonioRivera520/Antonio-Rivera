# Downfield | NFL prop research

On 64-bit Windows with .NET Framework 4.5+ download the repository ZIP, extract it, run build.cmd and open Downfield.exe. Keep its console open during use. The app opens a local browser tab and serves only its embedded page and fixed ESPN and BettingPros requests on a loopback port. Close the console to stop it. No API key, account or payment. Opening index.html directly can fail due to ESPN browser restrictions.

1. Choose a regular season (2021 onward) and matchup week. Next scheduled looks for the first future kickoff.
2. Load ESPN data. The first load can request up to 18 weekly scoreboards and one summary per earlier completed game, three at a time. Refresh box scores bypasses the local cache. Check the missing-games warning before interpreting any numbers.
3. Choose a scheduled team, player and market. Enter a line or import a simple UTF-8 CSV using the displayed names.

```csv
team,player,market,line
NE,Drake Maye,Passing yards,177.5
```

The example is illustrative. Manual lines supplement the automatic consensus snapshot. CSV cells cannot contain commas or newlines. Imports stay in the browser. Duplicate identical selections are ignored. Loading a season or refreshing clears the board.

## Interpretation

Only completed games from earlier regular-season weeks are included. Week 1 has no earlier games. Historical weeks use currently available results, not archived snapshots. ESPN can change its public endpoints, correct results, omit players or throttle requests. A missing schedule means the game count itself may be incomplete. Final box scores are cached in browser storage when available for the current local origin. Restarting the launcher changes the port and starts a new cache.

This is an offensive prop tool. The roster is inferred from each player's most recent offensive box score, not a live depth chart. The same ESPN player ID carries history across teams. Check transfers, availability, kickoff and injuries independently. No reported stat means no observation, not zero. This can bias rates, especially for low-volume players. Recent windows use the last reported games for that specific market. Team averages use available values for each field across the full selected history. Net team passing differs from individual passing yards. A push is excluded from the over percentage. No odds, expected returns or predictive probabilities are claimed.

## Development

Run `node test.cjs` with Node 18+ for offline tests using synthetic schedules, box scores and browser controls. No external packages. The app itself does not need Node.

Adapted from [Jaret Priddy's NFL Stats and Props Analyzer](https://github.com/jaretpr/NFL_Stats_Props_Analyzer) under the included MIT license. This browser rewrite follows its ESPN scoreboard/summary and stat comparison workflow, replacing desktop spreadsheets and The Odds API with local line entry. Independent of ESPN and the NFL.

## Consensus shortlist

Loading the current slate automatically checks the first page of [BettingPros NFL trends](https://www.bettingpros.com/nfl/props/over-under-trends/). Refresh lines checks again. This public page can change, throttle requests or show only a subset of available markets. No account, paid odds service or credentials are used. The page timestamp is not an individual quote timestamp. Confirm prices and availability at your sportsbook. The snapshot expires after 30 minutes or at the earliest matched kickoff. Manual board entries remain static.

Only match a unique normalized name on the same team, opponent, season and week with identical over and under consensus lines. Missing ESPN requests suspend screening. Skip started matchups, flagged injuries and absent latest-game stats. The injury field may be incomplete. Propdesk minimums for passing yards, attempts, completions, passing TDs, receiving yards, receptions, rushing yards and carries are 175, 20, 15, 1, 20, 3, 30 and 10 respectively. Require a winning threshold of at least 60% of the season median. Only these eight markets are screened.

Rank by streak, historical hit percentage then recent hits. Require at least 8 decisions, 60% hits, 3 hits in the last 5 reported observations, positive average signed margin and odds of -350 or better. The historical rate must exceed the raw American price break-even rate. Pushes interrupt streaks and are excluded from season decisions. This is a retrospective screen across many lines, not a calibrated forecast or proof of positive expected value. The app does not adjust the ranking for defensive strength, injuries beyond the feed flag, or playing-time changes.
