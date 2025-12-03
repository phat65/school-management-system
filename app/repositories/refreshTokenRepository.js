const { UserTokens } = require('../models');

class RefreshTokenRepository{
  async CreateRefreshTokens(payload,t){
    return await UserTokens.create(payload,{transaction: t});
  }
  
  async FindValidByHash(hash){
    return await UserTokens.findOne({
      where:{
        refresh_token_hash: hash,
        is_revoked: false, 
      }
    })
  }

  async RevokeById(id,t){
    return await UserTokens.update(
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
    return await UserTokens.update(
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




