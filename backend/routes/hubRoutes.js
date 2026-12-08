const express = require('express');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const { getHubs, toggleHub } = require('../controllers/hubController');

const router = express.Router();

router.get('/', getHubs);
router.patch('/:id', authGuard, authorize('agent', 'admin'), toggleHub);

module.exports = router;
