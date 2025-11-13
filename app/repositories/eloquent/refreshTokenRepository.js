
// repositories/eloquent/refreshTokenRepository.js
const { RefreshTokens } = require('../../models');

exports.create = (payload, t) => RefreshTokens.create(payload, { transaction: t });
exports.findValidByHash = (hash) => RefreshTokens.findOne({
  where: { token_hash: hash, revoked: false },
});
exports.revokeById = (id, t) => RefreshTokens.update({ revoked: true }, { where: { id }, transaction: t });
exports.revokeAllOfUser = (userId, t) => RefreshTokens.update({ revoked: true }, { where: { user_id: userId }, transaction: t });
