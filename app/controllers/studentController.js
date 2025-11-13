exports.getStudentDashboard = (req, res) => {
    res.render('management/student/index', {
        layout: 'layouts/management',
        title: 'Student dashboard'
    });
};