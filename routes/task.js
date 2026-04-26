const express = require("express");
const router = express.Router();
const Task = require("../models/Task");
const DeadLetter = require("../models/DeadLetter");
const { emailQueue } = require("../queues/emailQueue");
const { smsQueue } = require("../queues/smsQueue");
const { analyticsQueue } = require("../queues/analyticsQueue");

const MAX_ATTEMPTS = 3;

const retryConfig = {
  attempts: 3,
  backoff: { type: "exponential", delay: 1000 },
};

// ─────────────────────────────────────────
// save to dead letter if all retries fail
// ─────────────────────────────────────────
const saveToDeadLetter = async (payload) => {
  try {
    await DeadLetter.create(payload);
    console.log("[DEAD LETTER] ❌ Saved failed job to dead letter");
  } catch (err) {
    console.log("[DEAD LETTER] 🔥 Could not save to dead letter:", err.message);
  }
};

// ─────────────────────────────────────────
// background function
// runs AFTER response is sent
// ─────────────────────────────────────────
const processRegistration = async ({ name, email, phone, userId }) => {
  // Step 1 — create DB records with retry
  let emailTask, smsTask, analyticsTask;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      [emailTask, smsTask, analyticsTask] = await Promise.all([
        Task.create({
          type: "send-welcome-email",
          data: { name, email, userId },
        }),
        Task.create({
          type: "send-welcome-sms",
          data: { name, phone, userId },
        }),
        Task.create({ type: "track-registration", data: { userId } }),
      ]);
      console.log("[REGISTER] ✅ DB records created");
      break;
    } catch (err) {
      console.log(
        `[REGISTER] DB create failed, attempt ${attempt}/${MAX_ATTEMPTS}`,
      );

      if (attempt === MAX_ATTEMPTS) {
        await saveToDeadLetter({
          stage: "db-create",
          data: { name, email, phone, userId },
          error: err.message,
        });
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
    }
  }

  // Step 2 — add to queues with retry
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      await Promise.all([
        emailQueue.add(
          "send-welcome-email",
          { taskId: emailTask._id, name, email, userId },
          retryConfig,
        ),
        smsQueue.add(
          "send-welcome-sms",
          { taskId: smsTask._id, name, phone, userId },
          retryConfig,
        ),
        analyticsQueue.add(
          "track-registration",
          { taskId: analyticsTask._id, userId },
          retryConfig,
        ),
      ]);
      console.log("[REGISTER] ✅ Jobs added to queues");
      break;
    } catch (err) {
      console.log(
        `[REGISTER] Queue add failed, attempt ${attempt}/${MAX_ATTEMPTS}`,
      );

      if (attempt === MAX_ATTEMPTS) {
        await saveToDeadLetter({
          stage: "queue-add",
          data: { name, email, phone, userId },
          taskIds: {
            emailTaskId: emailTask._id,
            smsTaskId: smsTask._id,
            analyticsTaskId: analyticsTask._id,
          },
          error: err.message,
        });
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
    }
  }
};

// ─────────────────────────────────────────
// POST /api/tasks/register
// ─────────────────────────────────────────
router.post("/register", async (req, res) => {
  const { name, email, phone, userId } = req.body;

  if (!name || !email || !phone) {
    return res
      .status(400)
      .json({ message: "name, email and phone are required" });
  }

  // respond instantly
  res.status(201).json({
    message: "User registered successfully",
    note: "Welcome email, SMS and analytics are being processed in background",
  });

  // run in background — .catch() so it never crashes the process
  processRegistration({ name, email, phone, userId }).catch((err) =>
    console.log("[REGISTER] 🔥 Unhandled error:", err.message),
  );
});

// ─────────────────────────────────────────
// GET /api/tasks/:id
// ─────────────────────────────────────────
router.get("/:id", async (req, res) => {
  try {
    const task = await Task.findById(req.params.id).lean();
    if (!task) return res.status(404).json({ message: "Task not found" });
    res.json(task);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ─────────────────────────────────────────
// GET /api/tasks
// ─────────────────────────────────────────
router.get("/", async (req, res) => {
  try {
    const tasks = await Task.find().sort({ createdAt: -1 }).lean();
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
