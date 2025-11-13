// models/RefreshTokens.js
"use strict";
module.exports = (sequelize, DataTypes) => {
  const RefreshTokens = sequelize.define(
    "RefreshTokens",
    {
      id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
      user_id: { type: DataTypes.INTEGER, allowNull: false },
      token_hash: { type: DataTypes.STRING(64), allowNull: false },
      user_agent: DataTypes.STRING(255),
      ip: DataTypes.STRING(64),
      expires_at: { type: DataTypes.DATE, allowNull: false },
      revoked: { type: DataTypes.BOOLEAN, defaultValue: false },
      created_at: { type: DataTypes.DATE, defaultValue: DataTypes.NOW },
    },
    {
      tableName: "refresh_tokens",
      timestamps: false,
      indexes: [{ fields: ["user_id"] }, { fields: ["token_hash"] }],
    }
  );
  return RefreshTokens;
};
