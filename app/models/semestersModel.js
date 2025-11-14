'use strict';
module.exports = (sequelize, DataTypes) => {
    const Semesters = sequelize.define('Semesters', {
        semester_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        semester_code: {
            type: DataTypes.STRING(20),
            allowNull: false,
            unique: true,
        },
        semester_name: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },
        academic_year: {
            type: DataTypes.STRING(10),
            allowNull: false,
        },
            semester_type: {
            type: DataTypes.STRING(20),
            allowNull: false
        },
        start_date: { 
            type: DataTypes.DATE,
            allowNull: false
        },
        end_date: { 
            type: DataTypes.DATE,
            allowNull: false
        },
        enrollment_start_date: {
            type: DataTypes.DATE,
            allowNull: false
        },
        enrollment_end_date: {
            type: DataTypes.DATE,
            allowNull: false
        },
        add_drop_deadline: {
            type: DataTypes.DATE,
        },
        midterm_start_date: {
            type: DataTypes.DATE,
        },
        midterm_end_date: {
            type: DataTypes.DATE,
        },
        final_exam_start_date: {
            type: DataTypes.DATE,
        },
        final_exam_end_date: {
            type: DataTypes.DATE,
        },
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
        },
    }, {
        tableName: 'Semesters',
        timestamps: true,
        underscored: true,
        indexes: [
            {
                fields: ['semester_code'],
                name: ['uq_semesters_code'],
                unique: true,
            },
            {
                fields: ['is_active'],
                name: ['idx_semesters_active']
            },
            {
                fields: ['start_date', 'end_date'],
                name: ['idx_semesters_dates']
            }       
        ]
    });
    Semesters.associate = (models) => {
        Semesters.hasMany(models.Classes, {
            foreignKey: 'semester_id',
            as: 'classes',
            onDelete: 'RESTRICT',
            onUpdate: 'CASCADE'
        })
    };
    return Semesters;
}