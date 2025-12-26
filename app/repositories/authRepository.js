const { UserTokens } = require('../models');
const { Op } = require('sequelize');

class AuthRepository {

  async createRefreshToken(payload, transaction) {
    try {
      return await UserTokens.create(payload, { transaction });
    } catch (error) {
      throw new Error(`Repository Error - createRefreshToken: ${error.message}`);
    }
  }

  async findValidTokenByHash(hash) {
    try {
      return await UserTokens.findOne({
        where: {
          refresh_token_hash: hash,
          is_revoked: false,
        },
        attributes: [
          'user_token_id',
          'user_id',
          'refresh_token_hash',
          'refresh_expires_at',
          'is_revoked',
          'user_agent',
          'ip',
          'last_used_at',
          'created_at'
        ]
      });
    } catch (error) {
      throw new Error(`Repository Error - findValidTokenByHash: ${error.message}`);
    }
  }

  // Logout / Revoke specific token
  async revokeTokenById(userTokenId, transaction = null) {
    try {
      const options = {
        where: { user_token_id: userTokenId }
      };
      if (transaction) {
        options.transaction = transaction;
      }
      
      return await UserTokens.update(
        {
          is_revoked: true,
          revoked_at: new Date(),
        },
        options
      );
    } catch (error) {
        throw new Error(`Repository Error - revokeTokenById: ${error.message}`);
    }
  }

  // Hard delete token for normal logout
  async deleteTokenById(userTokenId, transaction = null) {
    try {
      const options = {
        where: { user_token_id: userTokenId }
      };
      if (transaction) {
        options.transaction = transaction;
      }

      return await UserTokens.destroy(options);
    } catch (error) {
      throw new Error(`Repository Error - deleteTokenById: ${error.message}`);
    }
  }

  // For change password / Security breach
  async revokeAllTokensByUser(userId, transaction = null) {
    try {
      const options = {
        where: { 
          user_id: userId,
          is_revoked: false
        }
      };
      if (transaction) {
        options.transaction = transaction;
      }

      return await UserTokens.update(
        {
          is_revoked: true,
          revoked_at: new Date(),
        },
        options
      );
    } catch (error) {
      throw new Error(`Repository Error - revokeAllTokensByUser: ${error.message}`);
    }
  }
  
  async touchLastUsed(userTokenId) {
    try {
      return await UserTokens.update(
        { last_used_at: new Date() },
        { where: { user_token_id: userTokenId } }
      );
    } catch (error) {
      throw new Error(`Repository Error - touchLastUsed: ${error.message}`);
    }
  }

  async deleteExpiredTokens() {
    try {
      return await UserTokens.destroy({
        where: {
          [Op.or]: [
            { is_revoked: true },
            { refresh_expires_at: { [Op.lt]: new Date() } }
          ]
        }
      });
    } catch (error) {
      throw new Error(`Repository Error - deleteExpiredTokens: ${error.message}`);
    }
  }

  async cleanupOldTokens() {
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      return await UserTokens.destroy({
        where: {
          is_revoked: true,
          revoked_at: { [Op.lt]: thirtyDaysAgo }
        }
      });
    } catch (error) {
      throw new Error(`Repository Error - cleanupOldTokens: ${error.message}`);
    }
  }
}
module.exports = new AuthRepository();