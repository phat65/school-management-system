'use strict';
module.exports = (sequelize, DataTypes) => {
    const Students = sequelize.define('Students', {
        user_id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            allowNull: false,
        },
        student_code: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true,
        },
        major_id: {
            type: DataTypes.INTEGER,
            allowNull:false
        },
        admission_year: {
            type: DataTypes.INTEGER,
        },
        expected_graduation_year: {
            type: DataTypes.INTEGER,
        },
        student_status: {
            type: DataTypes.STRING(20)
        },
        gpa: {
            type: DataTypes.DECIMAL(5, 2)
        },
        total_credits: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
        },
        academic_advisor_id: {  //fk too Lecturers id
            type: DataTypes.INTEGER
        },
        created_at: {
            type:  DataTypes.DATE,
            defaultValue: DataTypes.NOW
        },
        updated_at: {
            type: DataTypes.DATE
        }
    }, {
        tableName: 'Students',
        timestamps: false,
        indexes: [
            {
                unique: true,
                fields: ['student_code'],
                name: ['uq_students_code']
            },{
                fields: ['major_id'],
                name: ['idx_students_major'],
            },{
                fields: ['admission_year'],
                name: ['idx_students_admission'],
            },{
                fields: ['student_status'],
                name: ['idx_students_status'],
            },{
                fields: ['academic_advisor_id'],
                name: ['idx_students_advisor'],
            }
        ]
    });
    Students.associate = (models) => {
        Students.belongsTo(models.Users, {
            foreign_key: 'user_id',
            as: 'user',
            onDelete: 'CASCADE',
            onUpdate: 'CASCADE'
        }),
        Students.belongsTo(models.Lecturers, {
            foreign_key: 'academic_advisor_id',
            as: 'advisor',
            onDelete: 'SET NULL',
            onUpdate: 'CASCADE'
        })
    };
    return Students;
}