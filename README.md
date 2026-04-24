# Quiz Leaderboard System

A Node.js solution for the Bajaj Finserv Health / SRM Quiz Leaderboard Internship Assignment.

## Problem Summary

Poll a validator API 10 times, collect quiz scores across rounds, **deduplicate** events using `(roundId + participant)` as a composite key, aggregate scores per participant, build a sorted leaderboard, and submit once.

## Key Challenge: Deduplication

The API may return the same event data across multiple polls. Naively summing all events will produce incorrect totals. Each `(roundId, participant)` pair must only be counted **once**.

```
❌ Wrong:  Poll 1 → Alice R1 +10 | Poll 3 → Alice R1 +10 again → Total = 20
✅ Correct: Poll 1 → Alice R1 +10 | Poll 3 → Duplicate → SKIP    → Total = 10
```

## Algorithm

```
1. For poll in 0..9:
     GET /quiz/messages?regNo=<REG_NO>&poll=<poll>
     Wait 5 seconds (mandatory delay)

2. For each event in all responses:
     key = roundId + "::" + participant
     if key already seen → skip (duplicate)
     else → add score to participant's total

3. Sort participants by totalScore DESC → leaderboard

4. POST /quiz/submit with leaderboard → one time only
```

## Setup & Run

### Prerequisites
- Node.js v14+
- npm

### Install

```bash
git clone https://github.com/your-username/quiz-leaderboard.git
cd quiz-leaderboard
npm install
```

### Configure

Open `index.js` and update your registration number:

```js
const REG_NO = "AP23110010269";
```

### Run

```bash
node index.js
```

The script will:
- Poll the API **10 times** (poll index 0–9)
- Wait **5 seconds** between each poll
- Deduplicate events using `roundId::participant`
- Print the leaderboard with scores
- Submit the leaderboard **once**
- Print the submission result

Total runtime: ~45–50 seconds (10 polls × 5s delay).

## Project Structure

```
quiz-leaderboard/
├── index.js        # Main solution script
├── package.json
└── README.md
```

## API Reference

| Endpoint | Method | Description |
|---|---|---|
| `/quiz/messages` | GET | Fetch quiz events for a poll index |
| `/quiz/submit` | POST | Submit the final leaderboard |

**Base URL:** `https://devapigw.vidalhealthtpa.com/srm-quiz-task`

### GET /quiz/messages

Query params: `regNo`, `poll` (0–9)

```json
{
  "regNo": "2024CS101",
  "setId": "SET_1",
  "pollIndex": 0,
  "events": [
    { "roundId": "R1", "participant": "Alice", "score": 10 },
    { "roundId": "R1", "participant": "Bob",   "score": 20 }
  ]
}
```

### POST /quiz/submit

```json
{
  "regNo": "2024CS101",
  "leaderboard": [
    { "participant": "Bob",   "totalScore": 120 },
    { "participant": "Alice", "totalScore": 100 }
  ]
}
```

Response:

```json
{
  "isCorrect": true,
  "isIdempotent": true,
  "submittedTotal": 220,
  "expectedTotal": 220,
  "message": "Correct!"
}
```

## Dependencies

| Package | Purpose |
|---|---|
| `axios` | HTTP client for API calls |

## Author

Built for the Bajaj Finserv Health Internship Qualifier — SRM, April 2026.
