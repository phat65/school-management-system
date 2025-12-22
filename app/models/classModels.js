'use strict';
module.exports = (sequelize, DataTypes) => {
    const Classes = sequelize.define('Classes', {
        class_id: { 
            type: DataTypes.INTEGER, 
            autoIncrement: true, 
            primaryKey: true
        },
        course_id: { 
            type: DataTypes.INTEGER,
            allowNull: false
        },
        semester_id: { 
            type: DataTypes.INTEGER,
            allowNull: false
        },
        class_code: { 
            type: DataTypes.STRING(20),
            allowNull: false,
            unique: true,
        },
        class_name: { 
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        max_capacity: { 
            type: DataTypes.INTEGER,
            defaultValue: 50,
        },
        current_enrollment: { 
            type: DataTypes.INTEGER,
            defaultValue: 0
        },
        class_type: { 
            type: DataTypes.STRING(20),
            defaultValue: 'regular'
        },
        class_status: { 
            type: DataTypes.STRING(20),
            defaultValue: 'planning'
        },
        start_date: { 
            type: DataTypes.DATE,
            allowNull: false
        },
        end_date: { 
            type: DataTypes.DATE,
            allowNull: false
        },
        syllabus_url: {
            type: DataTypes.STRING(255)
        },
        notes: DataTypes.TEXT,
        created_by: DataTypes.INTEGER
    }, {
        tableName: 'Classes',
        timestamps: true,
        underscored: true,
        indexes: [
            {
                fields: ['class_code'],
                name: 'uq_classes_code',
                unique: true,
            },
            {
                fields: ['course_id', 'semester_id'],
                name: 'idx_classes_course_sem'
            },
            {
                fields: ['semester_id', 'class_status'],
                name: 'idx_classes_sem_status'
            },
            {
                fields: ['created_by'],
                name: 'idx_classes_creator'
            }
        ]
    });
    Classes.associate = (models) => {
        Classes.belongsTo(models.Semesters, {
            foreignKey: 'semester_id',
            as: 'semester',
            onDelete: 'RESTRICT',
            onUpdate: 'CASCADE'
        });
        Classes.belongsTo(models.Courses, {
            foreignKey: 'course_id',
            as: 'course',
            onDelete: 'RESTRICT',
            onUpdate: 'CASCADE'
        });
        Classes.hasMany(models.Enrollment, {
            foreignKey: 'class_id',
            as: 'enrollment',
            onDelete: 'RESTRICT',
            onUpdate: 'CASCADE'
        });
        Classes.hasMany(models.Attendance, {
            foreignKey: 'class_id',
            as: 'attendance',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });
        Classes.hasMany(models.GradeComponents, {
            foreignKey: 'class_id',
            as: 'component',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });
        Classes.hasMany(models.Schedules, {
            foreignKey: 'class_id',
            as: 'schedule',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });
        Classes.hasMany(models.ClassLecturers, {
            foreignKey: 'class_id',
            as: 'class_lecturer',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        });
        Classes.belongsTo(models.Users, {
            foreignKey: 'created_by',
            as: 'user',
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE'
        });
    };
    return Classes;
};