const express = require('express');
const router = express.Router();
const listController = require('../controllers/list.controller');
const { requireAuth } = require('../middleware/auth');

router.use(requireAuth);
router.get('/', listController.getUserLists);
router.post('/', listController.upsertListItem);
router.delete('/:mediaType/:mediaId', listController.removeListItem);

module.exports = router;
