const authSvc = require("../services/authService");
const userSvc = require("../services/userService");
const userRepository = require("../repositories/userRepository");
const {
    ConflictError,
    UnauthorizedError,
    HttpError,
    ValidationError,
} = require("../errors");
class AuthClassController {
    constructor(authSvc, userRepository) {
        this.authSvc = authSvc;
        this.userSvc = userSvc;
        this.userRepository = userRepository;
    }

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
            secure: true,
            sameSite: "strict",
            path: "/auth",
            maxAge: 15 * 24 * 60 * 60 * 1000, // cookie's expiration time
            });
            // res.json({ accessToken, user });
            const userId = user.user_id;
            if (user.roles && user.roles.includes("admin")) {
                return res.redirect(`/management/admin/dashboard`); 
            } 
            if (user.roles && user.roles.includes("student")) {
                const studentCode = user.student_code; 
                if (studentCode) {
                    return res.redirect(`/management/student/profile/${studentCode}`); 
                }
                return res.redirect(`/management/student/profile/${userId}`); 
            } 
            if (user.roles && user.roles.includes("teacher")) {
                return res.redirect(`/management/teacher/profile/${userId}`);
            }
            if (userId) {
                return res.redirect(`/profile/${userId}`);
            }
        
        return res.redirect("/home"); 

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

            res.json({ accessToken });
        } catch (e) {
            throw new UnauthorizedError(e.message);
        }
};


// user change password by themself
    putChangePassword = async(req, res) => {
        try {
            const { oldPassword, newPassword } = req.body;
            const out = await this.authSvc.changePassword({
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

}

module.exports = new AuthClassController(authSvc, userRepository, userSvc);
