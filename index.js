const express = require('express')
const mongoose = require('mongoose')
const dotenv = require('dotenv')

dotenv.config()

const app = express()

// middleware
app.use(express.json())

// routes
app.use('/api/tasks', require('./routes/task'))

const PORT = process.env.PORT || 4000;

const startServer = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI)
    console.log('[APP] Connected to MongoDB')

    app.listen(PORT, () => {
      console.log(`[APP] Server running on port ${PORT}`)
    })

  } catch (err) {
    console.log('[APP] Error starting server:', err)
    process.exit(1)
  }
}

startServer()
