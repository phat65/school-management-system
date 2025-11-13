'use strict';
module.exports = (sequelize, DataTypes) => {
    const Admins = sequelize.define('Admins', {
        user_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            allowNull: false
        },
        admin_code: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true
        },
        updated_at: {
            type: DataTypes.DATE
        }
    }, {
        tableName: 'Admins',
        timestamps: false,
        indexes: [
            {
                unique: true,
                fields: ['admin_code'],
                name: ['uq_admins_code']
            }
        ]
    });
    Admins.associate = (models) => {
        Admins.belongsTo(models.Users, {
            foreginKey: 'user_id',
            as: 'user',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        })
    }
    return Admins;
}