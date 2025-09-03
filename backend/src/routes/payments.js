const express = require('express');
const Joi = require('joi');
const db = require('../config/database');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Validation schemas
const depositEscrowSchema = Joi.object({
  amount: Joi.number().positive().required(),
  method: Joi.string().valid('bank_transfer', 'upi', 'card', 'wallet').required()
});

// @desc    Deposit money to escrow account
// @route   POST /api/payments/escrow/deposit
// @access  Private (Buyers only)
router.post('/escrow/deposit', protect, authorize('buyer'), async (req, res) => {
  try {
    const { error, value } = depositEscrowSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      });
    }

    const { amount, method } = value;

    // Simulate payment processing
    const transactionId = `TXN_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Start transaction
    const trx = await db.transaction();

    try {
      // Create payment record
      const [paymentId] = await trx('payments').insert({
        buyerId: req.user.id,
        amount,
        type: 'escrow_deposit',
        status: 'completed',
        method,
        transactionId,
        paymentGatewayResponse: JSON.stringify({ status: 'success', transactionId }),
        processedAt: new Date()
      });

      // Update user escrow balance
      await trx('users')
        .where('id', req.user.id)
        .increment('escrowBalance', amount);

      await trx.commit();

      // Get updated user balance
      const user = await db('users')
        .select('escrowBalance')
        .where('id', req.user.id)
        .first();

      res.json({
        success: true,
        message: 'Money deposited to escrow account successfully',
        data: {
          paymentId,
          transactionId,
          newBalance: user.escrowBalance
        }
      });
    } catch (error) {
      await trx.rollback();
      throw error;
    }
  } catch (error) {
    console.error('Escrow deposit error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error processing escrow deposit'
    });
  }
});

// @desc    Process auction payment
// @route   POST /api/payments/auction/:auctionId
// @access  Private (Buyers only)
router.post('/auction/:auctionId', protect, authorize('buyer'), async (req, res) => {
  try {
    const auction = await db('auctions')
      .where('id', req.params.auctionId)
      .first();

    if (!auction) {
      return res.status(404).json({
        success: false,
        message: 'Auction not found'
      });
    }

    if (auction.status !== 'completed') {
      return res.status(400).json({
        success: false,
        message: 'Auction is not completed'
      });
    }

    if (!auction.winningBidId) {
      return res.status(400).json({
        success: false,
        message: 'No winning bid found for this auction'
      });
    }

    // Check if user is the winning bidder
    const winningBid = await db('bids')
      .where('id', auction.winningBidId)
      .first();

    if (winningBid.bidderId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You are not the winning bidder for this auction'
      });
    }

    // Check if payment already exists
    const existingPayment = await db('payments')
      .where('auctionId', req.params.auctionId)
      .where('type', 'auction_payment')
      .first();

    if (existingPayment) {
      return res.status(400).json({
        success: false,
        message: 'Payment already processed for this auction'
      });
    }

    const amount = winningBid.amount;
    const transactionId = `TXN_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Start transaction
    const trx = await db.transaction();

    try {
      // Create payment record
      const [paymentId] = await trx('payments').insert({
        auctionId: req.params.auctionId,
        buyerId: req.user.id,
        farmerId: auction.farmerId,
        amount,
        type: 'auction_payment',
        status: 'completed',
        method: 'escrow',
        transactionId,
        paymentGatewayResponse: JSON.stringify({ status: 'success', transactionId }),
        processedAt: new Date()
      });

      // Deduct from buyer's escrow balance
      await trx('users')
        .where('id', req.user.id)
        .decrement('escrowBalance', amount);

      // Add to farmer's escrow balance (or process payment to farmer)
      await trx('users')
        .where('id', auction.farmerId)
        .increment('escrowBalance', amount);

      // Update auction payment stage
      await trx('auctions')
        .where('id', req.params.auctionId)
        .update({ paymentStage: 'harvesting' });

      await trx.commit();

      // Create notifications
      await Promise.all([
        db('notifications').insert({
          userId: req.user.id,
          title: 'Payment Processed',
          message: `Payment of ₹${amount} processed successfully for auction "${auction.title}"`,
          type: 'payment_status',
          priority: 'high',
          data: JSON.stringify({ auctionId: req.params.auctionId, paymentId })
        }),
        db('notifications').insert({
          userId: auction.farmerId,
          title: 'Payment Received',
          message: `Payment of ₹${amount} received for auction "${auction.title}". You can now proceed with harvesting.`,
          type: 'payment_status',
          priority: 'high',
          data: JSON.stringify({ auctionId: req.params.auctionId, paymentId })
        })
      ]);

      res.json({
        success: true,
        message: 'Auction payment processed successfully',
        data: {
          paymentId,
          transactionId,
          amount,
          nextStage: 'harvesting'
        }
      });
    } catch (error) {
      await trx.rollback();
      throw error;
    }
  } catch (error) {
    console.error('Auction payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error processing auction payment'
    });
  }
});

