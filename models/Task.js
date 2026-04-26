const mongoose = require('mongoose')

const taskSchema = new mongoose.Schema({

  // type of task
  // example: send-welcome-email, send-welcome-sms, track-registration
  type: {
    type: String,
    required: true
  },

  // data needed to process the task
  // example: { email: "subro@gmail.com", name: "Subro" }
  data: {
    type: Object,
    required: true
  },

  // current status of task
  // pending    → waiting in queue
  // processing → worker picked it up
  // completed  → done successfully
  // failed     → exhausted all retries
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed'],
    default: 'pending'
  },

  // error message if task failed
  error: {
    type: String,
    default: null
  }

}, { timestamps: true })

module.exports = mongoose.model('Task', taskSchema)
