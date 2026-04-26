const mongoose = require('mongoose')
const dotenv = require('dotenv')
const { Worker } = require('bullmq')

dotenv.config()

const connection = require('../queues/connection')
const Task = require('../models/Task')
const { sendWelcomeEmail, sendPasswordResetEmail } = require('../services/emailService')

// ─────────────────────────────────────────
// Email Worker
// listens ONLY to the 'email' queue
// concurrency 10 → process 10 email jobs at once
// ─────────────────────────────────────────

const start = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI)
    console.log('[EMAIL WORKER] Connected to MongoDB')

    const emailWorker = new Worker('email', async (job) => {

      console.log(`\n[EMAIL WORKER] Picked up job: ${job.name} | ID: ${job.id} | Attempt: ${job.attemptsMade + 1}`)

      // mark task as processing in MongoDB
      await Task.findByIdAndUpdate(job.data.taskId, { status: 'processing' });

      switch (job.name) {

        case 'send-welcome-email':
          await sendWelcomeEmail(job.data)
          break

        case 'send-password-reset-email':
          await sendPasswordResetEmail(job.data)
          break

        default:
          throw new Error(`[EMAIL WORKER] Unknown job type: ${job.name}`)
      }

      // mark task as completed in MongoDB
      await Task.findByIdAndUpdate(job.data.taskId, { status: 'completed' })

    }, { connection, concurrency: 10 })


    // ── Event: job completed ──
    emailWorker.on('completed', (job) => {
      console.log(`[EMAIL WORKER]  Job ${job.id} completed successfully`)
    })


    // ── Event: job failed on an attempt ──
    emailWorker.on('failed', async (job, err) => {
      const attemptsLeft = job.opts.attempts - job.attemptsMade

      if (attemptsLeft > 0) {
        // still has retries left, set back to pending
        console.log(`[EMAIL WORKER]   Job ${job.id} failed | ${attemptsLeft} attempts left | Error: ${err.message}`)
        await Task.findByIdAndUpdate(job.data.taskId, {
          status: 'pending',
          error: err.message
        })
      } else {
        // no retries left, permanently failed
        console.log(`[EMAIL WORKER]  Job ${job.id} permanently failed | Error: ${err.message}`)
        await Task.findByIdAndUpdate(job.data.taskId, {
          status: 'failed',
          error: err.message
        })
      }
    })


    // ── Event: worker itself errored (Redis disconnect etc) ──
    emailWorker.on('error', (err) => {
      console.log(`[EMAIL WORKER]  Worker error: ${err.message}`)
    })


    console.log('[EMAIL WORKER] Started, waiting for jobs...')

  } catch (err) {
    console.log('[EMAIL WORKER] Failed to start:', err)
    process.exit(1)
  }
}

start()
