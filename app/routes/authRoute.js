const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { validateRegister, validateLogin } = require('../middlewares/validators/authValidators');
const protect = require('../middlewares/authMiddleware');

// auth routes
router.get('/register', authController.getRegister);
router.get('/login', authController.getLogin);
router.get('/resetPass', authController.getReset);
router.get('/checkMail', authController.getCheckMail);
router.get('/changePass', authController.getChangePass);

router.get('/user/:id',protect,authController.getUser);
router.get('/user/:userId/roles', authController.getUserRoles);

router.post("/register", validateRegister, authController.postRegister);
router.post("/login",validateLogin, authController.postLogin);
router.post('/refresh', authController.postRefresh); 

///delete account 


module.exports = router;
