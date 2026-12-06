import mongoose from 'mongoose';

import Stop from '../models/Stop.js';
import Route from '../models/Route.js';

// Validate stop input
function validateStopInput(body) {
  const { name, sequence, pickupTime } = body;

  if (!name || typeof name !== 'string' || !name.trim()) {
    return 'Stop name is required';
  }

  const stopSequence = Number(sequence);

  if (!Number.isInteger(stopSequence) || stopSequence < 1) {
    return 'Sequence must be a positive whole number';
  }

  if (
    pickupTime &&
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(pickupTime)
  ) {
    return 'Pickup time must be in HH:MM format';
  }

  return null;
}

// Get all stops belonging to a route
export async function listStops(request, response) {
  try {
    const { routeId } = request.params;

    if (!mongoose.isValidObjectId(routeId)) {
      return response.status(400).json({
        message: 'Invalid route ID',
      });
    }

    const route = await Route.findById(routeId);

    if (!route) {
      return response.status(404).json({
        message: 'Route not found',
      });
    }

    const stops = await Stop.find({ routeId }).sort({
      sequence: 1,
    });

    return response.json({ stops });

  } catch (error) {
    console.error('List stops error:', error);

    return response.status(500).json({
      message: 'Unable to fetch stops',
    });
  }
}

// Create a new stop
export async function createStop(request, response) {
  try {
    const { routeId } = request.params;

    const validationError = validateStopInput(request.body);

    if (validationError) {
      return response.status(400).json({
        message: validationError,
      });
    }

    if (!mongoose.isValidObjectId(routeId)) {
      return response.status(400).json({
        message: 'Invalid route ID',
      });
    }

    const route = await Route.findById(routeId);

    if (!route) {
      return response.status(404).json({
        message: 'Route not found',
      });
    }

    if (!route.isActive) {
      return response.status(400).json({
        message: 'Cannot add stops to an inactive route',
      });
    }

    const stopSequence = Number(request.body.sequence);

    const existingStop = await Stop.findOne({
      routeId,
      sequence: stopSequence,
    });

    if (existingStop) {
      return response.status(409).json({
        message: 'This stop sequence already exists on the route',
      });
    }

    const stop = await Stop.create({
      routeId,
      name: request.body.name.trim(),
      sequence: stopSequence,
      pickupTime: request.body.pickupTime || '',
    });

    return response.status(201).json({ stop });

  } catch (error) {
    console.error('Create stop error:', error);

    if (error.code === 11000) {
      return response.status(409).json({
        message: 'This stop sequence already exists on the route',
      });
    }

    return response.status(500).json({
      message: 'Unable to create stop',
    });
  }
}

// Update an existing stop
export async function updateStop(request, response) {
  try {
    const { id } = request.params;

    if (!mongoose.isValidObjectId(id)) {
      return response.status(400).json({
        message: 'Invalid stop ID',
      });
    }

    const validationError = validateStopInput(request.body);

    if (validationError) {
      return response.status(400).json({
        message: validationError,
      });
    }

    const stop = await Stop.findById(id);

    if (!stop) {
      return response.status(404).json({
        message: 'Stop not found',
      });
    }

    const stopSequence = Number(request.body.sequence);

    const duplicate = await Stop.findOne({
      routeId: stop.routeId,
      sequence: stopSequence,
      _id: { $ne: id },
    });

    if (duplicate) {
      return response.status(409).json({
        message: 'This stop sequence already exists on the route',
      });
    }

    stop.name = request.body.name.trim();
    stop.sequence = stopSequence;
    stop.pickupTime = request.body.pickupTime || '';

    await stop.save();

    return response.json({ stop });

  } catch (error) {
    console.error('Update stop error:', error);

    if (error.code === 11000) {
      return response.status(409).json({
        message: 'This stop sequence already exists on the route',
      });
    }

    return response.status(500).json({
      message: 'Unable to update stop',
    });
  }
}

// Delete a stop
export async function deleteStop(request, response) {
  try {
    const { id } = request.params;

    if (!mongoose.isValidObjectId(id)) {
      return response.status(400).json({
        message: 'Invalid stop ID',
      });
    }

    const stop = await Stop.findByIdAndDelete(id);

    if (!stop) {
      return response.status(404).json({
        message: 'Stop not found',
      });
    }

    return response.json({
      message: 'Stop deleted successfully',
    });

  } catch (error) {
    console.error('Delete stop error:', error);

    return response.status(500).json({
      message: 'Unable to delete stop',
    });
  }
}