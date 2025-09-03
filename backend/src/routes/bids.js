const express = require('express');
const Joi = require('joi');
const db = require('../config/database');
const { protect, authorize, requireApprovedProfile, requireEscrowBalance } = require('../middleware/auth');

const router = express.Router();

// Validation schemas
const createBidSchema = Joi.object({
  auctionId: Joi.number().integer().positive().required(),
  amount: Joi.number().positive().required(),
  quantity: Joi.number().positive().required(),
  notes: Joi.string().max(500).optional()
});

// @desc    Create new bid
// @route   POST /api/bids
// @access  Private (Buyers only)
router.post('/', protect, authorize('buyer'), requireApprovedProfile, requireEscrowBalance, async (req, res) => {
  try {
    // Validate input
    const { error, value } = createBidSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      });
    }

    const { auctionId, amount, quantity, notes } = value;

    // Check if auction exists and is active
    const auction = await db('auctions')
      .where('id', auctionId)
      .first();

    if (!auction) {
      return res.status(404).json({
        success: false,
        message: 'Auction not found'
      });
    }

    if (auction.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Auction is not active'
      });
    }

    // Check if auction has ended
    if (new Date() > new Date(auction.endTime)) {
      return res.status(400).json({
        success: false,
        message: 'Auction has ended'
      });
    }

    // Check if user is not the farmer
    if (auction.farmerId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Farmers cannot bid on their own auctions'
      });
    }

    // Check if bid amount is higher than current bid
    if (amount <= auction.currentBid) {
      return res.status(400).json({
        success: false,
        message: `Bid amount must be higher than current bid of ₹${auction.currentBid}`
      });
    }

    // Check if quantity is available
    if (quantity > auction.quantity) {
      return res.status(400).json({
        success: false,
        message: `Requested quantity (${quantity}) exceeds available quantity (${auction.quantity})`
      });
    }

    // Check if user has sufficient escrow balance
    const user = await db('users')
      .select('escrowBalance')
      .where('id', req.user.id)
      .first();

    if (user.escrowBalance < amount) {
      return res.status(400).json({
        success: false,
        message: 'Insufficient escrow balance for this bid'
      });
    }

    // Start transaction
    const trx = await db.transaction();

    try {
      // Create bid
      const [bidId] = await trx('bids').insert({
        auctionId,
        bidderId: req.user.id,
        amount,
        quantity,
        notes,
        status: 'active'
      });

      // Update auction current bid
      await trx('auctions')
        .where('id', auctionId)
        .update({ currentBid: amount });

      // Mark previous bids as outbid
      await trx('bids')
        .where('auctionId', auctionId)
        .where('bidderId', '!=', req.user.id)
        .where('status', 'active')
        .update({ status: 'outbid' });

      // Commit transaction
      await trx.commit();

      // Get created bid with user details
      const bid = await db('bids')
        .select(
          'bids.*',
          'users.firstName as bidderFirstName',
          'users.lastName as bidderLastName'
        )
        .leftJoin('users', 'bids.bidderId', 'users.id')
        .where('bids.id', bidId)
        .first();

      // Emit real-time bid update
      const io = req.app.get('io');
      io.to(`auction-${auctionId}`).emit('new-bid', {
        bid,
        auctionId,
        currentBid: amount
      });

      // Create notifications for other bidders
      const outbidUsers = await db('bids')
        .select('bidderId')
        .where('auctionId', auctionId)
        .where('bidderId', '!=', req.user.id)
        .where('status', 'outbid')
        .distinct();

      for (const user of outbidUsers) {
        await db('notifications').insert({
          userId: user.bidderId,
          title: 'You have been outbid',
          message: `Your bid on "${auction.title}" has been outbid. Current bid: ₹${amount}`,
          type: 'bid_update',
          priority: 'medium',
          data: JSON.stringify({ auctionId, bidId })
        });
      }

      res.status(201).json({
        success: true,
        message: 'Bid placed successfully',
        data: { bid }
      });
    } catch (error) {
      await trx.rollback();
      throw error;
    }
  } catch (error) {
    console.error('Create bid error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error placing bid'
    });
  }
});

