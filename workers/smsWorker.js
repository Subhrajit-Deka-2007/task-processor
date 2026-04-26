const mongoose = require('mongoose')
const dotenv = require('dotenv')
const { Worker } = require('bullmq')

dotenv.config()

const connection = require('../queues/connection')
const Task = require('../models/Task')
const { sendWelcomeSMS } = require('../services/smsService')

// ─────────────────────────────────────────
// SMS Worker
// listens ONLY to the 'sms' queue
// concurrency 5 → process 5 sms jobs at once
// ─────────────────────────────────────────

const start = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI)
    console.log('[SMS WORKER] Connected to MongoDB')

    const smsWorker = new Worker('sms', async (job) => {

      console.log(`\n[SMS WORKER] Picked up job: ${job.name} | ID: ${job.id} | Attempt: ${job.attemptsMade + 1}`)

      // mark task as processing in MongoDB
      await Task.findByIdAndUpdate(job.data.taskId, { status: 'processing' })

      switch (job.name) {

        case 'send-welcome-sms':
          await sendWelcomeSMS(job.data)
          break

        default:
          throw new Error(`[SMS WORKER] Unknown job type: ${job.name}`)
      }

      // mark task as completed in MongoDB
      await Task.findByIdAndUpdate(job.data.taskId, { status: 'completed' })

    }, { connection, concurrency: 5 });


    // ── Event: job completed ──
    smsWorker.on('completed', (job) => {
      console.log(`[SMS WORKER]  Job ${job.id} completed successfully`)
    })


    // ── Event: job failed on an attempt ──
    smsWorker.on('failed', async (job, err) => {
      const attemptsLeft = job.opts.attempts - job.attemptsMade

      if (attemptsLeft > 0) {
        console.log(`[SMS WORKER]   Job ${job.id} failed | ${attemptsLeft} attempts left | Error: ${err.message}`)
        await Task.findByIdAndUpdate(job.data.taskId, {
          status: 'pending',
          error: err.message
        })
      } else {
        console.log(`[SMS WORKER]  Job ${job.id} permanently failed | Error: ${err.message}`)
        await Task.findByIdAndUpdate(job.data.taskId, {
          status: 'failed',
          error: err.message
        })
      }
    })


    // ── Event: worker itself errored ──
    smsWorker.on('error', (err) => {
      console.log(`[SMS WORKER]  Worker error: ${err.message}`)
    })


    console.log('[SMS WORKER] Started, waiting for jobs...')

  } catch (err) {
    console.log('[SMS WORKER] Failed to start:', err)
    process.exit(1)
  }
}

start()
