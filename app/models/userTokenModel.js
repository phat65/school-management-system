'use strict';
module.exports = (sequelize, Datatypes) => {
    const UserTokens = sequelize.define('UserTokens', {
        user_token_id: {
            type: Datatypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },
        user_id: {
            type: Datatypes.INTEGER,
            allowNull: false
        },
        access_token: {
            type: String(500),
            allowNull: false,
        },
        refresh_token: {
            type: String(500),
            allowNull: false,
            unique: true
        },
        access_expires_at: {
            type: Datatypes.DATE,
            allowNull: false,
        },
        refresh_expires_at: {
            type: Datatypes.DATE,
            allowNull: false,
        },
        is_revoked: {
            type: Datatypes.BOOLEAN,
            defaultValue: false,
        },
        revoked_at: {
            type: Datatypes.DATE,
        },
        create_at: {
            type: Datatypes.DATE,
            defaultValue: Datatypes.NOW
        },
        last_used_at: Datatypes.DATE
    }, {
        tableName: 'UserTokens',
        timestamps: false,
        indexes: [
            {
                fields: ['user_id', 'is_revoked'],
                name: 'idx_tokens_user_active'
            },{
                fields: ['refresh_token'],
                unique: true,
                name: 'uq_tokens_refresh'
            },{
                fields: ['access_token'],
                name: ['idx_tokens_access']
            },{
                fields: ['refresh_expires_at', 'is_revoked'],
                name: 'idx_tokens_valid'
            }
        ]
    });
    UserTokens.associate = (models) => {
        UserTokens.belongsTo(models.Users, {
            foreignKey: 'user_id',
            as: 'user',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        })
    };
    return UserTokens;
}