const ExchangeRequest = require('../models/ExchangeRequest');
const MaterialListing = require('../models/MaterialListing');
const ProjectSite = require('../models/ProjectSite');

exports.listExchanges = async (req, res, next) => {
  try {
    const { status } = req.query;
    const filter = {};

    if (req.user.role === 'buyer') {
      filter.buyerId = req.user._id;
    } else if (req.user.role === 'supplier') {
      filter.supplierId = req.user._id;
    }
    if (status && status !== 'all') {
      filter.status = status;
    }

    const exchanges = await ExchangeRequest.find(filter)
      .populate('listingId', 'sku title categoryLabel originalImageUrl annotatedImageUrl city aiAssessment.grade aiAssessment.reusabilityScore')
      .sort({ createdAt: -1 });

    return res.json({ exchanges });
  } catch (err) {
    next(err);
  }
};

exports.createExchange = async (req, res, next) => {
  try {
    const { listingId, requestedQuantity, destinationProject, destinationCity, pickupDate, notes } = req.body;
    if (!listingId || !requestedQuantity || !destinationProject || !pickupDate) {
      return res.status(400).json({ error: 'Listing, quantity, destination project, and pickup date are required' });
    }

    const listing = await MaterialListing.findById(listingId);
    if (!listing) {
      return res.status(404).json({ error: 'Material listing not found' });
    }
    if (!['available', 'reserved'].includes(listing.status)) {
      return res.status(400).json({ error: 'This material listing is not currently open for exchange' });
    }
    if (listing.supplierId.toString() === req.user._id.toString()) {
      return res.status(400).json({ error: 'You cannot submit an exchange claim on your own listing' });
    }

    const qty = Number(requestedQuantity);
    if (qty <= 0 || qty > listing.availableQuantity) {
      return res.status(400).json({
        error: `Requested quantity must be between 1 and ${listing.availableQuantity} ${listing.unit}`,
      });
    }

    const ratio = qty / listing.quantity;
    const estimatedCo2SavedKg = Math.round((listing.aiAssessment?.co2SavedKg || 0) * ratio * 10) / 10;
    const totalAmount = Math.round(qty * listing.askingUnitPrice * 100) / 100;
    const referenceCode = `EXC-${Date.now().toString().slice(-6)}`;

    const exchange = await ExchangeRequest.create({
      referenceCode,
      listingId: listing._id,
      listingTitle: listing.title,
      category: listing.category,
      buyerId: req.user._id,
      buyerCompany: req.user.companyName,
      supplierId: listing.supplierId,
      supplierCompany: listing.companyName,
      destinationProject: destinationProject.trim(),
      destinationCity: destinationCity?.trim() || req.user.location,
      requestedQuantity: qty,
      unit: listing.unit,
      agreedUnitPrice: listing.askingUnitPrice,
      totalAmount,
      estimatedCo2SavedKg,
      pickupDate: new Date(pickupDate),
      notes: notes?.trim() || '',
      status: 'pending_supplier',
      timeline: [
        {
          status: 'pending_supplier',
          actorName: req.user.name,
          actorRole: req.user.role,
          note: `Exchange claim submitted for ${qty} ${listing.unit}`,
        },
      ],
    });

    return res.status(201).json({ exchange });
  } catch (err) {
    next(err);
  }
};

exports.updateExchangeStatus = async (req, res, next) => {
  try {
    const { status: nextStatus, note } = req.body;
    const exchange = await ExchangeRequest.findById(req.params.id);
    if (!exchange) {
      return res.status(404).json({ error: 'Exchange request not found' });
    }

    const listing = await MaterialListing.findById(exchange.listingId);
    const isSupplier = exchange.supplierId.toString() === req.user._id.toString();
    const isBuyer = exchange.buyerId.toString() === req.user._id.toString();
    const isManagerOrAdmin = ['manager', 'admin'].includes(req.user.role);

    if (!isSupplier && !isBuyer && !isManagerOrAdmin) {
      return res.status(403).json({ error: 'Not authorized to update this exchange' });
    }

    const validNext = {
      pending_supplier: ['pending_manager', 'approved', 'rejected', 'cancelled'],
      pending_manager: ['approved', 'rejected', 'cancelled'],
      approved: ['in_transit', 'completed', 'cancelled'],
      in_transit: ['completed'],
      completed: [],
      rejected: [],
      cancelled: [],
    };

    if (!validNext[exchange.status]?.includes(nextStatus)) {
      return res.status(400).json({
        error: `Cannot transition exchange from ${exchange.status} to ${nextStatus}`,
      });
    }

    // Reserve inventory upon entering approved state
    if (nextStatus === 'approved' && exchange.status !== 'approved' && listing) {
      if (listing.availableQuantity < exchange.requestedQuantity) {
        return res.status(400).json({ error: 'Insufficient remaining listing inventory to approve' });
      }
      listing.availableQuantity -= exchange.requestedQuantity;
      if (listing.availableQuantity === 0) {
        listing.status = 'reserved';
      }
      await listing.save();
    }

    // Restore inventory if an approved order is cancelled
    if (nextStatus === 'cancelled' && exchange.status === 'approved' && listing) {
      listing.availableQuantity += exchange.requestedQuantity;
      listing.status = 'available';
      await listing.save();
    }

    // Mark listing exchanged & credit site recovery on completion
    if (nextStatus === 'completed' && listing) {
      if (listing.availableQuantity === 0) {
        listing.status = 'exchanged';
        await listing.save();
      }
      if (listing.siteId) {
        const addedTons =
          listing.unit === 'tons'
            ? exchange.requestedQuantity
            : Math.max(0.5, Math.round(exchange.requestedQuantity * 0.012 * 10) / 10);
        await ProjectSite.findByIdAndUpdate(listing.siteId, {
          $inc: { totalRecoveredTons: addedTons },
        });
      }
    }

    exchange.status = nextStatus;
    exchange.timeline.push({
      status: nextStatus,
      actorName: req.user.name,
      actorRole: req.user.role,
      note: note || `Status updated to ${nextStatus.replace('_', ' ')}`,
    });

    await exchange.save();
    return res.json({ exchange });
  } catch (err) {
    next(err);
  }
};
