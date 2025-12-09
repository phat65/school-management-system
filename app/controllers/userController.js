exports.getLoadingCheck = (req, res) => {
  res.render('shared/loadingCheck', {
        layout: 'layouts/shared',
        title: 'Checking User',
        message: 'You do not login',
        redirectUrl: '/auth/login'
    });
}

