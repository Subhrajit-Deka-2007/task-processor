// ─────────────────────────────────────────
// Analytics Service (Simulated)
// In real app: use Mixpanel or Google Analytics
// Here: just print to console
// ─────────────────────────────────────────

const trackUserRegistration = async (data) => {
  // simulate network delay of real analytics provider
  await new Promise(resolve => setTimeout(resolve, 300))

  console.log('─────────────────────────────────────')
  console.log('[ANALYTICS SERVICE] trackUserRegistration called')
  console.log(`[ANALYTICS SERVICE] UserId : ${data.userId}`)
  console.log('[ANALYTICS SERVICE] Event  : user_registered')
  console.log('[ANALYTICS SERVICE] Status : tracked successfully')
  console.log('─────────────────────────────────────')
}

module.exports = { trackUserRegistration }
