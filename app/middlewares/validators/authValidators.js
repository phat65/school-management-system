exports.validateRegister = (req, res, next) => {
  const { email = "", password = "", username = "" } = req.body || {};
  if (!email.trim() || !password.trim() || !username.trim())
    return res.status(422).json({ error: "Missing fields" });
  if (!/^[a-zA-Z0-9._-]+@usth\.edu\.vn$/.test(email))
    return res.status(422).json({ error: "Invalid email" });
  if (password.length < 10)
    return res
      .status(422)
      .json({ error: "Password too short (min 10 letters)" });
  next();
};
exports.validateLogin = (req, res, next) => {
  const { identifier = "", password = "" } = req.body || {};
  if (!identifier.trim() || !password.trim())
    return res.status(422).json({ error: "Missing identifier or password" });
  next();
};
