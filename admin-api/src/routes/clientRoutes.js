const express = require('express');
const router = express.Router();
const {
  getAllClientsAdmin,
  createClientLogo,
  updateClientLogo,
  deleteClientLogo,
} = require('../controllers/clientController');
const { requireAuth } = require('../middleware/authMiddleware');
const { uploadSingle, processClientLogoImage } = require('../middleware/uploadMiddleware');
const { validateObjectId } = require('../middleware/validateObjectId');

router.use(requireAuth);

router.get('/', getAllClientsAdmin);
router.post('/', uploadSingle, processClientLogoImage, createClientLogo);
router.put('/:id', validateObjectId('id'), updateClientLogo);
router.patch('/:id', validateObjectId('id'), updateClientLogo);
router.delete('/:id', validateObjectId('id'), deleteClientLogo);

module.exports = router;
