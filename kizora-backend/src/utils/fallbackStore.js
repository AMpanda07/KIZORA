const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const STORE_PATH = process.env.FALLBACK_STORE_PATH || path.join(os.tmpdir(), 'kizora-fallback-store.json');

const emptyState = () => ({
  users: [],
  reviews: [],
  reviewVotes: [],
  userLists: [],
});

let state = null;

function loadState() {
  if (state) return state;
  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      state = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
        reviewVotes: Array.isArray(parsed.reviewVotes) ? parsed.reviewVotes : [],
        userLists: Array.isArray(parsed.userLists) ? parsed.userLists : [],
      };
      return state;
    }
  } catch {
    /* ignore corrupt fallback file and start fresh */
  }
  state = emptyState();
  return state;
}

function saveState() {
  try {
    const dir = path.dirname(STORE_PATH);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(STORE_PATH, JSON.stringify(loadState()), 'utf8');
  } catch {
    /* ignore disk write errors in read-only environments */
  }
}

function newId() {
  return crypto.randomUUID();
}

module.exports = {
  loadState,
  saveState,
  newId,
};