// @desc    Get bids for an auction
// @route   GET /api/bids/auction/:auctionId
// @access  Public
router.get('/auction/:auctionId', async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const bids = await db('bids')
      .select(
        'bids.*',
        'users.firstName as bidderFirstName',
        'users.lastName as bidderLastName'
      )
      .leftJoin('users', 'bids.bidderId', 'users.id')
      .where('bids.auctionId', req.params.auctionId)
      .orderBy('bids.amount', 'desc')
      .limit(limit)
      .offset(offset);

    const [{ count }] = await db('bids')
      .where('auctionId', req.params.auctionId)
      .count('* as count');

    res.json({
      success: true,
      data: {
        bids,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get auction bids error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching auction bids'
    });
  }
});

// @desc    Get user's bids
// @route   GET /api/bids/my-bids
// @access  Private
router.get('/my-bids', protect, async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let query = db('bids')
      .select(
        'bids.*',
        'auctions.title as auctionTitle',
        'auctions.status as auctionStatus',
        'auctions.endTime as auctionEndTime',
        'auctions.category as auctionCategory',
        'auctions.subcategory as auctionSubcategory',
        'users.firstName as farmerFirstName',
        'users.lastName as farmerLastName'
      )
      .leftJoin('auctions', 'bids.auctionId', 'auctions.id')
      .leftJoin('users', 'auctions.farmerId', 'users.id')
      .where('bids.bidderId', req.user.id);

    if (status) {
      query = query.where('bids.status', status);
    }

    const totalQuery = query.clone();
    const [{ count }] = await totalQuery.count('* as count');

    const bids = await query
      .orderBy('bids.created_at', 'desc')
      .limit(limit)
      .offset(offset);

    res.json({
      success: true,
      data: {
        bids,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get user bids error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching user bids'
    });
  }
});

// @desc    Cancel bid
// @route   PUT /api/bids/:id/cancel
// @access  Private (Bid owner only)
router.put('/:id/cancel', protect, async (req, res) => {
  try {
    const bid = await db('bids')
      .where('id', req.params.id)
      .first();

    if (!bid) {
      return res.status(404).json({
        success: false,
        message: 'Bid not found'
      });
    }

    if (bid.bidderId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to cancel this bid'
      });
    }

    if (bid.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Can only cancel active bids'
      });
    }

    // Check if auction is still active
    const auction = await db('auctions')
      .where('id', bid.auctionId)
      .first();

    if (auction.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel bid on inactive auction'
      });
    }

    // Start transaction
    const trx = await db.transaction();

    try {
      // Cancel the bid
      await trx('bids')
        .where('id', req.params.id)
        .update({ status: 'cancelled' });

      // If this was the highest bid, update auction current bid
      if (bid.amount === auction.currentBid) {
        // Get the next highest bid
        const nextHighestBid = await trx('bids')
          .where('auctionId', bid.auctionId)
          .where('status', 'active')
          .orderBy('amount', 'desc')
          .first();

        if (nextHighestBid) {
          await trx('auctions')
            .where('id', bid.auctionId)
            .update({ currentBid: nextHighestBid.amount });
        } else {
          await trx('auctions')
            .where('id', bid.auctionId)
            .update({ currentBid: auction.startingPrice });
        }
      }

      await trx.commit();

      // Emit bid cancellation
      const io = req.app.get('io');
      io.to(`auction-${bid.auctionId}`).emit('bid-cancelled', {
        bidId: req.params.id,
        auctionId: bid.auctionId
      });

      res.json({
        success: true,
        message: 'Bid cancelled successfully'
      });
    } catch (error) {
      await trx.rollback();
      throw error;
    }
  } catch (error) {
    console.error('Cancel bid error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error cancelling bid'
    });
  }
});

// @desc    Get bid details
// @route   GET /api/bids/:id
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const bid = await db('bids')
      .select(
        'bids.*',
        'auctions.title as auctionTitle',
        'auctions.status as auctionStatus',
        'auctions.endTime as auctionEndTime',
        'users.firstName as bidderFirstName',
        'users.lastName as bidderLastName'
      )
      .leftJoin('auctions', 'bids.auctionId', 'auctions.id')
      .leftJoin('users', 'bids.bidderId', 'users.id')
      .where('bids.id', req.params.id)
      .first();

    if (!bid) {
      return res.status(404).json({
        success: false,
        message: 'Bid not found'
      });
    }

    // Check if user can view this bid
    if (bid.bidderId !== req.user.id && 
        req.user.role !== 'admin' && 
        req.user.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this bid'
      });
    }

    res.json({
      success: true,
      data: { bid }
    });
  } catch (error) {
    console.error('Get bid error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching bid'
    });
  }
});

module.exports = router;
