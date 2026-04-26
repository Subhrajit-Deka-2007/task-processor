const mongoose = require('mongoose')
const dotenv = require('dotenv')
const { Worker } = require('bullmq')

dotenv.config()

const connection = require('../queues/connection')
const Task = require('../models/Task')
const { trackUserRegistration } = require('../services/analyticsService')

// ─────────────────────────────────────────
// Analytics Worker
// listens ONLY to the 'analytics' queue
// concurrency 20 → process 20 analytics jobs at once
// analytics is fast so higher concurrency
// ─────────────────────────────────────────

const start = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI)
    console.log('[ANALYTICS WORKER] Connected to MongoDB')

    const analyticsWorker = new Worker('analytics', async (job) => {

      console.log(`\n[ANALYTICS WORKER] Picked up job: ${job.name} | ID: ${job.id} | Attempt: ${job.attemptsMade + 1}`)

      // mark task as processing in MongoDB
      await Task.findByIdAndUpdate(job.data.taskId, { status: 'processing' })

      switch (job.name) {

        case 'track-registration':
          await trackUserRegistration(job.data)
          break

        default:
          throw new Error(`[ANALYTICS WORKER] Unknown job type: ${job.name}`)
      }

      // mark task as completed in MongoDB
      await Task.findByIdAndUpdate(job.data.taskId, { status: 'completed' })

    }, { connection, concurrency: 20 })


    // ── Event: job completed ──
    analyticsWorker.on('completed', (job) => {
      console.log(`[ANALYTICS WORKER]  Job ${job.id} completed successfully`)
    })


    // ── Event: job failed on an attempt ──
    analyticsWorker.on('failed', async (job, err) => {
      const attemptsLeft = job.opts.attempts - job.attemptsMade

      if (attemptsLeft > 0) {
        console.log(`[ANALYTICS WORKER]   Job ${job.id} failed | ${attemptsLeft} attempts left | Error: ${err.message}`)
        await Task.findByIdAndUpdate(job.data.taskId, {
          status: 'pending',
          error: err.message
        })
      } else {
        console.log(`[ANALYTICS WORKER]  Job ${job.id} permanently failed | Error: ${err.message}`)
        await Task.findByIdAndUpdate(job.data.taskId, {
          status: 'failed',
          error: err.message
        })
      }
    })


    // ── Event: worker itself errored ──
    analyticsWorker.on('error', (err) => {
      console.log(`[ANALYTICS WORKER]  Worker error: ${err.message}`)
    })


    console.log('[ANALYTICS WORKER] Started, waiting for jobs...')

  } catch (err) {
    console.log('[ANALYTICS WORKER] Failed to start:', err)
    process.exit(1)
  }
}

start()
