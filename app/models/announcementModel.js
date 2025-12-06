'use strict';
module.exports = (sequelize, DataTypes) => {
    const Announcements = sequelize.define('Announcements', {
        announcement_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        class_id: {
            type: DataTypes.INTEGER
        },
        department_id: {
            type: DataTypes.INTEGER
        },
        title: {
            type: DataTypes.STRING(255),
            allowNull: false
        },
        content:{
            type: DataTypes.TEXT,
            allowNull: false
        },

        announcement_type: {
            type: DataTypes.STRING(20),
            defaultValue: 'general'
        },

        created_by: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        target_role: DataTypes.STRING(20),

        priority: {
            type: DataTypes.STRING(20),
            defaultValue: 'normal'
        },

        published_at: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW
        },
        expires_at: {
            type: DataTypes.DATE,
        },

        is_published: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        },
        is_pinned: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        },

        attachment_url: DataTypes.STRING(255)
    }, {
        tableName: 'Announcements',
        timestamps: true,
        underscored: true,
        indexes: [
            {
                fields: ['class_id', 'published_at'],
                name: 'idx_announcements_class',
            },
            {
                fields: ['published_at', 'expires_at', 'is_published'],
                name: 'idx_announcements_active',
            },
            {
                fields: ['created_by'],
                name: 'idx_announcements_creator',
            },
            {
                fields: ['announcement_type', 'priority'],
                name: 'idx_announcements_type_priority',
            }
        ]
    });
    Announcements.associate = (models) => {
        Announcements.belongsTo(models.Classes, {
            foreignKey: 'class_id',
            as: 'class',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });
        Announcements.belongsTo(models.Users, {
            foreignKey: 'created_by',
            as: 'user',
            onDelete: 'RESTRICT',
            onUpdate: 'CASCADE'
        });
        Announcements.hasMany(models.AnnouncementReads, {
            foreignKey: 'announcement_id',
            as: 'announcement_reads',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });
        Announcements.belongsTo(models.Departments, {
            foreignKey: 'department_id',
            as: 'departments',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });
    }
    return Announcements;
}