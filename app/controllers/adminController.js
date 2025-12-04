const navigation = require('../config/navigation');

const adminController = {

    index: (req, res) => {
        const user = req.user;
        const adminId = req.params.userId;
        res.render('management/admin/index', {
            layout: 'layouts/management',
            title: 'Admin Dashboard - USTH',
            role: 'admin',
            navItems: navigation.admin,
            user: {
                name: 'Admin User',
                avatar: '/images/avatar_default.png',
                roleKey: 'admin',
                roleText: 'Administrator',
                id: adminId,
            }
        });
    },

    account: (req, res) => {
        res.render('management/admin/account', {
            layout: 'layouts/management',
            title: 'Account Management - USTH',
            role: 'admin',
            navItems: navigation.admin,
            user: {
                name: 'Admin User',
                avatar: '/images/avatar_default.png',
                roleKey: 'admin',
                roleText: 'Administrator'
            }
        });
    }
};

module.exports = adminController;