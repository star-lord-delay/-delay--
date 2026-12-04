const express = require('express');
const controller = require('../controllers/notificationController');
const router = express.Router();

router.get('/', controller.getNotifications);
router.post('/', controller.createNotification);
router.put('/:notificationId', controller.updateNotification);
router.delete('/:notificationId', controller.deleteNotification);
router.post('/:notificationId/read', controller.markAsRead);

module.exports = router;