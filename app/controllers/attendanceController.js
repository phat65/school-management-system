const AttendanceService = require('../services/attendanceService');
const { parseErrorMessage } = require('../utils/errorHelper');

class AttendanceController {
    constructor() {
        this.attendanceService = AttendanceService;
    }

    // Helper: Get user role and info
    _getUserInfo(req) {
        const user = req.user;
        if (!user) return null;

        let role = 'student'; // default
        let departmentId = null;

        if (user.role === 'admin' || user.roleKey === 'admin') {
            role = 'admin';
        } else if (user.role === 'lecturer' || user.roleKey === 'lecturer' || user.Lecturer) {
            role = 'lecturer';
        } else if (user.role === 'assistant' || user.roleKey === 'assistant' || user.Assistant) {
            role = 'assistant';
            departmentId = user.Assistant?.department_id || null;
        } else if (user.role === 'student' || user.roleKey === 'student' || user.Student) {
            role = 'student';
        }

        return {
            userId: user.user_id,
            role,
            departmentId
        };
    }

    // GET /classes/:classId/attendance
    getAttendance = async (req, res) => {
        try {
            const { classId } = req.params;
            const { date, session_number, student_id } = req.query;

            const resolvedClassId = Number(classId);
            if (!resolvedClassId || isNaN(resolvedClassId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid class ID'
                });
            }

            const userInfo = this._getUserInfo(req);
            if (!userInfo) {
                return res.status(401).json({
                    success: false,
                    message: 'Authentication required'
                });
            }

            const permissionCheck = await this.attendanceService.checkClassPermission(
                resolvedClassId,
                userInfo.userId,
                userInfo.role
            );

            if (userInfo.role === 'assistant' && permissionCheck.needsDepartmentCheck) {
                if (!userInfo.departmentId) {
                    return res.status(403).json({
                        success: false,
                        message: 'Department information not found'
                    });
                }

                if (permissionCheck.classInfo?.course?.department_id !== userInfo.departmentId) {
                    return res.status(403).json({
                        success: false,
                        message: 'You can only access classes in your department'
                    });
                }
            }

            const options = {
                attendance_date: date || null,
                session_number: session_number ? parseInt(session_number) : null,
                student_id: student_id ? parseInt(student_id) : null
            };

            const result = await this.attendanceService.getAttendanceRecords(resolvedClassId, options);
            return res.status(200).json(result);

        } catch (error) {
            console.error('[AttendanceController] Get Error:', error);
            const errorMessage = parseErrorMessage(error);

            if (error.message.includes('not found')) {
                return res.status(404).json({
                    success: false,
                    message: errorMessage
                });
            }

            if (error.message.includes('permission') || error.message.includes('not enrolled')) {
                return res.status(403).json({
                    success: false,
                    message: errorMessage
                });
            }

            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: errorMessage
            });
        }
    }

    // POST /classes/:classId/attendance/bulk
    postBulkAttendance = async (req, res) => {
        try {
            const { classId } = req.params;
            const body = req.body || {};
            const resolvedClassId = Number(classId || body.class_id);

            if (!resolvedClassId || isNaN(resolvedClassId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid class ID'
                });
            }

            const userInfo = this._getUserInfo(req);
            if (!userInfo) {
                return res.status(401).json({
                    success: false,
                    message: 'Authentication required'
                });
            }

            const permissionCheck = await this.attendanceService.checkModifyPermission(
                resolvedClassId,
                userInfo.userId,
                userInfo.role
            );

            if (userInfo.role === 'assistant' && permissionCheck.needsDepartmentCheck) {
                if (!userInfo.departmentId) {
                    return res.status(403).json({
                        success: false,
                        message: 'Department information not found'
                    });
                }

                const classInfo = await this.attendanceService.repository.getClassInfo(resolvedClassId);
                if (classInfo?.course?.department_id !== userInfo.departmentId) {
                    return res.status(403).json({
                        success: false,
                        message: 'You can only modify attendance for classes in your department'
                    });
                }
            }

            // Normalize input: body can be array or object with array
            let attendanceArray = [];
            if (Array.isArray(body)) attendanceArray = body;
            else if (Array.isArray(body.attendanceArray)) attendanceArray = body.attendanceArray;
            else if (Array.isArray(body.attendances)) attendanceArray = body.attendances;

            // Extract Context from body (Global settings for this batch)
            const options = {
                recorded_by: body.recorded_by || userInfo.userId,
                schedule_id: body.schedule_id,
                session_number: body.session_number,
                attendance_date: body.attendance_date,
                // Auto-create for all students if requested OR if array is empty but contexts are provided
                create_for_all: (body.create_for_all === true || body.create_for_all === 'true' || (attendanceArray.length === 0 && !body.attendanceArray))
            };

            const result = await this.attendanceService.markAttendanceBulk(resolvedClassId, attendanceArray, options);

            return res.status(201).json(result);
        } catch (error) {
            console.error('[AttendanceController] Bulk Error:', error);
            const errorMessage = parseErrorMessage(error);

            if (error.message.includes('required') || 
                error.message.includes('Invalid') ||
                error.message.includes('closed')) {
                return res.status(400).json({
                    success: false,
                    message: errorMessage
                });
            }

            if (error.message.includes('permission') || error.message.includes('not the lecturer')) {
                return res.status(403).json({
                    success: false,
                    message: errorMessage
                });
            }

            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: errorMessage
            });
        }
    }

    // PATCH /classes/:classId/attendance
    patchAttendance = async (req, res) => {
        try {
            const { classId } = req.params;
            const body = req.body || {};
            const resolvedClassId = Number(classId || body.class_id);

            if (!resolvedClassId || isNaN(resolvedClassId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid class ID'
                });
            }

            const userInfo = this._getUserInfo(req);
            if (!userInfo) {
                return res.status(401).json({
                    success: false,
                    message: 'Authentication required'
                });
            }

            const permissionCheck = await this.attendanceService.checkModifyPermission(
                resolvedClassId,
                userInfo.userId,
                userInfo.role
            );

            if (userInfo.role === 'assistant' && permissionCheck.needsDepartmentCheck) {
                if (!userInfo.departmentId) {
                    return res.status(403).json({
                        success: false,
                        message: 'Department information not found'
                    });
                }

                const classInfo = await this.attendanceService.repository.getClassInfo(resolvedClassId);
                if (classInfo?.course?.department_id !== userInfo.departmentId) {
                    return res.status(403).json({
                        success: false,
                        message: 'You can only modify attendance for classes in your department'
                    });
                }
            }

            let identifier = null;

            if (body.attendance_id) {
                identifier = Number(body.attendance_id);
            } else {
                // Use composite keys
                identifier = {
                    class_id: resolvedClassId,
                    student_id: body.student_id ? Number(body.student_id) : undefined,
                    attendance_date: body.attendance_date,
                    schedule_id: body.schedule_id ? Number(body.schedule_id) : undefined,
                    session_number: body.session_number !== undefined ? Number(body.session_number) : undefined
                };
            }

            // Prepare Update Data
            const updateData = { ...body };
            
            delete updateData.attendance_id;
            delete updateData.class_id;
            delete updateData.student_id; 

            if (!updateData.recorded_by) {
                updateData.recorded_by = userInfo.userId;
            }

            const result = await this.attendanceService.updateAttendanceRecord(identifier, updateData);

            return res.status(200).json(result);
        } catch (error) {
            console.error('[AttendanceController] Patch Error:', error);
            const errorMessage = parseErrorMessage(error);

            if (error.message.includes('not found')) {
                return res.status(404).json({
                    success: false,
                    message: errorMessage
                });
            }

            if (error.message.includes('required') || error.message.includes('Invalid')) {
                return res.status(400).json({
                    success: false,
                    message: errorMessage
                });
            }

            if (error.message.includes('permission') || error.message.includes('not the lecturer')) {
                return res.status(403).json({
                    success: false,
                    message: errorMessage
                });
            }

            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: errorMessage
            });
        }
    }
}

module.exports = new AttendanceController();