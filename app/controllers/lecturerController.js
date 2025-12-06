const navigation = require('../config/navigation');

const lecturerController = {
    index: (req, res) => {
        const user = req.user;
        const lectureId = req.params.userId
        res.render('management/lecturer/index', {
            layout: 'layouts/management',
            title: 'Lecturer Dashboard - USTH',
            role: 'lecturer',
            navItems: navigation.lecturer,
            user: {
                name: 'Lecturer User',
                avatar: '/images/avatar_default.png',
                roleKey: 'lecturer',
                roleText: 'Lecturer',
                id: lectureId,
            }
        });
    },
    
};

module.exports = lecturerController;