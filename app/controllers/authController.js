exports.getLogin = (req, res) => {
  res.render("auth/login", {
    layout: "layouts/auth",
    title: "Login",
    pageCSS: "/css/modules/auth/login.css",
    pageJS: "/js/fa-eye.js",
  });
};

exports.getRegister = (req, res) => {
  res.render("auth/register", {
    layout: "layouts/auth",
    title: "Register",
    pageCSS: "/css/modules/auth/register.css",
    pageJS: "/js/fa-eye.js",
  });
};

exports.getResetPassMail = (req, res) => {
  res.render("auth/resetPassMail", {
    layout: "layouts/auth",
    title: "ResetPass",
    pageCSS: "/css/modules/auth/resetPassMail.css",
    pageJS: "/js/fa-eye.js",
  });
};
exports.getResetPassNewpass = (req, res) => {
  const { email } = req.query;
  res.render("auth/resetPassNewPass", {
    layout: "layouts/auth",
    title: "Reset Pass Newpass",
    pageCSS: "/css/modules/auth/resetPassNewPass.css",
    pageJS: "/js/fa-eye.js",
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




