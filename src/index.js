import express from "express";
import redis from "ioredis";

const app = express();
app.use(express.json());

const Redis = new redis(process.env.REDIS_URL || "redis://localhost:6379");

app.post("/post/:id/view", async (req, res) => {
  const postId = req.params.id;
  await Redis.incr(`post:${postId}:views`);
  res.json({ message: `View count for post ${postId} incremented` });
});

app.get("/leaderboard", async (req, res) => {
  try {
    const results = await Redis.zrevrange("leaderboard", 0, -1, "WITHSCORES");

    // zrevrange with WITHSCORES returns [key, score, key, score, ...]
    const leaderboard = [];
    for (let i = 0; i < results.length; i += 2) {
      leaderboard.push({
        postId: results[i].replace("post:", "").replace(":views", ""),
        views: parseInt(results[i + 1]),
      });
    }

    res.json(leaderboard);
  } catch (error) {
    console.error("Error fetching leaderboard:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.get("/leaderboard/:id/rank", async (req, res) => {
  const userId = req.params.id;

  const rank = await Redis.zrevrank("leaderboard", `post:${userId}:views`);

  if (rank === null) {
    return res.status(404).json({ error: "Post not found in leaderboard" });
  }

  res.json({ postId: userId, rank: rank + 1 }); // Ranks are 0-indexed, so we add 1
});

app.post("/leaderboard/score", async (req, res) => {
  try {
    const { postId, views } = req.body;
    console.log(postId, views);

    if (!postId || typeof views !== "number") {
      return res.status(400).json({ error: "Invalid request body" });
    }

    await Redis.zincrby("leaderboard", views, `post:${postId}:views`);
    res.json({ message: `Score for post ${postId} updated by ${views} views` });
  } catch (error) {
    console.error("Error updating score:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.listen(3000, () => {
  console.log("Server is running on port 3000");
});
