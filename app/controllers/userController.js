
const userRepository = require("../repositories/eloquent/userRepository");
const userSvc = require("../services/userService");

exports.getLoadingCheck = (req, res) => {
  res.render('shared/loadingCheck', {
        layout: 'layouts/shared',
        title: 'Checking User',
        message: 'You do not login',
        redirectUrl: '/auth/login'
    });
}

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

exports.putForceChangePassword = async (req, res) => {
  try {
    const targetUserId = Number(req.params.id);
    const { newPassword } = req.body;
    const out = await userSvc.forceChangePassword({ targetUserId, newPassword, currentUser: req.user });
    res.json(out);
  } catch (e) {
    res.status(e.status || 400).json({ error: e.message });
  }
};