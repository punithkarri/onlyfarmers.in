const express = require('express');
const Joi = require('joi');
const db = require('../config/database');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Validation schemas
const createTransportBookingSchema = Joi.object({
  auctionId: Joi.number().integer().positive().required(),
  transportType: Joi.string().valid('truck', 'mini_truck', 'tractor', 'tempo', 'pickup').required(),
  pickupLocation: Joi.string().min(5).max(200).required(),
  deliveryLocation: Joi.string().min(5).max(200).required(),
  scheduledDate: Joi.date().greater('now').optional(),
  notes: Joi.string().max(500).optional()
});

const updateTransportBookingSchema = Joi.object({
  transportType: Joi.string().valid('truck', 'mini_truck', 'tractor', 'tempo', 'pickup').optional(),
  vehicleNumber: Joi.string().optional(),
  driverName: Joi.string().optional(),
  driverPhone: Joi.string().optional(),
  pickupLocation: Joi.string().min(5).max(200).optional(),
  deliveryLocation: Joi.string().min(5).max(200).optional(),
  estimatedCost: Joi.number().positive().optional(),
  actualCost: Joi.number().positive().optional(),
  scheduledDate: Joi.date().optional(),
  status: Joi.string().valid('requested', 'approved', 'assigned', 'in_transit', 'delivered', 'cancelled').optional(),
  notes: Joi.string().max(500).optional()
});

// @desc    Create transport booking
// @route   POST /api/transport/book
// @access  Private
router.post('/book', protect, async (req, res) => {
  try {
    const { error, value } = createTransportBookingSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      });
    }

    const { auctionId, transportType, pickupLocation, deliveryLocation, scheduledDate, notes } = value;

    // Check if auction exists
    const auction = await db('auctions')
      .where('id', auctionId)
      .first();

    if (!auction) {
      return res.status(404).json({
        success: false,
        message: 'Auction not found'
      });
    }

    // Check if user is authorized to book transport for this auction
    if (auction.farmerId !== req.user.id && req.user.role !== 'buyer') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to book transport for this auction'
      });
    }

    // If user is buyer, check if they are the winning bidder
    if (req.user.role === 'buyer') {
      const winningBid = await db('bids')
        .where('auctionId', auctionId)
        .where('bidderId', req.user.id)
        .where('status', 'winning')
        .first();

      if (!winningBid) {
        return res.status(403).json({
          success: false,
          message: 'Only winning bidders can book transport'
        });
      }
    }

    // Check if transport is already booked for this auction
    const existingBooking = await db('transport_bookings')
      .where('auctionId', auctionId)
      .first();

    if (existingBooking) {
      return res.status(400).json({
        success: false,
        message: 'Transport already booked for this auction'
      });
    }

    const [bookingId] = await db('transport_bookings').insert({
      auctionId,
      requesterId: req.user.id,
      transportType,
      pickupLocation,
      deliveryLocation,
      scheduledDate,
      notes,
      status: 'requested'
    });

    const booking = await db('transport_bookings')
      .where('id', bookingId)
      .first();

    // Create notification for admin
    await db('notifications').insert({
      userId: req.user.id, // This will be sent to all admins in a real implementation
      title: 'New Transport Booking Request',
      message: `New transport booking request for auction "${auction.title}"`,
      type: 'transport_update',
      priority: 'medium',
      data: JSON.stringify({ auctionId, bookingId })
    });

    res.status(201).json({
      success: true,
      message: 'Transport booking request submitted successfully',
      data: { booking }
    });
  } catch (error) {
    console.error('Create transport booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error creating transport booking'
    });
  }
});

// @desc    Get transport bookings
// @route   GET /api/transport/bookings
// @access  Private
router.get('/bookings', protect, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let query = db('transport_bookings')
      .select(
        'transport_bookings.*',
        'auctions.title as auctionTitle',
        'auctions.status as auctionStatus',
        'users.firstName as requesterFirstName',
        'users.lastName as requesterLastName'
      )
      .leftJoin('auctions', 'transport_bookings.auctionId', 'auctions.id')
      .leftJoin('users', 'transport_bookings.requesterId', 'users.id');

    // Filter based on user role
    if (req.user.role === 'admin' || req.user.role === 'super_admin') {
      // Admins can see all bookings
    } else {
      // Users can only see their own bookings
      query = query.where('transport_bookings.requesterId', req.user.id);
    }

    if (status) {
      query = query.where('transport_bookings.status', status);
    }

    const totalQuery = query.clone();
    const [{ count }] = await totalQuery.count('* as count');

    const bookings = await query
      .orderBy('transport_bookings.created_at', 'desc')
      .limit(limit)
      .offset(offset);

    res.json({
      success: true,
      data: {
        bookings,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get transport bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching transport bookings'
    });
  }
});

