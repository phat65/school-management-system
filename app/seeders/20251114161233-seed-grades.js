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
   const enrollments = await queryInterface.sequelize.query(
      `SELECT e.enrollment_id, e.class_id, c.lecturer_id 
       FROM Enrollment e
       JOIN Classes c ON e.class_id = c.class_id;`,
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );

    // Lấy tất cả các đầu điểm (Components) hiện có
    // Giả sử bảng GradeComponents có cột class_id để biết đầu điểm này thuộc lớp nào
    const components = await queryInterface.sequelize.query(
      `SELECT component_id, class_id FROM GradeComponents;`,
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );

    if (enrollments.length === 0 || components.length === 0) {
      console.log('⚠️ Không có dữ liệu Enrollment hoặc GradeComponents. Bỏ qua seed Grades.');
      return;
    }

    const grades = [];
    
    // 2. XỬ LÝ LOGIC TẠO ĐIỂM
    for (const enrollment of enrollments) {
      // Tìm các đầu điểm (GradeComponents) thuộc về lớp của sinh viên này
      const classComponents = components.filter(comp => comp.class_id === enrollment.class_id);

      // Nếu không tìm thấy component bằng class_id, ta dùng logic tính toán cũ của bạn làm fallback
      // (Phòng trường hợp bạn chưa liên kết component với class_id)
      let targetComponents = classComponents;
      
      // FALLBACK LOGIC (Nếu mảng trên rỗng): Tính toán dựa trên ID lớp (Logic cũ của bạn)
      if (targetComponents.length === 0) {
        // Logic cũ: Mỗi lớp có 4 component liên tiếp
        // Lưu ý: Logic này rủi ro nếu ID component không liên tục, nhưng tôi giữ lại để hỗ trợ code cũ
        const baseComponentId = (enrollment.class_id - 1) * 4 + 1;
        targetComponents = [
            { component_id: baseComponentId },
            { component_id: baseComponentId + 1 },
            { component_id: baseComponentId + 2 },
            { component_id: baseComponentId + 3 }
        ];
      }

      // Tạo điểm cho từng component tìm được
      for (const comp of targetComponents) {
        // Random điểm: 90% có điểm (từ 6.0 đến 10.0), 10% chưa có điểm (null)
        const hasScore = Math.random() < 0.9;
        const scoreVal = hasScore ? (Math.random() * 4 + 6).toFixed(2) : null;
        
        // Tạo feedback tự động
        let feedback = null;
        if (scoreVal) {
            const numScore = parseFloat(scoreVal);
            if (numScore >= 8.5) feedback = 'Excellent!';
            else if (numScore >= 7.0) feedback = 'Good job.';
            else if (numScore < 5.0) feedback = 'Need to try harder.';
        }

        grades.push({
          // grade_id: gradeId++, // Bỏ dòng này để DB tự auto-increment (an toàn hơn)
          enrollment_id: enrollment.enrollment_id, // <--- ID THẬT TỪ DB
          component_id: comp.component_id,         // <--- ID THẬT TỪ DB
          score: scoreVal,
          graded_by: enrollment.lecturer_id,       // <--- ID THẬT của giảng viên dạy lớp đó
          graded_at: scoreVal ? new Date() : null,
          feedback: feedback,
          created_at: new Date(),
          updated_at: new Date()
        });
      }
    }
    
    // 3. CHÈN DỮ LIỆU
    if (grades.length > 0) {
        await queryInterface.bulkInsert('Grades', grades, {});
    }
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add commands to revert seed here.
     *
     * Example:
     * await queryInterface.bulkDelete('People', null, {});
     */
    await queryInterface.bulkDelete('Grades', null, {});
  }
};
