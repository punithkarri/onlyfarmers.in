const express = require('express');
const Joi = require('joi');
const db = require('../config/database');
const { protect, authorize, requireApprovedProfile } = require('../middleware/auth');

const router = express.Router();

// Validation schemas
const createAuctionSchema = Joi.object({
  title: Joi.string().min(5).max(200).required(),
  description: Joi.string().min(10).max(2000).required(),
  category: Joi.string().valid('agricultural_produce', 'livestock').required(),
  subcategory: Joi.string().valid(
    'grains', 'vegetables', 'fruits', 'spices', 'flowers',
    'cows', 'buffaloes', 'goats', 'sheep', 'poultry', 'pigs', 'horses'
  ).required(),
  startingPrice: Joi.number().positive().required(),
  reservePrice: Joi.number().positive().optional(),
  quantity: Joi.number().positive().required(),
  unit: Joi.string().required(),
  startTime: Joi.date().greater('now').required(),
  endTime: Joi.date().greater(Joi.ref('startTime')).required(),
  location: Joi.string().optional(),
  qualityGrade: Joi.string().optional(),
  isOrganic: Joi.boolean().optional(),
  harvestDate: Joi.string().optional(),
  storageConditions: Joi.string().optional(),
  images: Joi.array().items(Joi.string()).optional()
});

const updateAuctionSchema = Joi.object({
  title: Joi.string().min(5).max(200).optional(),
  description: Joi.string().min(10).max(2000).optional(),
  startingPrice: Joi.number().positive().optional(),
  reservePrice: Joi.number().positive().optional(),
  quantity: Joi.number().positive().optional(),
  unit: Joi.string().optional(),
  endTime: Joi.date().greater('now').optional(),
  location: Joi.string().optional(),
  qualityGrade: Joi.string().optional(),
  isOrganic: Joi.boolean().optional(),
  harvestDate: Joi.string().optional(),
  storageConditions: Joi.string().optional(),
  images: Joi.array().items(Joi.string()).optional()
});

// @desc    Get all auctions
// @route   GET /api/auctions
// @access  Public
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      category,
      subcategory,
      status = 'active',
      search,
      sortBy = 'created_at',
      sortOrder = 'desc'
    } = req.query;

    const offset = (page - 1) * limit;
    let query = db('auctions')
      .select(
        'auctions.*',
        'users.firstName as farmerFirstName',
        'users.lastName as farmerLastName',
        'users.city as farmerCity',
        'users.state as farmerState'
      )
      .leftJoin('users', 'auctions.farmerId', 'users.id')
      .where('auctions.status', status);

    // Apply filters
    if (category) {
      query = query.where('auctions.category', category);
    }
    if (subcategory) {
      query = query.where('auctions.subcategory', subcategory);
    }
    if (search) {
      query = query.where(function() {
        this.where('auctions.title', 'like', `%${search}%`)
            .orWhere('auctions.description', 'like', `%${search}%`);
      });
    }

    // Apply sorting
    query = query.orderBy(`auctions.${sortBy}`, sortOrder);

    // Get total count
    const totalQuery = query.clone();
    const [{ count }] = await totalQuery.count('* as count');

    // Apply pagination
    const auctions = await query.limit(limit).offset(offset);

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
    console.error('Get auctions error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching auctions'
    });
  }
});

// @desc    Get single auction
// @route   GET /api/auctions/:id
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const auction = await db('auctions')
      .select(
        'auctions.*',
        'users.firstName as farmerFirstName',
        'users.lastName as farmerLastName',
        'users.phone as farmerPhone',
        'users.city as farmerCity',
        'users.state as farmerState',
        'users.profileImage as farmerProfileImage'
      )
      .leftJoin('users', 'auctions.farmerId', 'users.id')
      .where('auctions.id', req.params.id)
      .first();

    if (!auction) {
      return res.status(404).json({
        success: false,
        message: 'Auction not found'
      });
    }

    // Get bids for this auction
    const bids = await db('bids')
      .select(
        'bids.*',
        'users.firstName as bidderFirstName',
        'users.lastName as bidderLastName'
      )
      .leftJoin('users', 'bids.bidderId', 'users.id')
      .where('bids.auctionId', req.params.id)
      .orderBy('bids.amount', 'desc')
      .limit(10);

    res.json({
      success: true,
      data: {
        auction,
        bids
      }
    });
  } catch (error) {
    console.error('Get auction error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching auction'
    });
  }
});

// @desc    Create new auction
// @route   POST /api/auctions
// @access  Private (Farmers only)
router.post('/', protect, authorize('farmer'), async (req, res) => {
  try {
    // Validate input
    const { error, value } = createAuctionSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      });
    }

    const auctionData = {
      ...value,
      farmerId: req.user.id,
      status: 'draft'
    };

    const [auctionId] = await db('auctions').insert(auctionData);

    const auction = await db('auctions')
      .select('*')
      .where('id', auctionId)
      .first();

    res.status(201).json({
      success: true,
      message: 'Auction created successfully',
      data: { auction }
    });
  } catch (error) {
    console.error('Create auction error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error creating auction'
    });
  }
});

