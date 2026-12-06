import mongoose from 'mongoose';

import Route from '../models/Route.js';
import Stop from '../models/Stop.js';
import Schedule from '../models/Schedule.js';

// Validate route input
function validateRouteInput(body) {
  const { name } = body;

  if (!name || typeof name !== 'string' || !name.trim()) {
    return 'Route name is required';
  }

  return null;
}

// Get all routes
export async function listRoutes(request, response) {
  try {
    const routes = await Route.find().sort({ name: 1 });

    return response.json({ routes });

  } catch (error) {
    console.error('List routes error:', error);

    return response.status(500).json({
      message: 'Unable to fetch routes',
    });
  }
}

// Get a single route
export async function getRoute(request, response) {
  try {
    const { id } = request.params;

    if (!mongoose.isValidObjectId(id)) {
      return response.status(400).json({
        message: 'Invalid route ID',
      });
    }

    const route = await Route.findById(id);

    if (!route) {
      return response.status(404).json({
        message: 'Route not found',
      });
    }

    return response.json({ route });

  } catch (error) {
    console.error('Get route error:', error);

    return response.status(500).json({
      message: 'Unable to fetch route',
    });
  }
}

// Create a new route
export async function createRoute(request, response) {
  try {
    const validationError = validateRouteInput(request.body);

    if (validationError) {
      return response.status(400).json({
        message: validationError,
      });
    }

    const route = await Route.create({
      name: request.body.name.trim(),
      description: request.body.description,
      isActive: request.body.isActive,
    });

    return response.status(201).json({ route });

  } catch (error) {
    console.error('Create route error:', error);

    return response.status(500).json({
      message: 'Unable to create route',
    });
  }
}

// Update an existing route
export async function updateRoute(request, response) {
  try {
    const { id } = request.params;

    if (!mongoose.isValidObjectId(id)) {
      return response.status(400).json({
        message: 'Invalid route ID',
      });
    }

    const validationError = validateRouteInput(request.body);

    if (validationError) {
      return response.status(400).json({
        message: validationError,
      });
    }

    const route = await Route.findByIdAndUpdate(
      id,
      {
        name: request.body.name.trim(),
        description: request.body.description,
        isActive: request.body.isActive,
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!route) {
      return response.status(404).json({
        message: 'Route not found',
      });
    }

    return response.json({ route });

  } catch (error) {
    console.error('Update route error:', error);

    return response.status(500).json({
      message: 'Unable to update route',
    });
  }
}

// Delete a route
export async function deleteRoute(request, response) {
  try {
    const { id } = request.params;

    if (!mongoose.isValidObjectId(id)) {
      return response.status(400).json({
        message: 'Invalid route ID',
      });
    }

    const route = await Route.findById(id);

    if (!route) {
      return response.status(404).json({
        message: 'Route not found',
      });
    }

    // Check whether stops or schedules are associated with this route
    const [stopCount, scheduleCount] = await Promise.all([
      Stop.countDocuments({ routeId: id }),
      Schedule.countDocuments({ routeId: id }),
    ]);

    if (stopCount > 0 || scheduleCount > 0) {
      return response.status(409).json({
        message:
          'Cannot delete route because stops or schedules are associated with it',
      });
    }

    await Route.findByIdAndDelete(id);

    return response.json({
      message: 'Route deleted successfully',
    });

  } catch (error) {
    console.error('Delete route error:', error);

    return response.status(500).json({
      message: 'Unable to delete route',
    });
  }
}