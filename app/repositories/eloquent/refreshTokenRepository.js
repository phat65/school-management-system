const { RefreshTokens } = require('../../models');

class RefreshTokenRepository{
  async CreateRefreshTokens(payload,t){
    return await RefreshTokens.create(payload,{transaction: t});
  }
  
  async FindValidByHash(hash){
    return await RefreshTokens.findOne({
      where:{
        token_hash: hash,
        is_revoked: false, 
      }
    })
  }

  async RevokeById(id,t){
    return await RefreshTokens.update(
      {
        is_revoked: true,
        revoked_at: new Date(),
      },
      {
        where: { user_token_id: id },   
        transaction: t,
      }
    );
  }
  
  async RevokeAllOfUser(userId,t){
    return await RefreshTokens.update(
      {
        is_revoked: true,
        revoked_at: new Date(),
      },
      {
        where: { user_id: userId },
        transaction: t,
      }
    );
  }

}

module.exports = new RefreshTokenRepository();




