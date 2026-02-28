exports.validateLogin = (req, res, next) => {
  const { identifier = "", password = "" } = req.body || {};
  if (!identifier.trim() || !password.trim())
    return res.status(422).json({ error: "Missing identifier or password" });
  next();
};

exports.validateChangePasswordByUser = (req, res, next) => {
  const { oldPassword = '', newPassword = '', nowEmail = '' } = req.body || {};

  if (!nowEmail || !nowEmail.trim()) {
    return res.status(422).json({ error: 'Missing email for verification' });
  }

  if (!oldPassword.trim() || !newPassword.trim()) {
    return res.status(422).json({ error: 'Missing oldPassword or newPassword' });
  }

  if (newPassword.length < 8) {
    return res.status(422).json({ error: 'Password too short, at least 8 characters' });
  }

  next();
};