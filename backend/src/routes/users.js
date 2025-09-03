const express = require('express');
const db = require('../config/database');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// @desc    Get all users (Admin only)
// @route   GET /api/users
// @access  Private (Admin/Super Admin)
router.get('/', protect, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const { role, profileApproved, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let query = db('users')
      .select('id', 'email', 'firstName', 'lastName', 'phone', 'role', 'isActive', 'profileApproved', 'escrowBalance', 'created_at', 'lastLogin')
      .where('role', '!=', 'super_admin'); // Don't show super admins

    if (role) {
      query = query.where('role', role);
    }
    if (profileApproved !== undefined) {
      query = query.where('profileApproved', profileApproved === 'true');
    }

    const totalQuery = query.clone();
    const [{ count }] = await totalQuery.count('* as count');

    const users = await query
      .orderBy('created_at', 'desc')
      .limit(limit)
      .offset(offset);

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
    console.error('Get users error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching users'
    });
  }
});

// @desc    Get user by ID
// @route   GET /api/users/:id
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const user = await db('users')
      .select('id', 'email', 'firstName', 'lastName', 'phone', 'role', 'isActive', 'profileApproved', 'escrowBalance', 'profileImage', 'address', 'city', 'state', 'pincode', 'bio', 'created_at', 'lastLogin')
      .where('id', req.params.id)
      .first();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Check if user can view this profile
    if (user.id !== req.user.id && 
        req.user.role !== 'admin' && 
        req.user.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this profile'
      });
    }

    res.json({
      success: true,
      data: { user }
    });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching user'
    });
  }
});

// @desc    Update user status
// @route   PUT /api/users/:id/status
// @access  Private (Admin/Super Admin)
router.put('/:id/status', protect, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        success: false,
        message: 'isActive must be a boolean value'
      });
    }

    const user = await db('users')
      .where('id', req.params.id)
      .first();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    // Prevent deactivating super admin
    if (user.role === 'super_admin' && !isActive) {
      return res.status(400).json({
        success: false,
        message: 'Cannot deactivate super admin account'
      });
    }

    await db('users')
      .where('id', req.params.id)
      .update({ isActive });

    // Create notification
    await db('notifications').insert({
      userId: req.params.id,
      title: isActive ? 'Account Activated' : 'Account Deactivated',
      message: isActive ? 'Your account has been activated by admin.' : 'Your account has been deactivated by admin.',
      type: 'system',
      priority: 'high'
    });

    res.json({
      success: true,
      message: `User ${isActive ? 'activated' : 'deactivated'} successfully`
    });
  } catch (error) {
    console.error('Update user status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating user status'
    });
  }
});

// @desc    Approve buyer profile
// @route   PUT /api/users/:id/approve
// @access  Private (Admin/Super Admin)
router.put('/:id/approve', protect, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const user = await db('users')
      .where('id', req.params.id)
      .first();

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (user.role !== 'buyer') {
      return res.status(400).json({
        success: false,
        message: 'Only buyer profiles can be approved'
      });
    }

    if (user.profileApproved) {
      return res.status(400).json({
        success: false,
        message: 'Profile is already approved'
      });
    }

    await db('users')
      .where('id', req.params.id)
      .update({ profileApproved: true });

    // Create notification
    await db('notifications').insert({
      userId: req.params.id,
      title: 'Profile Approved',
      message: 'Congratulations! Your buyer profile has been approved. You can now participate in auctions.',
      type: 'profile_approval',
      priority: 'high'
    });

    res.json({
      success: true,
      message: 'Buyer profile approved successfully'
    });
  } catch (error) {
    console.error('Approve profile error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error approving profile'
    });
  }
});

// @desc    Get user statistics
// @route   GET /api/users/stats/overview
// @access  Private (Admin/Super Admin)
router.get('/stats/overview', protect, authorize('admin', 'super_admin'), async (req, res) => {
  try {
    const [
      totalUsers,
      totalFarmers,
      totalBuyers,
      pendingApprovals,
      activeUsers
    ] = await Promise.all([
      db('users').count('* as count').where('role', '!=', 'super_admin'),
      db('users').count('* as count').where('role', 'farmer'),
      db('users').count('* as count').where('role', 'buyer'),
      db('users').count('* as count').where('role', 'buyer').where('profileApproved', false),
      db('users').count('* as count').where('isActive', true).where('role', '!=', 'super_admin')
    ]);

    res.json({
      success: true,
      data: {
        totalUsers: totalUsers[0].count,
        totalFarmers: totalFarmers[0].count,
        totalBuyers: totalBuyers[0].count,
        pendingApprovals: pendingApprovals[0].count,
        activeUsers: activeUsers[0].count
      }
    });
  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching user statistics'
    });
  }
});

module.exports = router;
