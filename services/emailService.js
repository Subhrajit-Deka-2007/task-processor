// ─────────────────────────────────────────
// Email Service (Simulated)
// In real app: use Nodemailer or SendGrid
// Here: just print to console
// ─────────────────────────────────────────

const sendWelcomeEmail = async (data) => {
  // simulate network delay of real email provider
  await new Promise(resolve => setTimeout(resolve, 1000))

  console.log('─────────────────────────────────────')
  console.log('[EMAIL SERVICE] sendWelcomeEmail called')
  console.log(`[EMAIL SERVICE] To      : ${data.email}`)
  console.log(`[EMAIL SERVICE] Name    : ${data.name}`)
  console.log(`[EMAIL SERVICE] UserId  : ${data.userId}`)
  console.log('[EMAIL SERVICE] Message : Welcome to our platform!')
  console.log('─────────────────────────────────────')
}

const sendPasswordResetEmail = async (data) => {
  await new Promise(resolve => setTimeout(resolve, 1000))

  console.log('─────────────────────────────────────')
  console.log('[EMAIL SERVICE] sendPasswordResetEmail called')
  console.log(`[EMAIL SERVICE] To      : ${data.email}`)
  console.log('[EMAIL SERVICE] Message : Click the link to reset your password')
  console.log('─────────────────────────────────────')
}

module.exports = { sendWelcomeEmail, sendPasswordResetEmail }
