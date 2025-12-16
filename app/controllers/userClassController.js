const userRepository = require("../repositories/userRepository");
const userSvc = require("../services/userService");
const {
    NotFoundError,
} = require("../errors");
class UserClassController {
    constructor(userRepository, userSvc) {
        this.userRepository = userRepository;
        this.userSvc = userSvc;

        this.getUser = this.getUser.bind(this);
        this.getUserRoles = this.getUserRoles.bind(this);
        this.putForceChangePassword = this.putForceChangePassword.bind(this);
    }
    getUser = async(req, res) => {
        try {
        const userId = req.params.id;
        const user = await this.userRepository.findById(userId);

        if (!user) {
            throw new NotFoundError("User not found");
        }

        return res.status(200).json({
            message: "Success",
            data: user,
        });
        } catch (error) {
            const status = error.status || 500; 
            if (status < 500) {
                return res.status(status).json({ error: error.message });
            }
            console.error(error); 
            return res.status(500).json({ error: "An internal server error occurred" });        }
    }
    getUserRoles = async(req, res) => {
        try {
            const userId = req.params.userId;
            const roles = await this.userRepository.getUserRoles(userId);

        return res.json({ roles });
        } catch (error) {
            const status = error.status || 500; 
            if (status < 500) {
                return res.status(status).json({ error: error.message });
            }

            console.error(error);
            return res.status(500).json({ error: "Failed to retrieve user roles (Internal Error)" });
        }
    }

    putForceChangePassword = async(req, res) => {
        try {
            const targetUserId = Number(req.params.id);
            const { newPassword } = req.body;
            const out = await this.userSvc.forceChangePassword({
                targetUserId,
                newPassword,
                currentUser: req.user,
            });
            res.json(out);
        } catch (e) {
            const status = error.status || 400; 
            res.status(status).json({ error: error.message });          
        }
    }
}
module.exports =  new UserClassController(userRepository, userSvc);