// @desc    Update auction
// @route   PUT /api/auctions/:id
// @access  Private (Auction owner only)
router.put('/:id', protect, async (req, res) => {
  try {
    // Check if auction exists and user owns it
    const auction = await db('auctions')
      .where('id', req.params.id)
      .first();

    if (!auction) {
      return res.status(404).json({
        success: false,
        message: 'Auction not found'
      });
    }

    if (auction.farmerId !== req.user.id && req.user.role !== 'admin' && req.user.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this auction'
      });
    }

    // Can only update draft auctions
    if (auction.status !== 'draft') {
      return res.status(400).json({
        success: false,
        message: 'Can only update draft auctions'
      });
    }

    // Validate input
    const { error, value } = updateAuctionSchema.validate(req.body);
    if (error) {
      return res.status(400).json({
        success: false,
        message: error.details[0].message
      });
    }

    // Update auction
    await db('auctions')
      .where('id', req.params.id)
      .update(value);

    const updatedAuction = await db('auctions')
      .where('id', req.params.id)
      .first();

    res.json({
      success: true,
      message: 'Auction updated successfully',
      data: { auction: updatedAuction }
    });
  } catch (error) {
    console.error('Update auction error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error updating auction'
    });
  }
});

// @desc    Start auction
// @route   PUT /api/auctions/:id/start
// @access  Private (Auction owner only)
router.put('/:id/start', protect, async (req, res) => {
  try {
    const auction = await db('auctions')
      .where('id', req.params.id)
      .first();

    if (!auction) {
      return res.status(404).json({
        success: false,
        message: 'Auction not found'
      });
    }

    if (auction.farmerId !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to start this auction'
      });
    }

    if (auction.status !== 'draft') {
      return res.status(400).json({
        success: false,
        message: 'Auction is not in draft status'
      });
    }

    // Check if start time has passed
    if (new Date(auction.startTime) > new Date()) {
      return res.status(400).json({
        success: false,
        message: 'Cannot start auction before scheduled start time'
      });
    }

    // Update auction status
    await db('auctions')
      .where('id', req.params.id)
      .update({ 
        status: 'active',
        currentBid: auction.startingPrice
      });

    const updatedAuction = await db('auctions')
      .where('id', req.params.id)
      .first();

    // Emit auction started event
    const io = req.app.get('io');
    io.emit('auction-started', { auction: updatedAuction });

    res.json({
      success: true,
      message: 'Auction started successfully',
      data: { auction: updatedAuction }
    });
  } catch (error) {
    console.error('Start auction error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error starting auction'
    });
  }
});

// @desc    End auction
// @route   PUT /api/auctions/:id/end
// @access  Private (Auction owner or Admin)
router.put('/:id/end', protect, authorize('farmer', 'admin', 'super_admin'), async (req, res) => {
  try {
    const auction = await db('auctions')
      .where('id', req.params.id)
      .first();

    if (!auction) {
      return res.status(404).json({
        success: false,
        message: 'Auction not found'
      });
    }

    if (auction.farmerId !== req.user.id && req.user.role !== 'admin' && req.user.role !== 'super_admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to end this auction'
      });
    }

    if (auction.status !== 'active') {
      return res.status(400).json({
        success: false,
        message: 'Auction is not active'
      });
    }

    // Get winning bid
    const winningBid = await db('bids')
      .where('auctionId', req.params.id)
      .where('status', 'active')
      .orderBy('amount', 'desc')
      .first();

    // Update auction status
    const updateData = { status: 'completed' };
    if (winningBid) {
      updateData.winningBidId = winningBid.id;
      updateData.currentBid = winningBid.amount;
    }

    await db('auctions')
      .where('id', req.params.id)
      .update(updateData);

    // Update bid statuses
    if (winningBid) {
      await db('bids')
        .where('auctionId', req.params.id)
        .where('id', '!=', winningBid.id)
        .update({ status: 'outbid' });

      await db('bids')
        .where('id', winningBid.id)
        .update({ status: 'winning' });
    }

    const updatedAuction = await db('auctions')
      .where('id', req.params.id)
      .first();

    // Emit auction ended event
    const io = req.app.get('io');
    io.emit('auction-ended', { 
      auction: updatedAuction, 
      winningBid: winningBid || null 
    });

    res.json({
      success: true,
      message: 'Auction ended successfully',
      data: { 
        auction: updatedAuction,
        winningBid: winningBid || null
      }
    });
  } catch (error) {
    console.error('End auction error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error ending auction'
    });
  }
});

// @desc    Get farmer's auctions
// @route   GET /api/auctions/farmer/my-auctions
// @access  Private (Farmers only)
router.get('/farmer/my-auctions', protect, authorize('farmer'), async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const offset = (page - 1) * limit;

    let query = db('auctions')
      .where('farmerId', req.user.id);

    if (status) {
      query = query.where('status', status);
    }

    const totalQuery = query.clone();
    const [{ count }] = await totalQuery.count('* as count');

    const auctions = await query
      .orderBy('created_at', 'desc')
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
    console.error('Get farmer auctions error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error fetching farmer auctions'
    });
  }
});

module.exports = router;
