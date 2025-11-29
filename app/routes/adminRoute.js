const express = require('express');
const router = express.Router();
const navigation = require('../config/navigation');

router.get('/', (req, res) => {
    res.render('management/admin/index', {
        layout: 'layouts/management',
        title: 'Admin Dashboard - USTH',
        role: 'admin',
        navItems: navigation.admin,
        user: {
            name: 'Admin User',
            avatar: '/images/avatar_default.png',
            roleKey: 'admin',
            roleText: 'Administrator'
        }
    });
});

module.exports = router;