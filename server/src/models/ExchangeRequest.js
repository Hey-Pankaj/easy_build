const mongoose = require('mongoose');

const timelineEventSchema = new mongoose.Schema(
  {
    status: String,
    actorName: String,
    actorRole: String,
    note: String,
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const exchangeRequestSchema = new mongoose.Schema(
  {
    referenceCode: { type: String, required: true, unique: true },
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MaterialListing',
      required: true,
    },
    listingTitle: { type: String, required: true },
    category: { type: String, required: true },
    buyerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    buyerCompany: { type: String, required: true },
    supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    supplierCompany: { type: String, required: true },
    destinationProject: { type: String, required: true },
    destinationCity: { type: String, required: true },
    requestedQuantity: { type: Number, required: true, min: 1 },
    unit: { type: String, required: true },
    agreedUnitPrice: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    estimatedCo2SavedKg: { type: Number, default: 0 },
    pickupDate: { type: Date, required: true },
    notes: { type: String, default: '' },
    status: {
      type: String,
      enum: [
        'pending_supplier',
        'pending_manager',
        'approved',
        'in_transit',
        'completed',
        'rejected',
        'cancelled',
      ],
      default: 'pending_supplier',
      index: true,
    },
    timeline: [timelineEventSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model('ExchangeRequest', exchangeRequestSchema);
