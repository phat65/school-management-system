exports.getAdminDashboard = (req, res) => {
    res.render('management/admin/index', {
        layout: 'layouts/management',
        title: 'Admin dashboard'
    });
};