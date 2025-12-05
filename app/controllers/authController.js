const svc = require("../services/userService");
const userRepository = require("../repositories/userRepository");
const {
  conflictError,
  UnauthorizedError,
  HttpError,
  ValidationError,
} = require("../errors");
exports.getLogin = (req, res) => {
  res.render("auth/login", {
    layout: "layouts/auth",
    title: "Login",
    pageCSS: "/css/modules/auth/login.css",
    pageJS: "/js/components/fa-eye.js",
  });
};

exports.getRegister = (req, res) => {
  res.render("auth/register", {
    layout: "layouts/auth",
    title: "Register",
    pageCSS: "/css/modules/auth/register.css",
    pageJS: "/js/components/fa-eye.js",
  });
};

exports.getResetPassMail = (req, res) => {
  res.render("auth/resetPassMail", {
    layout: "layouts/auth",
    title: "ResetPass",
    pageCSS: "/css/modules/auth/resetPassMail.css",
    pageJS: "/js/components/fa-eye.js",
  });
};
exports.getResetPassNewpass = (req, res) => {
  const { email } = req.query;
  res.render("auth/resetPassNewPass", {
    layout: "layouts/auth",
    title: "Reset Pass Newpass",
    pageCSS: "/css/modules/auth/resetPassNewPass.css",
    pageJS: "/js/components/fa-eye.js",
    email,
  });
};
exports.getCheckMail = (req, res) => {
  res.render("auth/checkMail", {
    layout: "layouts/auth",
    title: "Check Mail",
    pageCSS: "/css/modules/auth/checkMail.css",
  });
};

exports.getResetSuccess = (req, res) => {
  res.render("auth/reset-success", {
    layout: "layouts/auth",
    title: " Password changed Successfully",
    pageCSS: "/css/modules/auth/reset-success.css",
  });
};

exports.postLogin = async (req, res) => {
  try {
    const { identifier, password } = req.body;
    const uaString = req.useragent?.source || req.headers["user-agent"] || null;
    const { accessToken, refreshToken, user } = await svc.login({
      identifier,
      password,
      ua: uaString,
      ip: req.ip,
    });
    res.cookie("refresh_token", refreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: "strict",
      path: "/auth",
      maxAge: 15 * 24 * 60 * 60 * 1000, // cookie's expiration time
    });
    res.json({ accessToken, user });
    // res.redirect(`/auth/login?email=${encodeURIComponent(identifier)}`);
  } catch (e) {
    throw new UnauthorizedError(e.message);
  }
};

exports.postRegister = async (req, res) => {
  try {
    const { email, password, fullName, username, studentCode } = req.body;
    await svc.signup({ email, password, fullName, username, studentCode });
    res.json({
      message: "Check your email to verify account which has been sent to you",
    });
  } catch (e) {
    throw new conflictError(e.message);
  }
};

exports.postResetPassMail = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await userRepository.findByEmail(email);
    if (!user) {
      return res.render("auth/resetPassMail", {
        layout: "layouts/auth",
        title: "Reset password",
        pageCSS: "/css/modules/auth/resetPassMail.css",
        error: "Email not found",
      });
    }
    res.redirect(`/auth/resetPassNewPass?email=${encodeURIComponent(email)}`);
  } catch (e) {
    throw new HttpError(e.message);
  }
};

exports.postResetPassNewpass = async (req, res) => {
  try {
    const { email, newPassword } = req.body;
    await svc.resetPasswordByEmail({ email, newPassword });
    res.redirect("/auth/reset-success");
  } catch (e) {
    res.render("auth/resetPassNewPass", {
      layout: "layouts/auth",
      title: "Reset password",
      pageCSS: "/css/modules/auth/resetPassNewPass.css",
      pageJS: "/js/components/fa-eye.js",
      email: req.body.email,
      error: e.message,
    });
  }
};

exports.postRefresh = async (req, res) => {
  try {
    const rt = req.cookies?.refresh_token;
    if (!rt) return res.json({ error: "Missing refresh token" });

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
    throw new UnauthorizedError(e.message);
  }
};

// user change password by themself
exports.putChangePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const out = await svc.changePassword({
      userId: req.user.sub,
      oldPassword,
      newPassword,
    });
    res.clearCookie("refresh_token", { path: "/auth" });
    res.json(out);
  } catch (e) {
    throw new ValidationError(e.message);
  }
};
