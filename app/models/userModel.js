'use strict';
module.exports = (sequelize, DataTypes) => {
    const Users = sequelize.define('Users', {
        user_id: { 
            type: DataTypes.INTEGER, 
            primaryKey: true, 
            autoIncrement: true
        },
        username: { 
            type: DataTypes.STRING(100), 
            allowNull: false, 
            unique: true
        },
        email: { 
            type: DataTypes.STRING(50), 
            unique: true
        },
        password_hash: { 
            type: DataTypes.STRING(100), 
            allowNull: false
        },
        first_name: { 
            type: DataTypes.STRING(50), 
            allowNull: false
        },
        last_name: { 
            type: DataTypes.STRING(50), 
            allowNull: false
        },
        full_name: {
            type: DataTypes.STRING(100)
        },
        date_of_birth: { 
            type: DataTypes.DATEONLY
        },
        gender: DataTypes.STRING(20),
        phone: DataTypes.STRING(20),
        address: DataTypes.STRING(255),
        avatar_url: DataTypes.STRING(255),
        is_active: {
            type: DataTypes.BOOLEAN, 
            defaultValue: true
        },
        is_deleted: {
            type: DataTypes.BOOLEAN, 
            defaultValue: false
        },
        last_login_at: DataTypes.DATE,
        password_changed_at: DataTypes.DATE,
        email_verified_at: DataTypes.DATE,
        created_at: { 
            type: DataTypes.DATE, 
            defaultValue: DataTypes.NOW
        },
        updated_at: DataTypes.DATE,
        deleted_at: DataTypes.DATE
    }, {
        tableName: 'Users',
        timestamps: false,
        indexes: [
            {
                unique: true,
                fields: ['username'],
                name: 'uq_users_username'
            },
            {
                unique: true,
                fields: ['email'],
                name: 'uq_users_email'
            },
            {
                fields: ['is_active', 'is_deleted'],
                name: 'idx_users_status'
            },
            {
                fields: ['last_name', 'first_name'],
                name: 'idx_users_name'
            }
        ]
    });
    Users.associate = (models) => {
        Users.hasOne(models.UserRoles, {
            foreignKey: 'user_id',
            as: 'Role',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });
        Users.hasOne(models.UserRoles, {
            foreignKey: 'assigned_by',
            as: 'assignedBy',
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE'
        });
        Users.hasOne(models.Admins, {
            foreignKey: 'user_id',
            as: 'Admin',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });
        Users.hasOne(models.Lecturers, {
            foreignKey: 'user_id',
            as: 'Lecturer',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });
        Users.hasOne(models.Students, {
            foreignKey: 'user_id',
            as: 'Student',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        })
        Users.hasMany(models.UserTokens, {
            foreignKey: 'user_id',
            as: 'Token',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        })
    };
    return Users;
};