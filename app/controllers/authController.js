exports.getLogin = (req, res) => {
  res.render('auth/login', {
    layout: 'layouts/auth',
    title: 'Login',
  });
};

exports.getRegister = (req, res) => {
  res.render('auth/register', {
    layout: 'layouts/auth',
    title: 'Register',
  });
};

exports.getReset = (req, res) => {
  res.render('auth/resetPass', {
    layout: 'layouts/auth',
    title: 'Reset Password'
  });
};

exports.getCheckMail = (req, res) => {
  res.render('auth/checkMail', {
    layout: 'layouts/auth',
    title: 'Check Mail',
  });
};

exports.getChangePass = (req, res) => {
  res.render('auth/changePass', {
    layout: 'layouts/auth',
    title: 'Change Password' ,
  });
};
