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

      if (req.user) {
        if (req.user.Student) {
          filters.studentId = req.user.Student.user_id || req.user.user_id;
        }
        else if (req.user.Lecturer) {
          const lecturerId = req.user.Lecturer.user_id || req.user.user_id;
          
          // Logic: Check Trưởng Khoa
          const headDept = await db.Departments.findOne({ where: { head_lecturer_id: lecturerId } });

          // Nếu là Trưởng khoa VÀ (không có filter riêng hoặc đang muốn xem all)
          // Lưu ý: Logic này cho phép Trưởng khoa mặc định xem hết, trừ khi họ lọc cụ thể
          if (headDept) {
              // Là trưởng khoa -> Được phép xem theo Khoa
              // Nếu frontend gửi departmentId (do lọc) thì dùng, không thì lấy khoa của họ
              filters.departmentId = filters.departmentId || headDept.department_id;
              
              // QUAN TRỌNG: Nếu đang xem với tư cách trưởng khoa (toàn bộ), thì KHÔNG lọc theo lecturerId
              // Trừ khi họ muốn lọc chính mình
              if (!req.query.lecturerId) {
                  delete filters.lecturerId; 
              } else {
                  filters.lecturerId = req.query.lecturerId;
              }
          } else {
              // Giảng viên thường -> Chỉ xem của mình
              filters.lecturerId = lecturerId;
          }
        }
        else if (req.user.Assistant) {
             if (req.user.Assistant.department_id) {
                 filters.departmentId = req.user.Assistant.department_id;
             }
        }
      } else {
        if (req.query.studentId) filters.studentId = req.query.studentId;
        if (req.query.lecturerId) filters.lecturerId = req.query.lecturerId;
      }

      const result = await this.service.getSchedules(filters);

      if (!result.success) {
        return res.status(404).json({
          status: 'error',
          message: result.message
        });
      }

      return res.json({
        status: 'success',
        meta: result.meta,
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