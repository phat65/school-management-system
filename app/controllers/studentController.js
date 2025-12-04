const navigation = require('../config/navigation');

const studentController = {
    index: (req, res) => {
        const userId = req.user?.sub;    
        const studentCode = req.params.studentCode;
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
                studentCode,
                id: userId, 
            }
        });
    },
};

module.exports = studentController;