// @desc    Update payment stage
// @route   PUT /api/payments/auction/:auctionId/stage
// @access  Private (Admin/Farmer)
router.put('/auction/:auctionId/stage', protect, authorize('admin', 'farmer', 'super_admin'), async (req, res) => {
  try {
    const { stage } = req.body;
    const validStages = ['bidding', 'harvesting', 'loading', 'billing', 'in_transit', 'delivery'];

    if (!validStages.includes(stage)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment stage'
      });
    }

    const auction = await db('auctions')
      .where('id', req.params.auctionId)
      .first();

    if (!auction) {
      return res.status(404).json({
        success: false,
        message: 'Auction not found'
      });
    }

    // Check if user is authorized to update this auction
    if (auction.farmerId !== req.user.id && 
        req.user.role !== 'admin' && 
        req.user.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this auction'
      });
    }

    await db('auctions')
      .where('id', req.params.auctionId)
      .update({ paymentStage: stage });

    // Get winning bidder for notification
    const winningBid = await db('bids')
      .where('id', auction.winningBidId)
      .first();

    if (winningBid) {
      await db('notifications').insert({
        userId: winningBid.bidderId,
        title: 'Payment Stage Updated',
        message: `Payment stage updated to "${stage.replace('_', ' ')}" for auction "${auction.title}"`,
        type: 'payment_status',
        priority: 'medium',
        data: JSON.stringify({ auctionId: req.params.auctionId, stage })
      });
    }

    // Emit real-time update
    const io = req.app.get('io');
    io.to(`auction-${req.params.auctionId}`).emit('payment-stage-update', {
      auctionId: req.params.auctionId,
      stage
    });

    res.json({
      success: true,
      message: 'Payment stage updated successfully',
      data: { stage }
    });
  } catch (error) {
    console.error('Update payment stage error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating payment stage'
    });
  }
});

// @desc    Get payment history
// @route   GET /api/payments/history
// @access  Private
router.get('/history', protect, async (req, res) => {
  try {
    const { type, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let query = db('payments')
      .select(
        'payments.*',
        'auctions.title as auctionTitle'
      )
      .leftJoin('auctions', 'payments.auctionId', 'auctions.id')
      .where(function() {
        this.where('payments.buyerId', req.user.id)
            .orWhere('payments.farmerId', req.user.id);
      });

    if (type) {
      query = query.where('payments.type', type);
    }

    const totalQuery = query.clone();
    const [{ count }] = await totalQuery.count('* as count');

    const payments = await query
      .orderBy('payments.created_at', 'desc')
      .limit(limit)
      .offset(offset);

    res.json({
      success: true,
      data: {
        payments,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get payment history error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching payment history'
    });
  }
});

// @desc    Get escrow balance
// @route   GET /api/payments/escrow/balance
// @access  Private
router.get('/escrow/balance', protect, async (req, res) => {
  try {
    const user = await db('users')
      .select('escrowBalance')
      .where('id', req.user.id)
      .first();

    res.json({
      success: true,
      data: {
        escrowBalance: user.escrowBalance
      }
    });
  } catch (error) {
    console.error('Get escrow balance error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching escrow balance'
    });
  }
});

module.exports = router;
