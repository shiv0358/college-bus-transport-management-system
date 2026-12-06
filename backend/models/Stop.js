import mongoose from 'mongoose';

const stopSchema = new mongoose.Schema(
  {
    routeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Route',
      required: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    sequence: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'Sequence must be a whole number',
      },
    },

    pickupTime: {
      type: String,
      trim: true,
      default: '',
      validate: {
        validator: function (value) {
          return !value || /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
        },
        message: 'Pickup time must be in HH:MM format',
      },
    },
  },
  { timestamps: true }
);

// Prevent duplicate sequence numbers within the same route
stopSchema.index(
  { routeId: 1, sequence: 1 },
  { unique: true }
);

export default mongoose.model('Stop', stopSchema);