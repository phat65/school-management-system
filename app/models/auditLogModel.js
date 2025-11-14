'use strict';
module.exports = (sequelize, DataTypes) => {
    const AuditLogs = sequelize.define('AuditLogs', {
        log_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },

        table_name: {
            type: DataTypes.STRING(50),
            allowNull: false
        },
        record_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        action: {
            type: DataTypes.STRING(20),
            allowNull: false
        },

        old_values: DataTypes.TEXT,
        new_values: DataTypes.TEXT,

        changed_by: {
            type: DataTypes.INTEGER,
        },
        changed_at: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW
        },

        ip_address: DataTypes.STRING(45),
        user_agent: DataTypes.STRING(255),
    }, {
        tableName: 'AuditLogs',
        timestamps: false,
        indexes: [
            {
                fields: ['table_name', 'record_id'],
                name: ['idx_audit_table_record'],
            },
            {
                fields: ['changed_by', 'changed_at'],
                name: ['idx_audit_user_time'],
            },
            {
                fields: ['changed_at'],
                name: ['idx_audit_time'],
            }
        ]
    });
    AuditLogs.associate = (models) => {
        AuditLogs.belongsTo(models.Users, {
            foreignKey: 'changed_by',
            as: 'user',
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE'
        });
    }
    return AuditLogs;
}