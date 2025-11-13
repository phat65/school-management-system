const svc = require("../services/userService");
const userRepository = require("../repositories/eloquent/userRepository");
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
  res.render("auth/login", { title: "Login" });
};

exports.getUser = async (req, res) => {
  try {
    const userId = req.params.id;
    const user = await userRepository.findById(userId);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }
    res.status(200).json({
      message: "Success",
      data: user,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
exports.getUserRoles = async (req, res) => {
  try {
    const userId = req.params.userId;
    const roles = await userRepository.getUserRoles(userId); 
    res.json({ roles });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'An error occurred on the server' });
  }
};

exports.postRegister = async (req, res) => {
  try {
    const { email, password, fullName, username, studentCode } = req.body;
    await svc.signup({ email, password, fullName, username, studentCode });
    res.status(201).json({
      message: "Check your email to verify account which has been sent to you",
    });
  } catch (e) {
    res.status(e.status || 400).json({ error: e.message });
  }
};


exports.postLogin = async (req, res) => {
  try {
    const { identifier, password } = req.body;
    const { accessToken, refreshToken, user } = await svc.login({
      identifier,
      password,
      ua: req.useragent,
      ip: req.ip,
    });
    //the way to read cookie when client send it to server
    res.cookie("refresh_token", refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      path: "/auth",
      maxAge: 15 * 24 * 60 * 60 * 1000, // cookie's expiration time
    });
    res.json({ accessToken, user });
  } catch (e) {
    res.status(e.status || 401).json({ error: e.message });
  }
};

exports.postRefresh = async (req, res) => {
  try {
    const rt = req.cookies?.refresh_token;
    if (!rt) return res.status(401).json({ error: "Missing refresh token" });

    const { accessToken, refreshToken } = await svc.refresh({
      refreshToken: rt,
      ua: req.headers["user-agent"],
      ip: req.ip,
    });

    res.cookie("refresh_token", refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/auth",
      maxAge: 14 * 24 * 60 * 60 * 1000,
    });

    res.json({ accessToken });
  } catch (e) {
    res.status(e.status || 401).json({ error: e.message });
  }
};
