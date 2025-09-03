const express = require('express');
const bcrypt = require('bcryptjs');
const Joi = require('joi');
const db = require('../config/database');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Validation schemas
const createAdminSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
  firstName: Joi.string().min(2).max(50).required(),
  lastName: Joi.string().min(2).max(50).required(),
  phone: Joi.string().pattern(/^[6-9]\d{9}$/).required()
});

// @desc    Get super admin dashboard
// @route   GET /api/super-admin/dashboard
// @access  Private (Super Admin only)
router.get('/dashboard', protect, authorize('super_admin'), async (req, res) => {
  try {
    const [
      totalUsers,
      totalFarmers,
      totalBuyers,
      totalAdmins,
      totalAuctions,
      activeAuctions,
      completedAuctions,
      totalBids,
      totalPayments,
      totalRevenue,
      pendingApprovals,
      totalTransportBookings
    ] = await Promise.all([
      db('users').count('* as count').where('role', '!=', 'super_admin'),
      db('users').count('* as count').where('role', 'farmer'),
      db('users').count('* as count').where('role', 'buyer'),
      db('users').count('* as count').where('role', 'admin'),
      db('auctions').count('* as count'),
      db('auctions').count('* as count').where('status', 'active'),
      db('auctions').count('* as count').where('status', 'completed'),
      db('bids').count('* as count'),
      db('payments').count('* as count'),
      db('payments').sum('amount as total').where('status', 'completed'),
      db('users').count('* as count').where('role', 'buyer').where('profileApproved', false),
      db('transport_bookings').count('* as count')
    ]);

    // Get monthly revenue trends
    const monthlyRevenue = await db('payments')
      .select(
        db.raw('YEAR(created_at) as year'),
        db.raw('MONTH(created_at) as month'),
        db.raw('SUM(amount) as total')
      )
      .where('status', 'completed')
      .groupBy(db.raw('YEAR(created_at), MONTH(created_at)'))
      .orderBy('year', 'desc')
      .orderBy('month', 'desc')
      .limit(12);

    // Get top performing farmers
    const topFarmers = await db('auctions')
      .select(
        'users.firstName',
        'users.lastName',
        'users.email',
        db.raw('COUNT(auctions.id) as totalAuctions'),
        db.raw('SUM(auctions.currentBid) as totalRevenue')
      )
      .leftJoin('users', 'auctions.farmerId', 'users.id')
      .where('auctions.status', 'completed')
      .groupBy('auctions.farmerId', 'users.firstName', 'users.lastName', 'users.email')
      .orderBy('totalRevenue', 'desc')
      .limit(10);

    // Get recent system activities
    const recentActivities = await db('notifications')
      .select('*')
      .orderBy('created_at', 'desc')
      .limit(10);

    res.json({
      success: true,
      data: {
        overview: {
          totalUsers: totalUsers[0].count,
          totalFarmers: totalFarmers[0].count,
          totalBuyers: totalBuyers[0].count,
          totalAdmins: totalAdmins[0].count,
          totalAuctions: totalAuctions[0].count,
          activeAuctions: activeAuctions[0].count,
          completedAuctions: completedAuctions[0].count,
          totalBids: totalBids[0].count,
          totalPayments: totalPayments[0].count,
          totalRevenue: totalRevenue[0].total || 0,
          pendingApprovals: pendingApprovals[0].count,
          totalTransportBookings: totalTransportBookings[0].count
        },
        analytics: {
          monthlyRevenue,
          topFarmers
        },
        recentActivities
      }
    });
  } catch (error) {
    console.error('Get super admin dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching dashboard data'
    });
  }
});

// @desc    Create new admin
// @route   POST /api/super-admin/admins
// @access  Private (Super Admin only)
router.post('/admins', protect, authorize('super_admin'), async (req, res) => {
  try {
    const { error, value } = createAdminSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      });
    }

    const { email, password, firstName, lastName, phone } = value;

    // Check if admin already exists
    const existingAdmin = await db('users').where('email', email).first();
    if (existingAdmin) {
      return res.status(400).json({
        success: false,
        message: 'Admin with this email already exists'
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create admin
    const [adminId] = await db('users').insert({
      email,
      password: hashedPassword,
      firstName,
      lastName,
      phone,
      role: 'admin',
      isActive: true,
      profileApproved: true
    });

    const admin = await db('users')
      .select('id', 'email', 'firstName', 'lastName', 'phone', 'role', 'isActive', 'created_at')
      .where('id', adminId)
      .first();

    res.status(201).json({
      success: true,
      message: 'Admin created successfully',
      data: { admin }
    });
  } catch (error) {
    console.error('Create admin error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error creating admin'
    });
  }
});

// @desc    Get all admins
// @route   GET /api/super-admin/admins
// @access  Private (Super Admin only)
router.get('/admins', protect, authorize('super_admin'), async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    const admins = await db('users')
      .select('id', 'email', 'firstName', 'lastName', 'phone', 'isActive', 'lastLogin', 'created_at')
      .where('role', 'admin')
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);

    const [{ count }] = await db('users')
      .where('role', 'admin')
      .count('* as count');

    res.json({
      success: true,
      data: {
        admins,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get admins error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching admins'
    });
  }
});

