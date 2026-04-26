const { Queue } = require('bullmq')
const connection = require('./connection')

// dedicated queue for all sms jobs
const smsQueue = new Queue('sms', { connection })

module.exports = { smsQueue }
