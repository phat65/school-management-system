exports.getLogin = (req, res) => {
  res.render('auth/login', { title: 'Login' });
};

exports.getRegister = (req, res) => {
  res.render('auth/register', { title: 'Register' });
};

exports.getReset = (req, res) => {
  res.render('auth/resetPass', { title: 'Reset Password' });
};

exports.getCheckMail = (req, res) => {
  res.render('auth/checkMail', { title: 'Check Mail' });
};

exports.getChangePass = (req, res) => {
  res.render('auth/changePass', { title: 'Change Password' });
};
