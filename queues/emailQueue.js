const { Queue } = require('bullmq')
const connection = require('./connection')

// dedicated queue for all email jobs
const emailQueue = new Queue('email', { connection })

module.exports = { emailQueue }
