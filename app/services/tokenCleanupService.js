const authRepository = require('../repositories/authRepository');

/**
 * Token Cleanup Service
 * Delete expired or old revoked tokens to reduce database load
 */
class TokenCleanupService {
    /**
     * Delete expired tokens (over 2 days)
     * Run daily for cleanup
     */
    async cleanupExpiredTokens() {
        try {
            console.log('[Token Cleanup] Starting cleanup expired tokens...');
            const result = await authRepository.deleteExpiredTokens();
            console.log(`[Token Cleanup] Deleted ${result} expired tokens`);
            return { success: true, deletedCount: result };
        } catch (error) {
            console.error('[Token Cleanup] Error:', error.message);
            throw error;
        }
    }

    /**
     * Delete old revoked tokens (> 7 days)
     * Keep short-term history and delete old records to reduce audit table
     */
    async cleanupRevokedTokens() {
        try {
            console.log('[Token Cleanup] Starting cleanup revoked tokens...');
            const result = await authRepository.cleanupOldTokens();
            console.log(`[Token Cleanup] Deleted ${result} old revoked tokens`);
            return { success: true, deletedCount: result };
        } catch (error) {
            console.error('[Token Cleanup] Error:', error.message);
            throw error;
        }
    }

    /**
     * Full cleanup: Delete both expired and revoked tokens
     * Called from daily cron job
     */
    async fullCleanup() {
        try {
            console.log('[Token Cleanup] Starting full token cleanup...');
            
            const expiredResult = await this.cleanupExpiredTokens();
            const revokedResult = await this.cleanupRevokedTokens();

            const totalDeleted = (expiredResult.deletedCount || 0) + (revokedResult.deletedCount || 0);
            console.log(`[Token Cleanup] Full cleanup complete. Total deleted: ${totalDeleted} tokens`);

            return {
                success: true,
                expiredDeleted: expiredResult.deletedCount,
                revokedDeleted: revokedResult.deletedCount,
                totalDeleted: totalDeleted,
            };
        } catch (error) {
            console.error('[Token Cleanup] Full cleanup error:', error.message);
            throw error;
        }
    }
}

module.exports = new TokenCleanupService();
