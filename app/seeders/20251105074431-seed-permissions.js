'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    /**
     * Add seed commands here.
     *
     * Example:
     * await queryInterface.bulkInsert('People', [{
     *   name: 'John Doe',
     *   isBetaMember: false
     * }], {});
    */
    const permissions = [
      { permission_id: 1, permission_name: 'view_departments', permission_group: 'departments', description: 'View all departments' },
      { permission_id: 2, permission_name: 'manage_departments', permission_group: 'departments', description: 'Create, edit, delete departments' },

      // Students
      { permission_id: 3, permission_name: 'view_all_students', permission_group: 'students', description: 'View all students system-wide' },
      { permission_id: 4, permission_name: 'view_dept_students', permission_group: 'students', description: 'View students in own department' },
      { permission_id: 5, permission_name: 'view_class_students', permission_group: 'students', description: 'View students in own classes' },
      { permission_id: 6, permission_name: 'view_own_profile', permission_group: 'students', description: 'View own student profile' },
      { permission_id: 7, permission_name: 'create_students', permission_group: 'students', description: 'Create new student accounts' },
      { permission_id: 8, permission_name: 'edit_students', permission_group: 'students', description: 'Edit student information' },
      { permission_id: 9, permission_name: 'delete_students', permission_group: 'students', description: 'Delete students' },

      // Lecturers
      { permission_id: 10, permission_name: 'view_all_lecturers', permission_group: 'lecturers', description: 'View all lecturers' },
      { permission_id: 11, permission_name: 'view_dept_lecturers', permission_group: 'lecturers', description: 'View lecturers in own department'},
      { permission_id: 12, permission_name: 'create_lecturers', permission_group: 'lecturers', description: 'Create lecturer accounts' },
      { permission_id: 13, permission_name: 'edit_lecturers', permission_group: 'lecturers', description: 'Edit lecturer information' },

      // Classes
      { permission_id: 14, permission_name: 'view_all_classes', permission_group: 'classes', description: 'View all classes' },
      { permission_id: 15, permission_name: 'view_dept_classes', permission_group: 'classes', description: 'View classes in own department' },
      { permission_id: 16, permission_name: 'view_own_classes', permission_group: 'classes', description: 'View own teaching classes' },
      { permission_id: 17, permission_name: 'view_enrolled_classes', permission_group: 'classes', description: 'View enrolled classes' },
      { permission_id: 18, permission_name: 'create_classes', permission_group: 'classes', description: 'Create new classes' },
      { permission_id: 19, permission_name: 'edit_classes', permission_group: 'classes', description: 'Edit class information' },
      { permission_id: 20, permission_name: 'delete_classes', permission_group: 'classes', description: 'Delete/cancel classes' },
      { permission_id: 21, permission_name: 'assign_lecturer', permission_group: 'classes', description: 'Assign lecturer to class' },

      // Grades
      { permission_id: 22, permission_name: 'view_all_grades', permission_group: 'grades', description: 'View all grades system-wide' },
      { permission_id: 23, permission_name: 'view_dept_grades', permission_group: 'grades', description: 'View grades in own department' },
      { permission_id: 24, permission_name: 'view_class_grades', permission_group: 'grades', description: 'View grades in own classes' },
      { permission_id: 25, permission_name: 'view_own_grades', permission_group: 'grades', description: 'View own grades' },
      { permission_id: 26, permission_name: 'edit_grades', permission_group: 'grades', description: 'Input/edit student grades' },
      { permission_id: 27, permission_name: 'manage_grade_components', permission_group: 'grades', description: 'Create/edit grade components' },

      // Schedules
      { permission_id: 28, permission_name: 'view_all_schedules', permission_group: 'schedules', description: 'View all schedules' },
      { permission_id: 29, permission_name: 'view_dept_schedules', permission_group: 'schedules', description: 'View schedules in own department' },
      { permission_id: 30, permission_name: 'view_own_schedule', permission_group: 'schedules', description: 'View own schedule' },
      { permission_id: 31, permission_name: 'edit_schedules', permission_group: 'schedules', description: 'Create/edit schedules' },

      // Attendance
      { permission_id: 32, permission_name: 'view_all_attendance', permission_group: 'attendance', description: 'View all attendance records' },
      { permission_id: 33, permission_name: 'view_class_attendance', permission_group: 'attendance', description: 'View attendance in own classes' },
      { permission_id: 34, permission_name: 'view_own_attendance', permission_group: 'attendance', description: 'View own attendance' },
      { permission_id: 35, permission_name: 'record_attendance', permission_group: 'attendance', description: 'Record student attendance' },

      // Announcements
      { permission_id: 36, permission_name: 'view_announcements', permission_group: 'announcements', description: 'View announcements' },
      { permission_id: 37, permission_name: 'create_system_announcements', permission_group: 'announcements', description: 'Create system-wide announcements' },
      { permission_id: 38, permission_name: 'create_dept_announcements', permission_group: 'announcements', description: 'Create department announcements' },
      { permission_id: 39, permission_name: 'create_class_announcements', permission_group: 'announcements', description: 'Create class announcements' },

      // Enrollment
      { permission_id: 40, permission_name: 'manage_enrollment', permission_group: 'enrollment', description: 'Enroll/drop students from classes' },
      { permission_id: 41, permission_name: 'view_enrollment_status', permission_group: 'enrollment', description: 'View enrollment status' }
    ];

    await queryInterface.bulkInsert('Permissions', permissions.map(p => ({
          ...p,
          is_active: true,
          created_at: new Date(),
      })), {});
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add commands to revert seed here.
     *
     * Example:
     * await queryInterface.bulkDelete('People', null, {});
     */
    await queryInterface.bulkDelete('Permissions', null, {});
  }
};
