'use strict';
module.exports = (sequelize, DataTypes) => {
    const AnnouncementReads = sequelize.define('AnnouncementReads', {
        read_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        announcement_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        user_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },

        read_at: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW
        },
        
    }, {
        tableName: 'AnnouncementReads',
        timestamps: false,
        indexes: [
            {
                fields: ['announcement_id', 'user_id'],
                name: ['uq_announcement_reads'],
                unique: true
            },
            {
                fields: ['user_id', 'read_at'],
                name: ['idx_reads_user_time'],
            }
        ]
    });
    AnnouncementReads.associate = (models) => {
        AnnouncementReads.belongsTo(models.Announcements, {
            foreignKey: 'announcement_id',
            as: 'announcement',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });
        AnnouncementReads.belongsTo(models.Users, {
            foreignKey: 'user_id',
            as: 'user',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });
    }
    return AnnouncementReads;
}