// @desc    Update transport booking
// @route   PUT /api/transport/bookings/:id
// @access  Private (Admin/Booking owner)
router.put('/bookings/:id', protect, async (req, res) => {
  try {
    const booking = await db('transport_bookings')
      .where('id', req.params.id)
      .first();

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Transport booking not found'
      });
    }

    // Check authorization
    if (booking.requesterId !== req.user.id && 
        req.user.role !== 'admin' && 
        req.user.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this booking'
      });
    }

    const { error, value } = updateTransportBookingSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      });
    }

    await db('transport_bookings')
      .where('id', req.params.id)
      .update(value);

    const updatedBooking = await db('transport_bookings')
      .where('id', req.params.id)
      .first();

    // Create notification if status changed
    if (value.status && value.status !== booking.status) {
      await db('notifications').insert({
        userId: booking.requesterId,
        title: 'Transport Status Updated',
        message: `Transport booking status updated to "${value.status.replace('_', ' ')}"`,
        type: 'transport_update',
        priority: 'medium',
        data: JSON.stringify({ bookingId: req.params.id, status: value.status })
      });
    }

    res.json({
      success: true,
      message: 'Transport booking updated successfully',
      data: { booking: updatedBooking }
    });
  } catch (error) {
    console.error('Update transport booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating transport booking'
    });
  }
});

// @desc    Get transport booking details
// @route   GET /api/transport/bookings/:id
// @access  Private
router.get('/bookings/:id', protect, async (req, res) => {
  try {
    const booking = await db('transport_bookings')
      .select(
        'transport_bookings.*',
        'auctions.title as auctionTitle',
        'auctions.status as auctionStatus',
        'auctions.paymentStage',
        'users.firstName as requesterFirstName',
        'users.lastName as requesterLastName',
        'users.phone as requesterPhone'
      )
      .leftJoin('auctions', 'transport_bookings.auctionId', 'auctions.id')
      .leftJoin('users', 'transport_bookings.requesterId', 'users.id')
      .where('transport_bookings.id', req.params.id)
      .first();

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Transport booking not found'
      });
    }

    // Check authorization
    if (booking.requesterId !== req.user.id && 
        req.user.role !== 'admin' && 
        req.user.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this booking'
      });
    }

    res.json({
      success: true,
      data: { booking }
    });
  } catch (error) {
    console.error('Get transport booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching transport booking'
    });
  }
});

// @desc    Cancel transport booking
// @route   PUT /api/transport/bookings/:id/cancel
// @access  Private (Booking owner only)
router.put('/bookings/:id/cancel', protect, async (req, res) => {
  try {
    const booking = await db('transport_bookings')
      .where('id', req.params.id)
      .first();

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Transport booking not found'
      });
    }

    if (booking.requesterId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to cancel this booking'
      });
    }

    if (booking.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Booking is already cancelled'
      });
    }

    if (booking.status === 'delivered') {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel delivered booking'
      });
    }

    await db('transport_bookings')
      .where('id', req.params.id)
      .update({ status: 'cancelled' });

    res.json({
      success: true,
      message: 'Transport booking cancelled successfully'
    });
  } catch (error) {
    console.error('Cancel transport booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error cancelling transport booking'
    });
  }
});

// @desc    Get available transport types
// @route   GET /api/transport/types
// @access  Public
router.get('/types', (req, res) => {
  const transportTypes = [
    { value: 'truck', label: 'Truck', capacity: 'Large', description: 'Heavy-duty truck for large quantities' },
    { value: 'mini_truck', label: 'Mini Truck', capacity: 'Medium', description: 'Medium capacity truck' },
    { value: 'tractor', label: 'Tractor', capacity: 'Medium', description: 'Agricultural tractor with trailer' },
    { value: 'tempo', label: 'Tempo', capacity: 'Small', description: 'Small commercial vehicle' },
    { value: 'pickup', label: 'Pickup Truck', capacity: 'Small', description: 'Light pickup truck' }
  ];

  res.json({
    success: true,
    data: { transportTypes }
  });
});

module.exports = router;
