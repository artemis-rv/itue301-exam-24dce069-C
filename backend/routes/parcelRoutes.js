const express = require('express');
const authGuard = require('../middleware/authGuard');
const authorize = require('../middleware/authorize');
const validateParcel = require('../middleware/validateParcel');
const {
  bookParcel,
  getMyParcels,
  getAllParcels,
  cancelParcel,
  updateStatus,
} = require('../controllers/parcelController');

const router = express.Router();

// Every parcel route needs a valid token
router.use(authGuard);

router.post('/', authorize('customer'), validateParcel, bookParcel);
router.get('/my', authorize('customer'), getMyParcels);
router.get('/', authorize('agent', 'admin'), getAllParcels);
router.patch('/:id/cancel', cancelParcel); // ownership is checked inside the controller
router.patch('/:id/status', authorize('agent', 'admin'), updateStatus);

module.exports = router;
