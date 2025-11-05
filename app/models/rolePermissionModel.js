'use strict';
module.exports = (sequelize, DataTypes) => {
    const RolePermissions = sequelize.define('RolePermissions', {
        role_permission_id: { 
            type: DataTypes.INTEGER, 
            autoIncrement: true, 
            primaryKey: true
        },
        role_id: { 
            type: DataTypes.INTEGER,
            allowNull: false
        },
        permission_id: { 
            type: DataTypes.INTEGER,
            allowNull: false
        },
        created_at: { 
            type: DataTypes.DATE, 
            defaultValue: DataTypes.NOW
        },
    }, {
        tableName: 'RolePermissions',
        timestamps: false,
        indexes: [
            {
                unique: true,
                fields: ['role_id', 'permission_id'],
                name: 'uq_role_permission'
            },
            {
                fields: ['role_id'],
                name: 'idx_rp_role'
            }
        ]
    });
    RolePermissions.associate = (models) => {
        RolePermissions.belongsTo(models.Roles, {
            foreignKey: 'role_id',
            as: 'role',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });
        RolePermissions.belongsTo(models.Permissions, {
            foreignKey: 'permission_id',
            as: 'permission',
            onDelete: 'RESTRICT',
            onUpdate: 'CASCADE'
        });
    };
    return RolePermissions;
};