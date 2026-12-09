const express = require('express');
const controller = require('../controllers/busController');
const router = express.Router();

router.get('/schedules', controller.getBusSchedules);
router.post('/schedules/reset', controller.resetBusSchedules);
router.post('/schedules', controller.addBusSchedule);
router.get('/schedules/:busId', controller.getBusSchedule);
router.put('/schedules/:busId', controller.updateBusSchedule);
router.delete('/schedules/:busId', controller.deleteBusSchedule);

module.exports = router;
