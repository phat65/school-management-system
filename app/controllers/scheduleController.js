'use strict';

const ScheduleService = require('../services/scheduleService');
const navigation = require('../config/navigation');
// Import models để check quyền trưởng khoa
const db = require('../models');

class ScheduleController {
  constructor() {
    this.service = new ScheduleService();
  }

  getAssistantTimetable = (req, res) => {
    const assistantDeptId = (req.user && req.user.Assistant) ? req.user.Assistant.department_id : null;
    res.render('management/assistant/timetable', {
      layout: 'layouts/management',
      title: 'Timetable Management - Assistant',
      role: 'assistant',
      navItems: navigation.assistant,
      userDeptId: assistantDeptId
    });
  };

  // --- UPDATED: Hàm này đã thêm logic check Trưởng Khoa ---
  getLecturerTimetable = async (req, res) => {
    try {
        const userId = req.user.user_id; // Hoặc req.user.Lecturer.user_id
        
        // 1. Kiểm tra xem giảng viên này có phải Trưởng khoa không
        let isHead = false;
        let headDeptId = null;

        if (req.user && req.user.Lecturer) {
            const department = await db.Departments.findOne({
                where: { head_lecturer_id: userId }
            });
            if (department) {
                isHead = true;
                headDeptId = department.department_id;
            }
        }

        res.render('management/lecturer/timetable', {
            layout: 'layouts/management',
            title: 'My Timetable - Lecturer',
            role: 'lecturer',
            navItems: navigation.lecturer,
            // Truyền biến xuống View
            isHeadLecturer: isHead,
            headDeptId: headDeptId
        });
    } catch (error) {
        console.error("Error in getLecturerTimetable:", error);
        res.status(500).render('error', { message: 'Server Error', error });
    }
  };

  getStudentTimetable = (req, res) => {
    res.render('management/student/timetable', {
      layout: 'layouts/management',
      title: 'My Timetable - Student',
      role: 'student',
      navItems: navigation.student
    });
  };

  // --- UPDATED: Hàm này đã thêm logic lọc lịch cho Trưởng Khoa ---
  listPublicSchedules = async (req, res, next) => {
    try {
      const filters = { ...req.query };
      let currentUserInfo = null;

      // 1. Chuẩn bị thông tin User hiện tại
      if (req.user) {
        if (req.user.Student) {
          filters.studentId = req.user.Student.user_id || req.user.user_id;
        }
        else if (req.user.Lecturer) {
          const lecturerId = req.user.Lecturer.user_id || req.user.user_id;
          currentUserInfo = { id: lecturerId, role: 'lecturer' };
          
          const headDept = await db.Departments.findOne({ where: { head_lecturer_id: lecturerId } });
          
          if (headDept) {
             // --- LOGIC TRƯỞNG KHOA (Giữ nguyên) ---
             currentUserInfo.isHead = true;
             filters.departmentId = filters.departmentId || headDept.department_id;
             if (!req.query.lecturerId) delete filters.lecturerId; 
             else filters.lecturerId = req.query.lecturerId;
          } else {
              // --- LOGIC GIẢNG VIÊN THƯỜNG ---
              currentUserInfo.isHead = false;
              // [QUAN TRỌNG] Không gán cứng filters.lecturerId = id ở đây nữa
              // Vì nếu gán cứng, Service có thể chỉ tìm các lớp User làm CHỦ NHIỆM
              // Dẫn đến việc ông C (dạy Tutorial) không tìm thấy lịch.
              // Thay vào đó, ta sẽ lọc kỹ ở bước sau (sau khi có data).
              
              // Tùy vào Service của bạn, nếu bỏ dòng này mà nó trả về quá nhiều dữ liệu thì phải cẩn thận.
              // Nhưng để ông C thấy lịch, ta tạm thời cho phép lấy rộng hơn (theo Khoa hoặc lấy tất cả liên quan)
              // Hoặc: filters.relatedLecturerId = lecturerId (Nếu Service hỗ trợ)
              
              // Nếu Service chưa hỗ trợ tìm "Union", ta vẫn giữ filter này nhưng hy vọng Service tìm cả 2 cột.
              // Nếu Service chỉ tìm Owner -> Ông C mất lịch.
              // GIẢI PHÁP TẠM THỜI: Xóa filter lecturerId để lấy data rộng hơn, sau đó lọc tay ở dưới.
              delete filters.lecturerId; 
              
              // (Lưu ý: Nếu data quá lớn, bạn cần bảo Backend Dev sửa Service query: WHERE owner = ? OR assignee = ?)
          }
        }
        else if (req.user.Assistant) {
             if (req.user.Assistant.department_id) filters.departmentId = req.user.Assistant.department_id;
        }
      } else {
        // Public API calls (Giữ nguyên)
        if (req.query.studentId) filters.studentId = req.query.studentId;
        if (req.query.lecturerId) filters.lecturerId = req.query.lecturerId;
      }

      const result = await this.service.getSchedules(filters);

      if (!result.success) {
        return res.status(404).json({ status: 'error', message: result.message });
      }

      let finalData = result.data;

      // 2. --- [BACKEND FILTERING] LỌC DỮ LIỆU TRƯỚC KHI TRẢ VỀ ---
      // Mục tiêu: Bảo mật và Hiển thị đúng
      
      if (currentUserInfo && currentUserInfo.role === 'lecturer' && !currentUserInfo.isHead) {
          const myId = Number(currentUserInfo.id);

          finalData = finalData.filter(sch => {
              // a. Lấy ID người dạy thực tế (Assignee)
              const assignedId = sch.lecturer_id ? Number(sch.lecturer_id) : null;
              
              // b. Lấy ID chủ nhiệm lớp (Owner) - Giả sử Service có trả về Class kèm lecturer_id
              // Nếu Service không trả về Class.lecturer_id thì ta không thể lọc ở Backend -> Phải dựa vào Frontend.
              // Nhưng thường là có: sch.Class.lecturer_id hoặc sch.class_owner_id
              const ownerId = sch.Class ? Number(sch.Class.lecturer_id) : (sch.class_lecturer_id ? Number(sch.class_lecturer_id) : null);

              // LOGIC QUYẾT ĐỊNH:
              // 1. Nếu có Assignee (Override): Chỉ hiện nếu Assignee == Tôi
              if (assignedId !== null) {
                  return assignedId === myId; // (Giải quyết: Bà B không thấy lịch ông C, Ông C thấy lịch mình)
              }

              // 2. Nếu là Default (Assignee Null): Chỉ hiện nếu Owner == Tôi
              if (ownerId !== null) {
                  return ownerId === myId; // (Giải quyết: Bà B thấy lịch Lecture của mình)
              }

              return false;
          });
      }

      return res.json({
        status: 'success',
        meta: result.meta,
        data: finalData // Trả về data đã lọc sạch
      });

    } catch (error) {
       // ... error handling
      next(error);
    }
  };

