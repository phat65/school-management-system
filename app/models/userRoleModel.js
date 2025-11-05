'use strict';
module.exports = (sequelize, DataTypes) => {
    const UserRoles = sequelize.define('UserRoles', {
        user_role_id: { 
            type: DataTypes.INTEGER, 
            autoIncrement: true, 
            primaryKey: true
        },
        user_id: { 
            type: DataTypes.INTEGER,
            allowNull: false
        },
        role_id: { 
            type: DataTypes.INTEGER,
            allowNull: false
        },
        assigned_date: { 
            type: DataTypes.DATE, 
            defaultValue: DataTypes.NOW
        },
        assigned_by: {
            type: DataTypes.INTEGER,
        },
        expires_at: { 
            type: DataTypes.DATE,
            allowNull: true,
        },
        is_active: { 
            type: DataTypes.BOOLEAN, 
            defaultValue: true
        },
        created_at: { 
            type: DataTypes.DATE, 
            defaultValue: DataTypes.NOW
        },
        updated_at: DataTypes.DATE,
    }, {
        tableName: 'UserRoles',
        timestamps: false,
        indexes: [
            {
                unique: true,
                fields: ['user_id', 'role_id', 'is_active'],
                name: 'uq_user_roles_active'
            },
            {
                fields: ['user_id', 'is_active'],
                name: 'idx_ur_user_active'
            },
            {
                fields: ['role_id'],
                name: 'idx_ur_role'
            }
        ]
    });
    UserRoles.associate = (models) => {
        UserRoles.belongsTo(models.Users, {
            foreignKey: 'user_id',
            as: 'user',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });
        UserRoles.belongsTo(models.Users, {
            foreignKey: 'assigned_by',
            as: 'assignedBy',
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE'
        });
        UserRoles.belongsTo(models.Roles, {
            foreignKey: 'role_id',
            as: 'role',
            onDelete: 'RESTRICT',
            onUpdate: 'CASCADE'
        })
    };
    return UserRoles;
};