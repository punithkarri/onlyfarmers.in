const express = require('express');
const db = require('../config/database');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// @desc    Get dashboard statistics
// @route   GET /api/admin/dashboard
// @access  Private (Admin/Super Admin)
router.get('/dashboard', protect, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const [
      totalAuctions,
      activeAuctions,
      completedAuctions,
      totalBids,
      totalUsers,
      pendingApprovals,
      totalTransportBookings,
      pendingTransportBookings
    ] = await Promise.all([
      db('auctions').count('* as count'),
      db('auctions').count('* as count').where('status', 'active'),
      db('auctions').count('* as count').where('status', 'completed'),
      db('bids').count('* as count'),
      db('users').count('* as count').where('role', '!=', 'super_admin'),
      db('users').count('* as count').where('role', 'buyer').where('profileApproved', false),
      db('transport_bookings').count('* as count'),
      db('transport_bookings').count('* as count').where('status', 'requested')
    ]);

    // Get recent activities
    const recentAuctions = await db('auctions')
      .select(
        'auctions.*',
        'users.firstName as farmerFirstName',
        'users.lastName as farmerLastName'
      )
      .leftJoin('users', 'auctions.farmerId', 'users.id')
      .orderBy('auctions.created_at', 'desc')
      .limit(5);

    const recentBids = await db('bids')
      .select(
        'bids.*',
        'auctions.title as auctionTitle',
        'users.firstName as bidderFirstName',
        'users.lastName as bidderLastName'
      )
      .leftJoin('auctions', 'bids.auctionId', 'auctions.id')
      .leftJoin('users', 'bids.bidderId', 'users.id')
      .orderBy('bids.created_at', 'desc')
      .limit(5);

    res.json({
      success: true,
      data: {
        statistics: {
          totalAuctions: totalAuctions[0].count,
          activeAuctions: activeAuctions[0].count,
          completedAuctions: completedAuctions[0].count,
          totalBids: totalBids[0].count,
          totalUsers: totalUsers[0].count,
          pendingApprovals: pendingApprovals[0].count,
          totalTransportBookings: totalTransportBookings[0].count,
          pendingTransportBookings: pendingTransportBookings[0].count
        },
        recentActivities: {
          auctions: recentAuctions,
          bids: recentBids
        }
      }
    });
  } catch (error) {
    console.error('Get admin dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching dashboard data'
    });
  }
});

// @desc    Get pending buyer approvals
// @route   GET /api/admin/pending-approvals
// @access  Private (Admin/Super Admin)
router.get('/pending-approvals', protect, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const users = await db('users')
      .select('id', 'email', 'firstName', 'lastName', 'phone', 'address', 'city', 'state', 'pincode', 'bio', 'verificationDocuments', 'created_at')
      .where('role', 'buyer')
      .where('profileApproved', false)
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);

    const [{ count }] = await db('users')
      .where('role', 'buyer')
      .where('profileApproved', false)
      .count('* as count');

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get pending approvals error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching pending approvals'
    });
  }
});

// @desc    Get all auctions for admin monitoring
// @route   GET /api/admin/auctions
// @access  Private (Admin/Super Admin)
router.get('/auctions', protect, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let query = db('auctions')
      .select(
        'auctions.*',
        'users.firstName as farmerFirstName',
        'users.lastName as farmerLastName',
        'users.phone as farmerPhone'
      )
      .leftJoin('users', 'auctions.farmerId', 'users.id');

    if (status) {
      query = query.where('auctions.status', status);
    }

    const totalQuery = query.clone();
    const [{ count }] = await totalQuery.count('* as count');

    const auctions = await query
      .orderBy('auctions.created_at', 'desc')
      .limit(limit)
      .offset(offset);

    res.json({
      success: true,
      data: {
        auctions,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get admin auctions error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching auctions'
    });
  }
});

// @desc    Get all transport bookings for admin
// @route   GET /api/admin/transport-bookings
// @access  Private (Admin/Super Admin)
router.get('/transport-bookings', protect, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let query = db('transport_bookings')
      .select(
        'transport_bookings.*',
        'auctions.title as auctionTitle',
        'users.firstName as requesterFirstName',
        'users.lastName as requesterLastName',
        'users.phone as requesterPhone'
      )
      .leftJoin('auctions', 'transport_bookings.auctionId', 'auctions.id')
      .leftJoin('users', 'transport_bookings.requesterId', 'users.id');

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
    console.error('Get admin transport bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching transport bookings'
    });
  }
});

// @desc    Get payment analytics
// @route   GET /api/admin/payments/analytics
// @access  Private (Admin/Super Admin)
router.get('/payments/analytics', protect, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const { period = '30' } = req.query; // days
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(period));

    const [
      totalPayments,
      completedPayments,
      pendingPayments,
      totalAmount,
      completedAmount
    ] = await Promise.all([
      db('payments').count('* as count').where('created_at', '>=', startDate),
      db('payments').count('* as count').where('status', 'completed').where('created_at', '>=', startDate),
      db('payments').count('* as count').where('status', 'pending').where('created_at', '>=', startDate),
      db('payments').sum('amount as total').where('created_at', '>=', startDate),
      db('payments').sum('amount as total').where('status', 'completed').where('created_at', '>=', startDate)
    ]);

    // Get payment trends by day
    const paymentTrends = await db('payments')
      .select(
        db.raw('DATE(created_at) as date'),
        db.raw('COUNT(*) as count'),
        db.raw('SUM(amount) as total')
      )
      .where('created_at', '>=', startDate)
      .groupBy(db.raw('DATE(created_at)'))
      .orderBy('date', 'asc');

    res.json({
      success: true,
      data: {
        summary: {
          totalPayments: totalPayments[0].count,
          completedPayments: completedPayments[0].count,
          pendingPayments: pendingPayments[0].count,
          totalAmount: totalAmount[0].total || 0,
          completedAmount: completedAmount[0].total || 0
        },
        trends: paymentTrends
      }
    });
  } catch (error) {
    console.error('Get payment analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching payment analytics'
    });
  }
});

// @desc    Get system notifications
// @route   GET /api/admin/notifications
// @access  Private (Admin/Super Admin)
router.get('/notifications', protect, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;

    const notifications = await db('notifications')
      .select('*')
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);

    const [{ count }] = await db('notifications').count('* as count');

    res.json({
      success: true,
      data: {
        notifications,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get admin notifications error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching notifications'
    });
  }
});

module.exports = router;