// @desc    Get financial analytics
// @route   GET /api/super-admin/financials
// @access  Private (Super Admin only)
router.get('/financials', protect, authorize('super_admin'), async (req, res) => {
  try {
    const { period = '30' } = req.query; // days
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(period));

    const [
      totalRevenue,
      totalEscrowDeposits,
      totalEscrowWithdrawals,
      platformCommission,
      paymentMethods
    ] = await Promise.all([
      db('payments').sum('amount as total').where('type', 'auction_payment').where('status', 'completed').where('created_at', '>=', startDate),
      db('payments').sum('amount as total').where('type', 'escrow_deposit').where('status', 'completed').where('created_at', '>=', startDate),
      db('payments').sum('amount as total').where('type', 'refund').where('status', 'completed').where('created_at', '>=', startDate),
      db('payments').sum('amount as total').where('type', 'platform_commission').where('status', 'completed').where('created_at', '>=', startDate),
      db('payments')
        .select('method')
        .count('* as count')
        .sum('amount as total')
        .where('created_at', '>=', startDate)
        .groupBy('method')
    ]);

    // Get daily revenue trends
    const dailyRevenue = await db('payments')
      .select(
        db.raw('DATE(created_at) as date'),
        db.raw('SUM(amount) as total'),
        db.raw('COUNT(*) as count')
      )
      .where('type', 'auction_payment')
      .where('status', 'completed')
      .where('created_at', '>=', startDate)
      .groupBy(db.raw('DATE(created_at)'))
      .orderBy('date', 'asc');

    res.json({
      success: true,
      data: {
        summary: {
          totalRevenue: totalRevenue[0].total || 0,
          totalEscrowDeposits: totalEscrowDeposits[0].total || 0,
          totalEscrowWithdrawals: totalEscrowWithdrawals[0].total || 0,
          platformCommission: platformCommission[0].total || 0
        },
        paymentMethods,
        dailyRevenue
      }
    });
  } catch (error) {
    console.error('Get financial analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching financial analytics'
    });
  }
});

// @desc    Get system logs
// @route   GET /api/super-admin/logs
// @access  Private (Super Admin only)
router.get('/logs', protect, authorize('super_admin'), async (req, res) => {
  try {
    const { type, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    let query = db('notifications')
      .select('*')
      .orderBy('created_at', 'desc');

    if (type) {
      query = query.where('type', type);
    }

    const totalQuery = query.clone();
    const [{ count }] = await totalQuery.count('* as count');

    const logs = await query
      .limit(limit)
      .offset(offset);

    res.json({
      success: true,
      data: {
        logs,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(count / limit),
          totalItems: count,
          itemsPerPage: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get system logs error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching system logs'
    });
  }
});

// @desc    Update admin status
// @route   PUT /api/super-admin/admins/:id/status
// @access  Private (Super Admin only)
router.put('/admins/:id/status', protect, authorize('super_admin'), async (req, res) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isActive must be a boolean value'
      });
    }

    const admin = await db('users')
      .where('id', req.params.id)
      .where('role', 'admin')
      .first();

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin not found'
      });
    }

    await db('users')
      .where('id', req.params.id)
      .update({ isActive });

    // Create notification
    await db('notifications').insert({
      userId: req.params.id,
      title: isActive ? 'Account Activated' : 'Account Deactivated',
      message: isActive ? 'Your admin account has been activated.' : 'Your admin account has been deactivated.',
      type: 'system',
      priority: 'high'
    });

    res.json({
      success: true,
      message: `Admin ${isActive ? 'activated' : 'deactivated'} successfully`
    });
  } catch (error) {
    console.error('Update admin status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating admin status'
    });
  }
});

// @desc    Get user analytics
// @route   GET /api/super-admin/users/analytics
// @access  Private (Super Admin only)
router.get('/users/analytics', protect, authorize('super_admin'), async (req, res) => {
  try {
    const [
      userGrowth,
      userActivity,
      topBuyers,
      topFarmers
    ] = await Promise.all([
      // User growth by month
      db('users')
        .select(
          db.raw('YEAR(created_at) as year'),
          db.raw('MONTH(created_at) as month'),
          db.raw('COUNT(*) as count'),
          db.raw('role')
        )
        .where('role', '!=', 'super_admin')
        .groupBy(db.raw('YEAR(created_at), MONTH(created_at), role'))
        .orderBy('year', 'desc')
        .orderBy('month', 'desc')
        .limit(24),
      
      // User activity (last login)
      db('users')
        .select('role')
        .count('* as count')
        .where('lastLogin', '>=', db.raw('DATE_SUB(NOW(), INTERVAL 30 DAY)'))
        .groupBy('role'),
      
      // Top buyers by bid amount
      db('bids')
        .select(
          'users.firstName',
          'users.lastName',
          'users.email',
          db.raw('COUNT(bids.id) as totalBids'),
          db.raw('SUM(bids.amount) as totalBidAmount')
        )
        .leftJoin('users', 'bids.bidderId', 'users.id')
        .groupBy('bids.bidderId', 'users.firstName', 'users.lastName', 'users.email')
        .orderBy('totalBidAmount', 'desc')
        .limit(10),
      
      // Top farmers by auction revenue
      db('auctions')
        .select(
          'users.firstName',
          'users.lastName',
          'users.email',
          db.raw('COUNT(auctions.id) as totalAuctions'),
          db.raw('SUM(auctions.currentBid) as totalRevenue')
        )
        .leftJoin('users', 'auctions.farmerId', 'users.id')
        .where('auctions.status', 'completed')
        .groupBy('auctions.farmerId', 'users.firstName', 'users.lastName', 'users.email')
        .orderBy('totalRevenue', 'desc')
        .limit(10)
    ]);

    res.json({
      success: true,
      data: {
        userGrowth,
        userActivity,
        topBuyers,
        topFarmers
      }
    });
  } catch (error) {
    console.error('Get user analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching user analytics'
    });
  }
});

module.exports = router;
