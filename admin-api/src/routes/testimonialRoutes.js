const express = require('express');
const router = express.Router();
const {
  getAllTestimonialsAdmin,
  createTestimonial,
  updateTestimonial,
  deleteTestimonial,
} = require('../controllers/testimonialController');
const { requireAuth } = require('../middleware/authMiddleware');
const { validateObjectId } = require('../middleware/validateObjectId');

router.use(requireAuth);

router.get('/', getAllTestimonialsAdmin);
router.post('/', createTestimonial);
router.put('/:id', validateObjectId('id'), updateTestimonial);
router.delete('/:id', validateObjectId('id'), deleteTestimonial);

module.exports = router;
