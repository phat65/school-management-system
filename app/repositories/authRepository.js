const { UserTokens } = require('../models');

class AuthRepository{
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

    async touchLastUsed(userTokenId) {
    return UserTokens.update(
      { last_used_at: new Date() },
      { where: { user_token_id: userTokenId } }
    );
  }
  
  async deleteExpired() {
    return UserTokens.destroy({
      where: { is_revoked: true }
    });
  }

}


module.exports = new AuthRepository();

