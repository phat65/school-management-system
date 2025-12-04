const navigation = require('../config/navigation');

const lecturerController = {
    index: (req, res) => {
        const userId = req.user?.sub;   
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
                id: userId,
            }
        });
    },
};

module.exports = lecturerController;