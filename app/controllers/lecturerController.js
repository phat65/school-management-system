const navigation = require('../config/navigation');
const StudentClassService = require('../services/studentClassService');
const studentClassService = new StudentClassService();

const lecturerController = {
    index: (req, res) => {
        res.render('management/lecturer/index', {
            layout: 'layouts/management',
            title: 'Lecturer Dashboard',
            role: 'lecturer',
            navItems: navigation.lecturer,
            user: req.user || {
                name: 'Lecturer User',
                avatar: '/images/avatar_default.png',
                roleKey: 'lecturer',
                roleText: 'Lecturer'
            }
        });
    },

    getClass: (req, res) => {
        res.render('management/lecturer/class', {
            layout: 'layouts/management',
            title: 'Class Manage',
            role: 'lecturer',
            navItems: navigation.lecturer,
            user: req.user
        });
    },

    getAttendance: (req, res) => {
        res.render('management/lecturer/attendance', {
            layout: 'layouts/management',
            title: 'Attendance Manage',
            role: 'lecturer',
            navItems: navigation.lecturer,
            user: req.user
        });
    },

    getSchedule: (req, res) => {
        res.render('management/lecturer/schedule', {
            layout: 'layouts/management',
            title: 'Schedule Manage',
            role: 'lecturer',
            navItems: navigation.lecturer,
            user: req.user
        });
    },

    getChangePassword: (req, res) => {
        res.render('components/change_password', {
            layout: 'layouts/management',
            title: 'Change Password',
            role: 'admin',
            navItems: navigation.admin,
            user: req.user
        });
    },

    // Render attendance view for a specific class with data from services
    getCheckAttendance: async (req, res) => {
        const classId = req.params.classId;
        try {
            if (!classId) {
                return res.status(400).send('Class ID is required');
            }

            // Fetch class details (with schedules) and students with attendance
            const classResp = await studentClassService.getClassByIdWithSchedules(classId);
            const studentsResp = await studentClassService.getStudentsByClassWithAttendance(classId);

            const classInfo = classResp && classResp.success ? classResp.data : null;
            const students = studentsResp && studentsResp.success ? studentsResp.data : [];

            // derive sessionOptions from attendance_all if available
            const sessionSet = new Set();
            try {
                if (Array.isArray(students)) {
                    students.forEach(enr => {
                        const all = enr.attendance_all || [];
                        if (Array.isArray(all)) {
                            all.forEach(a => {
                                if (a && a.session_number !== undefined && a.session_number !== null) {
                                    const n = Number(a.session_number);
                                    if (!Number.isNaN(n)) sessionSet.add(n);
                                }
                            });
                        }
                    });
                }
            } catch (e) {
                // ignore
            }
            const sessionOptions = Array.from(sessionSet).sort((a,b)=>a-b);

            // read optional query params for session/schedule
            const sessionNumber = req.query.sessionNumber || '';
            const scheduleId = req.query.scheduleId || '';

            // If scheduleId specified, ensure the schedule belongs to this class
            if (scheduleId && classInfo && Array.isArray(classInfo.schedules)) {
                const sid = Number(scheduleId);
                const found = classInfo.schedules.some(s => Number(s.schedule_id) === sid);
                if (!found) {
                    return res.status(400).send(`Schedule id=${scheduleId} does not belong to class id=${classId}`);
                }
            }

            res.render('management/lecturer/attendance', {
                layout: 'layouts/management',
                title: 'Class Attendance',
                role: 'lecturer',
                navItems: navigation.lecturer,
                user: req.user,
                // Accept user id from either user_id or sub (JWT style)
                currentUserId: (req.user && (req.user.user_id || req.user.sub)) ? (req.user.user_id || req.user.sub) : null,
                classInfo: classInfo,
                classId: classId,
                students: students, // attendance view expects `students` variable
                sessionOptions: sessionOptions,
                sessionNumber: sessionNumber,
                scheduleId: scheduleId
            });
        } catch (err) {
            console.error('Error in getCheckAttendance:', err);
            return res.status(500).render('errors/500', { error: err });
        }
    },
};

module.exports = lecturerController;