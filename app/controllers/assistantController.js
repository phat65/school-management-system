const navigation = require('../config/navigation');
const AccountManagementService = require('../services/accountManagementService');


const assistantController = {
    index: (req, res) => {
        res.render('management/assistant/index', {
            layout: 'layouts/management',
            title: 'Assistant Dashboard - USTH',
            role: 'assistant',
            navItems: navigation.assistant,
            user: {
                name: 'Assistant User',
                avatar: '/images/avatar_default.png',
                roleKey: 'assistant',
                roleText: 'Assistant Department'
            }
        });
    },
}
module.exports = assistantController;