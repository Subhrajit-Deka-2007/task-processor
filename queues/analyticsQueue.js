const { Queue } = require('bullmq')
const connection = require('./connection')

// dedicated queue for all analytics jobs
const analyticsQueue = new Queue('analytics', { connection })

module.exports = { analyticsQueue }
