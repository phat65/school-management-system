const navigation = require('../config/navigation');
const userRepository = require('../repositories/userRepository');

const studentController = {
    index: (req, res) => {
        const user = req.user;
        const studentId = req.params.userId;  
        res.render('management/student/index', {
            layout: 'layouts/management',
            title: 'Student Dashboard - USTH',
            role: 'student',
            navItems: navigation.student,
            user: {
                name: 'Student User',
                avatar: '/images/avatar_default.png',
                roleKey: 'student',
                roleText: 'Student',
                id: studentId, 
            }
        });
    },
};

module.exports = studentController;