  createSchedule = async (req, res, next) => {
    try {
      const result = await this.service.createSchedule(req.body);

      if (!result.success) {
        return res.status(400).json({
          status: 'error',
          message: result.message
        });
      }

      return res.status(201).json({
        status: 'success',
        data: result.data
      });
    } catch (error) {
      if (error.name === 'ValidationError') {
        return res.status(400).json({
          status: 'error',
          message: error.message
        });
      }
      next(error);
    }
  };

  getLecturerOptions = async (req, res, next) => {
    try {
        const deptId = (req.user && req.user.Assistant) ? req.user.Assistant.department_id : null;
        const result = await this.service.getLecturerOptions(deptId);
  
        return res.json({ status: 'success', data: result.data });
    } catch (error) {
        next(error);
    }
  }

  getClassOptions = async (req, res, next) => {
    try {
      const filters = {};
      if (req.user && req.user.Assistant) {
          const deptId = req.user.Assistant.department_id;
          if (deptId) filters.departmentId = deptId;
      }
      
      if (req.user && req.user.Lecturer) {
          const lecturerId = req.user.Lecturer.user_id || req.user.user_id;
          const headDept = await db.Departments.findOne({ where: { head_lecturer_id: lecturerId } });
          
          if (headDept) {
              // Trưởng khoa: Lấy hết lớp trong khoa
              filters.departmentId = headDept.department_id;
          } else {
              // Giảng viên thường: Chỉ lấy lớp mình dạy
              filters.lecturerId = lecturerId;
          }
      }

      if (req.user && req.user.Student) {
          filters.studentId = req.user.Student.user_id || req.user.user_id;
      }
      const result = await this.service.getClassOptions(filters);
      return res.json({
        status: 'success',
        data: result.data
      });
    } catch (error) {
      next(error);
    }
  };

  updateSchedule = async (req, res, next) => {
    try {
      const result = await this.service.updateSchedule(
        req.params.scheduleId,
        req.body
      );

      if (!result.success) {
        return res.status(404).json({
          status: 'error',
          message: result.message
        });
      }

      return res.json({
        status: 'success',
        data: result.data
      });
    } catch (error) {
      if (error.name === 'ValidationError') {
        return res.status(400).json({
          status: 'error',
          message: error.message
        });
      }
      next(error);
    }
  };

  deleteSchedule = async (req, res, next) => {
    try {
      const result = await this.service.deleteSchedule(req.params.scheduleId);

      if (!result.success) {
        return res.status(404).json({
          status: 'error',
          message: result.message
        });
      }

      return res.json({
        status: 'success',
        message: result.message
      });
    } catch (error) {
      next(error);
    }
  };

  toggleScheduleStatus = async (req, res, next) => {
    try {
      const result = await this.service.toggleScheduleStatus(
        req.params.scheduleId,
        req.body
      );

      if (!result.success) {
        return res.status(404).json({
          status: 'error',
          message: result.message
        });
      }

      return res.json({
        status: 'success',
        data: result.data
      });
    } catch (error) {
      if (error.name === 'ValidationError') {
        return res.status(400).json({
          status: 'error',
          message: error.message
        });
      }
      next(error);
    }
  };

  editSingleOccurrence = async (req, res, next) => {
    try {
      const result = await this.service.editSingleOccurrence(
        req.params.scheduleId,
        req.params.date,
        req.body
      );

      if (!result.success) {
        return res.status(400).json({
          status: 'error',
          message: result.message
        });
      }

      return res.json({
        status: 'success',
        data: result.data
      });
    } catch (error) {
      if (error.name === 'ValidationError') {
        return res.status(400).json({
          status: 'error',
          message: error.message
        });
      }
      next(error);
    }
  };

  deleteSingleOccurrence = async (req, res, next) => {
    try {
      const result = await this.service.deleteSingleOccurrence(
        req.params.scheduleId,
        req.params.date
      );

      if (!result.success) {
        return res.status(400).json({
          status: 'error',
          message: result.message
        });
      }

      return res.json({
        status: 'success',
        message: 'Single occurrence deleted successfully',
        data: result.data
      });
    } catch (error) {
      if (error.name === 'ValidationError') {
        return res.status(400).json({
          status: 'error',
          message: error.message
        });
      }
      next(error);
    }
  };
}

module.exports = new ScheduleController();