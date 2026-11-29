const router = require('express').Router();
const userController = require('../controllers/user.controller');
const authenticate = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const {
  progressRules,
  updateProfileRules,
  preferencesRules,
  changePasswordRules,
  deleteAccountRules,
  setLevelRules,
  latestProgressRules,
} = require('../validations/user.validation');

router.get('/me', authenticate, userController.me);
router.patch('/me', authenticate, updateProfileRules, validate, userController.updateProfile);
router.patch('/me/preferences', authenticate, preferencesRules, validate, userController.updatePreferences);
router.patch('/me/level', authenticate, setLevelRules, validate, userController.setLevel);
router.patch('/me/password', authenticate, changePasswordRules, validate, userController.changePassword);
router.delete('/me', authenticate, deleteAccountRules, validate, userController.deleteAccount);
router.post('/progress', authenticate, progressRules, validate, userController.addProgress);
router.get('/progress/latest', authenticate, latestProgressRules, validate, userController.latestProgress);

module.exports = router;
