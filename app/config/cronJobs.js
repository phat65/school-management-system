const cron = require('node-cron');
const tokenCleanupService = require('../services/tokenCleanupService');

/**
 * Setup Token Cleanup Cron Jobs
 * Delete expired/revoked tokens to optimize database
 */

function setupTokenCleanupJobs() {
    // Run cleanup every day at 2:00 AM
    const cleanupJob = cron.schedule('0 2 * * *', async () => {
        try {
            console.log('[Cron] Token cleanup job triggered at 02:00 AM');
            await tokenCleanupService.fullCleanup();
        } catch (error) {
            console.error('[Cron] Token cleanup job failed:', error.message);
        }
    });

    // Optional: Run cleanup every 6 hours for high-traffic systems
    const frequentCleanupJob = cron.schedule('0 */6 * * *', async () => {
        try {
            console.log('[Cron] Frequent token cleanup job triggered');
            await tokenCleanupService.cleanupExpiredTokens();
        } catch (error) {
            console.error('[Cron] Frequent cleanup job failed:', error.message);
        }
    });

    return { cleanupJob, frequentCleanupJob };
}

module.exports = { setupTokenCleanupJobs };
