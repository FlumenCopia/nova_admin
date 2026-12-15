const { ClientLogo } = require('../models');
const { isValidObjectId } = require('../middleware/validateObjectId');
const { deleteMediaByUrl } = require('../utils/mediaStorage');

const getPublicClients = async (req, res) => {
  try {
    const clients = await ClientLogo.find({ isActive: true }).sort({ isFeatured: -1, order: 1, createdAt: 1 });
    return res.status(200).json({ success: true, data: clients });
  } catch (error) {
    console.error('Get public clients error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving client logos.' });
  }
};

const getAllClientsAdmin = async (req, res) => {
  try {
    const clients = await ClientLogo.find().sort({ isFeatured: -1, order: 1, createdAt: -1 });
    return res.status(200).json({ success: true, data: clients });
  } catch (error) {
    console.error('Get admin clients error:', error);
    return res.status(500).json({ success: false, message: 'Server error retrieving client logos.' });
  }
};

const createClientLogo = async (req, res) => {
  try {
    const { name, order, isActive, isFeatured } = req.body;

    let logoUrl = req.processedImageUrl || req.body.logoUrl || req.body.url;
    if (!logoUrl) {
      return res.status(400).json({ success: false, message: 'Logo image is required.' });
    }

    const newLogo = await ClientLogo.create({
      name: name || 'Brand Partner',
      logoUrl,
      order: parseInt(order, 10) || 0,
      isActive: isActive !== 'false' && isActive !== false,
      isFeatured: isFeatured === 'true' || isFeatured === true,
    });

    return res.status(201).json({
      success: true,
      message: 'Client logo added successfully!',
      data: newLogo,
    });
  } catch (error) {
    console.error('Create client logo error:', error);
    return res.status(500).json({ success: false, message: 'Failed to add client logo.' });
  }
};

const updateClientLogo = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid identifier format. Must be a 24-character hexadecimal ObjectId.' });
    }

    const existing = await ClientLogo.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Client logo not found.' });
    }

    const { name, order, isActive, isFeatured } = req.body;
    const updateData = {};
    if (name !== undefined) updateData.name = String(name).trim() || existing.name;
    if (order !== undefined) updateData.order = parseInt(order, 10) || 0;
    if (isActive !== undefined) updateData.isActive = isActive === true || isActive === 'true';
    if (isFeatured !== undefined) updateData.isFeatured = isFeatured === true || isFeatured === 'true';

    const updated = await ClientLogo.findByIdAndUpdate(id, updateData, { new: true });

    return res.status(200).json({
      success: true,
      message: 'Client logo updated successfully.',
      data: updated,
    });
  } catch (error) {
    console.error('Update client logo error:', error.message || error);
    return res.status(500).json({ success: false, message: 'Failed to update client logo.' });
  }
};

const deleteClientLogo = async (req, res) => {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid identifier format. Must be a 24-character hexadecimal ObjectId.' });
    }

    const existing = await ClientLogo.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Client logo not found.' });
    }

    if (existing.logoUrl && existing.logoUrl.startsWith('/uploads/clients/')) {
      await deleteMediaByUrl(existing.logoUrl);
    }

    await ClientLogo.findByIdAndDelete(id);

    return res.status(200).json({ success: true, message: 'Client logo deleted successfully.' });
  } catch (error) {
    console.error('Delete client logo error:', error.message || error);
    return res.status(500).json({ success: false, message: 'Failed to delete client logo.' });
  }
};

module.exports = {
  getPublicClients,
  getAllClientsAdmin,
  createClientLogo,
  updateClientLogo,
  deleteClientLogo,
};
