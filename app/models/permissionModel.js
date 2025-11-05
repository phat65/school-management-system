'use strict';
module.exports = (sequelize, DataTypes) => {
    const Permissions = sequelize.define('Permissions', {
        permission_id: {
            type: DataTypes.INTEGER, 
            autoIncrement: true, 
            primaryKey: true
        },
        permission_name: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },
        permission_group:{
            type: DataTypes.STRING(50),
            allowNull: false,
        },
        description: DataTypes.TEXT,
        is_active: {
            type: DataTypes.BOOLEAN,
            defalutValue: true,
        },
        created_at: { 
            type: DataTypes.DATE, 
            defaultValue: DataTypes.NOW
        },
    }, {
        tableName: 'Permissions',
        timestamps: false,
        indexes: [
            {
                unique: true,
                fields: ['permission_name'],
                name: 'uq_permissions_name'
            },
            {
                fields: ['permission_group'],
                name: 'idx_permissions_group'
            }
        ]
    });
    Permissions.associate = (model) => {
        Permissions.hasMany(model.RolePermissions,{
            foreignKey: 'permission_id',
            as: 'id',
            onDelete: 'RESTRICT',
            onUpdate: 'CASCADE'
        });
    };
    return Permissions;
};