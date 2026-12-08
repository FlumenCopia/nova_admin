const { Testimonial } = require('../models');
const { isValidObjectId } = require('../middleware/validateObjectId');

const getPublicTestimonials = async (req, res) => {
  try {
    const items = await Testimonial.find({ isActive: true }).sort({ order: 1 });
    return res.status(200).json({ success: true, data: items });
  } catch (error) {
    console.error('Get public testimonials error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving testimonials.' });
  }
};

const getAllTestimonialsAdmin = async (req, res) => {
  try {
    const items = await Testimonial.find().sort({ order: 1 });
    return res.status(200).json({ success: true, data: items });
  } catch (error) {
    console.error('Get admin testimonials error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving testimonials.' });
  }
};

const createTestimonial = async (req, res) => {
  try {
    const { name, role, location, rating, text, order, isActive } = req.body;

    if (!name || !text) {
      return res.status(400).json({ success: false, message: 'Client name and review text are required.' });
    }

    const newItem = await Testimonial.create({
      name: name.trim(),
      role: (role || 'Client Partner').trim(),
      location: (location || 'Kerala').trim(),
      rating: Math.min(5, Math.max(1, parseInt(rating, 10) || 5)),
      text: text.trim(),
      order: parseInt(order, 10) || 0,
      isActive: isActive !== 'false' && isActive !== false,
    });

    return res.status(201).json({
      success: true,
      message: 'Testimonial created successfully!',
      data: newItem,
    });
  } catch (error) {
    console.error('Create testimonial error:', error);
    return res.status(500).json({ success: false, message: 'Server error creating testimonial.' });
  }
};

const updateTestimonial = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid testimonial ID.' });
    }

    const { name, role, location, rating, text, order, isActive } = req.body;
    const updateData = {};

    if (name !== undefined) updateData.name = name.trim();
    if (role !== undefined) updateData.role = role.trim();
    if (location !== undefined) updateData.location = location.trim();
    if (rating !== undefined) updateData.rating = Math.min(5, Math.max(1, parseInt(rating, 10) || 5));
    if (text !== undefined) updateData.text = text.trim();
    if (order !== undefined) updateData.order = parseInt(order, 10) || 0;
    if (isActive !== undefined) updateData.isActive = isActive !== 'false' && isActive !== false;

    const updated = await Testimonial.findByIdAndUpdate(id, updateData, { new: true });
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Testimonial not found.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Testimonial updated successfully!',
      data: updated,
    });
  } catch (error) {
    console.error('Update testimonial error:', error);
    return res.status(500).json({ success: false, message: 'Server error updating testimonial.' });
  }
};

const deleteTestimonial = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid testimonial ID.' });
    }

    const deleted = await Testimonial.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Testimonial not found.' });
    }

    return res.status(200).json({
      success: true,
      message: 'Testimonial deleted successfully.',
    });
  } catch (error) {
    console.error('Delete testimonial error:', error);
    return res.status(500).json({ success: false, message: 'Server error deleting testimonial.' });
  }
};

module.exports = {
  getPublicTestimonials,
  getAllTestimonialsAdmin,
  createTestimonial,
  updateTestimonial,
  deleteTestimonial,
};
