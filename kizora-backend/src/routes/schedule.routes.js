const express = require('express');
const router = express.Router();
const { getWeeklySchedule } = require('../controllers/schedule.controller');

router.get('/', getWeeklySchedule);

module.exports = router;
