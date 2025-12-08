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
   const announcements = [];
    let announcementId = 1;
    
    // System-wide announcements (by admin)
    announcements.push(
      {
        announcement_id: announcementId++,
        class_id: null,
        department_id: null,
        title: 'Thông báo nghỉ Tết Nguyên Đán 2025',
        content: 'Nhà trường thông báo lịch nghỉ Tết Nguyên Đán 2025 từ ngày 25/01/2025 đến 02/02/2025. Sinh viên lưu ý sắp xếp lịch học tập phù hợp.',
        announcement_type: 'general',
        created_by: 1,
        target_role: 'all',
        priority: 'high',
        published_at: new Date('2024-12-01'),
        expires_at: new Date('2025-02-05'),
        is_published: true,
        is_pinned: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        announcement_id: announcementId++,
        class_id: null,
        department_id: null,
        title: 'Lịch thi cuối kỳ Fall 2024',
        content: 'Lịch thi cuối kỳ học kỳ Fall 2024 đã được công bố. Sinh viên vào hệ thống để xem chi tiết lịch thi của từng môn học.',
        announcement_type: 'exam',
        created_by: 1,
        target_role: 'students',
        priority: 'urgent',
        published_at: new Date('2024-11-20'),
        expires_at: new Date('2024-12-25'),
        is_published: true,
        is_pinned: true,
        created_at: new Date(),
        updated_at: new Date()
      }
    );
    
    // Department announcements (by assistants)
    for (let deptId = 1; deptId <= 5; deptId++) {
      announcements.push({
        announcement_id: announcementId++,
        class_id: null,
        department_id: deptId,
        title: `Thông báo họp khoa ${['Công nghệ thông tin', 'Toán học', 'Vật lý', 'Hóa học', 'Ngoại ngữ'][deptId - 1]}`,
        content: `Khoa ${['Công nghệ thông tin', 'Toán học', 'Vật lý', 'Hóa học', 'Ngoại ngữ'][deptId - 1]} thông báo lịch họp định kỳ tháng 12/2024.`,
        announcement_type: 'general',
        created_by: deptId + 1, // Assistant of that department
        target_role: 'lecturers',
        priority: 'normal',
        published_at: new Date('2024-12-01'),
        expires_at: new Date('2024-12-31'),
        is_published: true,
        is_pinned: false,
        created_at: new Date(),
        updated_at: new Date()
      });
    }
    
    // Class-specific announcements (by lecturers)
    for (let classId = 1; classId <= 10; classId++) {
      const lecturerId = 7 + (classId % 20);
      
      announcements.push(
        {
          announcement_id: announcementId++,
          class_id: classId,
          department_id: null,
          title: 'Thông báo nộp bài tập lớn',
          content: 'Sinh viên lưu ý nộp bài tập lớn trước ngày 15/11/2024. Bài nộp muộn sẽ bị trừ điểm.',
          announcement_type: 'assignment',
          created_by: lecturerId,
          target_role: 'specific_class',
          priority: 'high',
          published_at: new Date('2024-11-01'),
          expires_at: new Date('2024-11-16'),
          is_published: true,
          is_pinned: true,
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          announcement_id: announcementId++,
          class_id: classId,
          department_id: null,
          title: 'Thông báo đổi lịch học',
          content: 'Lớp học chuyển từ phòng cũ sang phòng mới. Sinh viên lưu ý kiểm tra thời khóa biểu.',
          announcement_type: 'general',
          created_by: lecturerId,
          target_role: 'specific_class',
          priority: 'normal',
          published_at: new Date('2024-10-15'),
          expires_at: new Date('2024-10-20'),
          is_published: true,
          is_pinned: false,
          created_at: new Date(),
          updated_at: new Date()
        }
      );
    }
    
    await queryInterface.bulkInsert('Announcements', announcements, {});
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add commands to revert seed here.
     *
     * Example:
     * await queryInterface.bulkDelete('People', null, {});
     */
    await queryInterface.bulkDelete('Announcements', null, {});
  }
};
