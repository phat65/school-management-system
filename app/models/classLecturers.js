'use strict';
module.exports = (sequelize, DataTypes) => {
    const ClassLecturers = sequelize.define('ClassLecturers', {
        class_lecturer_id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true,
            allowNull: false
        },
        class_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
        },
        lecturer_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },
        is_primary: {
            type: DataTypes.BOOLEAN,
            defaultValue: false
        },
        assigned_by: DataTypes.INTEGER,
        notes: DataTypes.TEXT,
        is_active: {
            type: DataTypes.BOOLEAN,
            defaultValue: true
        }

    }, {
        tableName: 'ClassLecturers',
        timestamps: true, 
        underscored: true,
        indexes: [
            {
                unique: true,
                fields: ['class_id', 'lecturer_id'],
                name: 'uq_class_lecturers'
            },{
                fields: ['class_id', 'is_primary'],
                name: 'idx_cl_class_primary'
            },{
                fields: ['lecturer_id', 'is_active'],
                name: 'idx_cl_lecturer_active'
            },{
                fields: ['class_id', 'is_active'],
                name: 'idx_cl_class_active'
            }
        ]
    });
    ClassLecturers.associate = (models) => {
        ClassLecturers.belongsTo(models.Lecturers, {
            foreignKey: 'lecturer_id',
            as: 'lecturer',
            onDelete: 'RESTRICT',
            onUpdate: 'CASCADE'
        });
        ClassLecturers.belongsTo(models.Classes, {
            foreignKey: 'class_id',
            as: 'class',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });
        ClassLecturers.belongsTo(models.Users, {
            foreignKey: 'assigned_by',
            as: 'user',
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE'
        });
    };
    return ClassLecturers;
}