// ─────────────────────────────────────────
// SMS Service (Simulated)
// In real app: use Twilio or AWS SNS
// Here: just print to console
// ─────────────────────────────────────────

const sendWelcomeSMS = async (data) => {
  // simulate network delay of real SMS provider
  await new Promise(resolve => setTimeout(resolve, 500))

  console.log('─────────────────────────────────────')
  console.log('[SMS SERVICE] sendWelcomeSMS called')
  console.log(`[SMS SERVICE] To      : ${data.phone}`)
  console.log(`[SMS SERVICE] Name    : ${data.name}`)
  console.log(`[SMS SERVICE] Message : Welcome ${data.name}! Thanks for joining us.`)
  console.log('─────────────────────────────────────')
}

module.exports = { sendWelcomeSMS }
