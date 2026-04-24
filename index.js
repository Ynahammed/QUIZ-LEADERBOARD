const axios = require("axios");

const BASE_URL = "https://devapigw.vidalhealthtpa.com/srm-quiz-task";
const REG_NO = "AP23110010269";
const POLL_COUNT = 10;
const POLL_DELAY_MS = 5000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function pollQuizMessages(pollIndex) {
  const url = `${BASE_URL}/quiz/messages?regNo=${REG_NO}&poll=${pollIndex}`;
  console.log(`[Poll ${pollIndex}] Fetching: ${url}`);
  try {
    const response = await axios.get(url);
    console.log(
      `[Poll ${pollIndex}] Received ${response.data.events?.length ?? 0} events`
    );
    return response.data;
  } catch (err) {
    console.error(
      `[Poll ${pollIndex}] Error: ${err.response?.status} ${err.message}`
    );
    return null;
  }
}

async function submitLeaderboard(leaderboard) {
  const url = `${BASE_URL}/quiz/submit`;
  const payload = { regNo: REG_NO, leaderboard };
  console.log("\n[Submit] Posting leaderboard...");
  console.log("[Submit] Payload:", JSON.stringify(payload, null, 2));
  try {
    const response = await axios.post(url, payload);
    console.log("[Submit] Response:", JSON.stringify(response.data, null, 2));
    return response.data;
  } catch (err) {
    console.error(
      `[Submit] Error: ${err.response?.status} ${err.message}`,
      err.response?.data
    );
    return null;
  }
}

async function main() {
  console.log("=== Quiz Leaderboard System ===");
  console.log(`Registration No: ${REG_NO}`);
  console.log(`Total Polls: ${POLL_COUNT}`);
  console.log(`Delay between polls: ${POLL_DELAY_MS / 1000}s\n`);

  // Step 1: Poll API 10 times with 5s delay between each
  const allResponses = [];
  for (let i = 0; i < POLL_COUNT; i++) {
    const data = await pollQuizMessages(i);
    if (data) allResponses.push(data);
    if (i < POLL_COUNT - 1) {
      console.log(
        `[Poll ${i}] Waiting ${POLL_DELAY_MS / 1000}s before next poll...\n`
      );
      await sleep(POLL_DELAY_MS);
    }
  }

  // Step 2: Deduplicate using (roundId + participant) as unique key
  console.log("\n=== Processing Responses ===");
  const seenEvents = new Set();
  const scoreMap = {};

  for (const response of allResponses) {
    const events = response.events ?? [];
    for (const event of events) {
      const dedupeKey = `${event.roundId}::${event.participant}`;
      if (seenEvents.has(dedupeKey)) {
        console.log(
          `[Dedupe] DUPLICATE skipped: ${dedupeKey} (score: ${event.score})`
        );
        continue;
      }
      seenEvents.add(dedupeKey);
      scoreMap[event.participant] =
        (scoreMap[event.participant] ?? 0) + event.score;
      console.log(
        `[Dedupe] Accepted: ${dedupeKey} → ${event.participant} +${event.score}`
      );
    }
  }

  // Step 3: Build leaderboard sorted by totalScore descending
  const leaderboard = Object.entries(scoreMap)
    .map(([participant, totalScore]) => ({ participant, totalScore }))
    .sort((a, b) => b.totalScore - a.totalScore);

  const totalScore = leaderboard.reduce((sum, e) => sum + e.totalScore, 0);

  console.log("\n=== Leaderboard ===");
  leaderboard.forEach((entry, i) => {
    console.log(
      `#${i + 1} ${entry.participant}: ${entry.totalScore} pts`
    );
  });
  console.log(`\nTotal Score (all users): ${totalScore}`);

  // Step 4: Submit once
  const result = await submitLeaderboard(leaderboard);

  if (result) {
    console.log("\n=== Submission Result ===");
    console.log(`Correct: ${result.isCorrect}`);
    console.log(`Idempotent: ${result.isIdempotent}`);
    console.log(`Submitted Total: ${result.submittedTotal}`);
    console.log(`Expected Total: ${result.expectedTotal}`);
    console.log(`Message: ${result.message}`);
  }
}

main().catch(console.error);
