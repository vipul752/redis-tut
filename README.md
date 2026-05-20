# Redis Leaderboard API

A simple leaderboard system built with Express.js and Redis that tracks post view counts and rankings.

## Table of Contents
- [Setup](#setup)
- [API Endpoints](#api-endpoints)
- [Redis Keywords Explained](#redis-keywords-explained)
- [Testing with Postman](#testing-with-postman)

---

## Setup

### Prerequisites
- Node.js (v14+)
- Docker & Docker Compose

### Installation

1. Clone the repository:
```bash
cd leaderboard-redis
```

2. Install dependencies:
```bash
npm install
```

3. Start Redis with Docker:
```bash
docker-compose up -d
```

4. Run the server:
```bash
npm run dev
```

Server will run on `http://localhost:3000`

---

## API Endpoints

### 1. POST `/post/:id/view`
Increment the view count for a specific post.

**Request:**
```
POST http://localhost:3000/post/1/view
```

**Response:**
```json
{ "message": "View count for post 1 incremented" }
```

---

### 2. POST `/leaderboard/score`
Add or update a post's score in the leaderboard.

**Request:**
```
POST http://localhost:3000/leaderboard/score
Content-Type: application/json

{
  "postId": "1",
  "views": 100
}
```

**Response:**
```json
{ "message": "Score for post 1 updated by 100 views" }
```

---

### 3. GET `/leaderboard`
Fetch the entire leaderboard sorted by views in descending order.

**Request:**
```
GET http://localhost:3000/leaderboard
```

**Response:**
```json
[
  { "postId": "1", "views": 150 },
  { "postId": "2", "views": 100 },
  { "postId": "3", "views": 50 }
]
```

---

### 4. GET `/leaderboard/:id/rank`
Get the rank of a specific post in the leaderboard.

**Request:**
```
GET http://localhost:3000/leaderboard/1/rank
```

**Response:**
```json
{ "postId": "1", "rank": 1 }
```

---

## Redis Keywords Explained

### 1. **INCR** - Increment a Number
```javascript
await Redis.incr(`post:${postId}:views`);
```

**What it does:**
- Increments the value of a key by 1
- If the key doesn't exist, it sets it to 1
- Returns the new value

**Use Case:** Counting views, likes, clicks, etc.

**Example:**
```
Before: post:1:views = 5
After:  post:1:views = 6
```

---

### 2. **ZINCRBY** - Increment a Score in Sorted Set
```javascript
await Redis.zincrby("leaderboard", views, `post:${postId}:views`);
```

**What it does:**
- Adds a specified increment to the score of a member in a sorted set
- If member doesn't exist, it's created with the increment as its score
- Returns the new score

**Syntax:** `ZINCRBY key increment member`

**Use Case:** Updating leaderboard scores, rankings

**Example:**
```
Before: leaderboard = { "post:1:views": 50 }
After:  leaderboard = { "post:1:views": 150 }  (added 100)
```

---

### 3. **ZREVRANGE** - Get Range in Reverse Order with Scores
```javascript
const results = await Redis.zrevrange("leaderboard", 0, -1, "WITHSCORES");
```

**What it does:**
- Returns members of a sorted set in reverse order (highest to lowest score)
- `0` to `-1` means return all elements (0 = start, -1 = end)
- `WITHSCORES` includes the score values in the result
- Returns alternating array: `[member, score, member, score, ...]`

**Syntax:** `ZREVRANGE key start stop [WITHSCORES]`

**Use Case:** Getting top rankings, leaderboard

**Example Output:**
```javascript
["post:1:views", "150", "post:2:views", "100", "post:3:views", "50"]
```

---

### 4. **ZREVRANK** - Get Rank in Reverse Order
```javascript
const rank = await Redis.zrevrank("leaderboard", `post:${userId}:views`);
```

**What it does:**
- Returns the rank of a member in a sorted set (0-indexed)
- Rank is in reverse order (highest score = rank 0)
- Returns `null` if member doesn't exist

**Syntax:** `ZREVRANK key member`

**Use Case:** Finding position of a specific post in leaderboard

**Example:**
```
Leaderboard: post:1:views (score: 150) → rank 0
             post:2:views (score: 100) → rank 1
             post:3:views (score: 50)  → rank 2
```

**Note:** In the code, we add 1 to display ranks starting from 1 instead of 0.

---

### 5. **KEYS** - Find Keys by Pattern
```javascript
const keys = await Redis.keys("post:*:views");
```

**What it does:**
- Finds all keys matching a pattern
- `*` is a wildcard that matches any characters
- Returns an array of matching keys

**Syntax:** `KEYS pattern`

**Patterns:**
- `post:*:views` → matches `post:1:views`, `post:2:views`, etc.
- `user:*` → matches `user:1`, `user:2`, etc.
- `*:email` → matches `user:1:email`, `admin:2:email`, etc.

**⚠️ Warning:** KEYS can be slow on large databases. Use SCAN for production systems.

---

## Data Structures Used

### String (for view counts)
```
Key: post:1:views
Value: 150
```

### Sorted Set (for leaderboard)
```
Key: leaderboard
Members with Scores:
  - post:1:views → 150
  - post:2:views → 100
  - post:3:views → 50
```

---

## Testing with Postman

### Quick Test Sequence

1. **Add scores to leaderboard:**
   ```
   POST http://localhost:3000/leaderboard/score
   Body: { "postId": "1", "views": 100 }
   ```

2. **Add more posts:**
   ```
   POST http://localhost:3000/leaderboard/score
   Body: { "postId": "2", "views": 80 }
   
   POST http://localhost:3000/leaderboard/score
   Body: { "postId": "3", "views": 60 }
   ```

3. **View full leaderboard:**
   ```
   GET http://localhost:3000/leaderboard
   ```

4. **Increment a post's views:**
   ```
   POST http://localhost:3000/post/1/view
   POST http://localhost:3000/post/1/view
   ```

5. **Check specific rank:**
   ```
   GET http://localhost:3000/leaderboard/1/rank
   ```

---

## Redis Data Persistence

The `docker-compose.yml` includes `--appendonly yes` which enables AOF (Append-Only File) persistence:
- Every write operation is logged to disk
- Data survives container restarts
- Stored in `redis_data` volume

---

## Common Redis Commands Reference

| Command | Purpose | Example |
|---------|---------|---------|
| `INCR` | Increment a value | `INCR counter` |
| `DECR` | Decrement a value | `DECR counter` |
| `GET` | Get string value | `GET key` |
| `SET` | Set string value | `SET key value` |
| `ZADD` | Add member to sorted set | `ZADD leaderboard 100 user:1` |
| `ZINCRBY` | Increment sorted set score | `ZINCRBY leaderboard 10 user:1` |
| `ZRANGE` | Get range (ascending) | `ZRANGE leaderboard 0 -1` |
| `ZREVRANGE` | Get range (descending) | `ZREVRANGE leaderboard 0 -1` |
| `ZRANK` | Get rank (ascending) | `ZRANK leaderboard user:1` |
| `ZREVRANK` | Get rank (descending) | `ZREVRANK leaderboard user:1` |
| `KEYS` | Find keys by pattern | `KEYS user:*` |
| `DEL` | Delete key | `DEL key` |
| `FLUSHDB` | Clear all keys | `FLUSHDB` |

---

## Environment Variables

Create a `.env` file to override Redis URL:
```
REDIS_URL=redis://localhost:6379
```

---

## Troubleshooting

**Server won't start?**
- Make sure Redis is running: `docker-compose ps`
- Check Redis connection: `docker-compose logs redis`

**Can't connect to Redis?**
- Verify Redis container is running: `docker ps`
- Check port 6379 is available
- Restart containers: `docker-compose restart`

**Data not persisting?**
- Ensure `redis_data` volume is properly mounted
- Check Docker volume: `docker volume ls`
