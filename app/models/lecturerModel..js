'use strict';
module.exports = (sequelize, DataTypes) => {
    const Lecturers = sequelize.define('Lecturers', {
        user_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            allowNull: false
        },
        lecturer_code: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true
        },
        department_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        academic_rank: {
            type: DataTypes.STRING(50)
        },
        degree: DataTypes.STRING(50),
        specialization: DataTypes.STRING(255),
        office_room: DataTypes.STRING(50),
        office_hours: DataTypes.STRING(255),

        bio: DataTypes.TEXT,
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
        },
        created_at: {
            type: DataTypes.DATE,
            defaultValue: DataTypes.NOW
        },
        updated_at: DataTypes.DATE,
    }, {
        tableName: 'Lecturers',
        timestamps: false,
        indexes: [
            {
                unique: true,
                fields: ['lecturer_code'],
                name: 'uq_lecturers_code'
            },{
                fields: ['department_id'],
                name: 'idx_lecturers_dept'
            },{
                fields: ['is_active'],
                name: 'idx_lecturers_activate'
            }
        ]
    });
    Lecturers.associate = (models) => {
        Lecturers.belongsTo(models.Users, {
            foreignKey: 'user_id',
            as: 'user',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        }),
        Lecturers.hasMany(models.Students, {
            foreignKey: 'academic_advisor_id',
            as: 'students',
            onUpdate: 'CASCADE'
        })
    };
    return Lecturers;
}