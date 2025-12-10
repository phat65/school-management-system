const authSvc = require("../services/authService");
const userSvc = require("../services/userService");
const userRepository = require("../repositories/userRepository");
const {
    ConflictError,
    UnauthorizedError,
    HttpError,
    ValidationError,
} = require("../errors");
class AuthController {
    constructor(authSvc, userRepository,userSvc) {
        this.authSvc = authSvc;
        this.userSvc = userSvc;
        this.userRepository = userRepository;
    }
    getLogin = (req, res) => {
      res.render("auth/login", {
        layout: "layouts/auth",
        title: "Login",
        pageCSS: "/css/modules/auth/login.css",
        pageJS: "/js/components/fa-eye.js",
      });
    };

    getRegister = (req, res) => {
    res.render("auth/register", {
      layout: "layouts/auth",
      title: "Reset password",
      pageCSS: "/css/modules/auth/resetPassNewPass.css",
      pageJS: "/js/components/fa-eye.js",
      email: req.body.email,
      error: e.message,
    });
  };
  
    getResetPassMail = (req, res) => {
      res.render("auth/resetPassMail", {
        layout: "layouts/auth",
        title: "ResetPass",
        pageCSS: "/css/modules/auth/resetPassMail.css",
        pageJS: "/js/components/fa-eye.js",
      });
    };

    getResetPassNewpass = (req, res) => {
      const { email } = req.query;
      res.render("auth/resetPassNewPass", {
        layout: "layouts/auth",
        title: "Reset Pass Newpass",
        pageCSS: "/css/modules/auth/resetPassNewPass.css",
        pageJS: "/js/components/fa-eye.js",
        email,
      });
    };

    getCheckMail = (req, res) => {
      res.render("auth/checkMail", {
        layout: "layouts/auth",
        title: "Check Mail",
        pageCSS: "/css/modules/auth/checkMail.css",
      });
    };

    getResetSuccess = (req, res) => {
      res.render("auth/reset-success", {
      layout: "layouts/auth",
      title: " Password changed Successfully",
      pageCSS: "/css/modules/auth/reset-success.css",
      });
    };
    
    postLogin = async(req, res)=> {
        try {
            const { identifier, password } = req.body;
            const uaString = req.useragent?.source || req.headers["user-agent"] || null;
            const { accessToken, refreshToken, user } = await this.authSvc.login({
            identifier,
            password,
            ua: uaString,
            ip: req.ip,
            });
            res.cookie("refresh_token", refreshToken, {
                httpOnly: true,
                // secure: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "strict",
                path: "/auth",
                maxAge: 15 * 24 * 60 * 60 * 1000, 
            });
            res.cookie("access_token", accessToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === "production",
                sameSite: "strict",
                path: "/",
                maxAge: 60 * 60 * 1000,
            });
            // res.json({ accessToken, user });
            const { user_id: userId, student_code: studentCode, roles = [] } = user;

            if (roles.includes("admin")) {
                return res.redirect(`/admin`);
            }
            if (roles.includes("assistant")) {
                return res.redirect(`/assistant`);
            }
            if (roles.includes("student")) {
                return res.redirect(`/student`);
            }
            if (roles.includes("lecturer")) {
                return res.redirect(`/lecturer`);
            }
            return res.redirect(`/user`);
            } catch (e) {
                throw new UnauthorizedError(e.message);
            }
        };


    postRegister = async(req, res) =>{
        try {
            const { email, password, fullName, username, studentCode } = req.body;
            await this.userSvc.signup({ email, password, fullName, username, studentCode });
            res.json({
            message: "Check your email to verify account which has been sent to you",
            });
        } catch (e) {
            throw new ConflictError(e.message);
        }
        };
    
    postResetPassMail = async(req, res) => {
        try {
            const { email } = req.body;
            const user = await this.userRepository.findByEmail(email);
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
    
    postResetPassNewpass = async(req, res) => {
            try {
                const { email, newPassword } = req.body;
                await this.authSvc.resetPasswordByEmail({ email, newPassword });
                res.redirect("/auth/reset-success");
            } catch (e) {
                res.render("auth/resetPassNewPass", {
                layout: "layouts/auth",
                title: "Reset password",
                pageCSS: "/css/modules/auth/resetPassNewPass.css",
                pageJS: "/js/fa-eye.js",
                email: req.body.email,
                error: e.message,
                });
            }
        };
    

    postRefresh = async(req, res) => {
        try {
            const rt = req.cookies?.refresh_token;
            if (!rt) return res.json({ error: "Missing refresh token" });

            const { accessToken, refreshToken } = await this.authSvc.refresh({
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
            res.cookie("access_token", accessToken, {
                httpOnly: true,
                sameSite: "strict",
                path: "/",
                maxAge: 15 * 60 * 1000,
                secure: process.env.NODE_ENV === "production",
            });

            // res.json({ accessToken });
        } catch (e) {
            throw new UnauthorizedError(e.message);
        }
};


// user change password by themself
    putChangePassword = async(req, res) => {
        try {
            const { oldPassword, newPassword, nowEmail} = req.body;
            if (!nowEmail) {
                throw new Error('Please enter your email to validate.'); 
            }
            const out = await this.authSvc.changePassword({
            userId: req.user.sub,
            email: nowEmail,
            oldPassword,
            newPassword,
            });
            res.clearCookie("refresh_token", { path: "/auth" });
            res.json(out);
        } catch (e) {
            throw new ValidationError(e.message);
        }
    };

}

module.exports = new AuthController(authSvc, userRepository, userSvc);
