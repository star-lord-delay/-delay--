'use strict';

const express = require('express');
const controller = require('../controllers/systemController');

const router = express.Router();

router.get('/status', controller.getSystemStatus);
router.get('/operation-logs', controller.getOperationLogs);
router.get('/error-logs', controller.getErrorLogs);

module.exports = router;