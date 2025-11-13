exports.getLecturerDashboard = (req, res) => {
    res.render('management/lecturer/index', {
        layout: 'layouts/management',
        title: 'Lecturer dashboard'
    });
};