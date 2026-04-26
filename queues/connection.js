// shared Redis connection config
// used by all queues and workers
// single place to change if Redis config changes

const connection = {
  host: process.env.REDIS_HOST || 'localhost',
  port: process.env.REDIS_PORT || 6379
}

module.exports = connection
