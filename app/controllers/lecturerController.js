const navigation = require('../config/navigation');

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
};

module.exports = lecturerController;