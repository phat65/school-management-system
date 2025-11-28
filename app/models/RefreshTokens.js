// models/RefreshTokens.js
"use strict";
module.exports = (sequelize, DataTypes) => {
  const RefreshTokens = sequelize.define(
    "RefreshTokens",
    {
      user_token_id: {                 
        type: DataTypes.INTEGER,
        autoIncrement: true,
        primaryKey: true,
      },
      user_id: { type: DataTypes.INTEGER, allowNull: false },

      access_token: DataTypes.STRING(500),
      refresh_token: DataTypes.STRING(500),

      access_expires_at: DataTypes.DATE,
      refresh_expires_at: DataTypes.DATE,

      is_revoked: {                   
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
      revoked_at: DataTypes.DATE,

      created_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      last_used_at: DataTypes.DATE,

      token_hash: DataTypes.STRING(100),
      user_agent: DataTypes.STRING(255),
      ip: DataTypes.STRING(64),

      expires_at: DataTypes.DATE,     
    },
    {
      tableName: "usertokens",
      timestamps: false,
      indexes: [{ fields: ["user_id"] }, { fields: ["token_hash"] }],
    }
  );
  return RefreshTokens;
};
