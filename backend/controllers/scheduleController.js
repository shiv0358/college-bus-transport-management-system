import mongoose from 'mongoose';

import Schedule from '../models/Schedule.js';
import Bus from '../models/Bus.js';
import Driver from '../models/Driver.js';
import Route from '../models/Route.js';

// Validate schedule input
function validateScheduleInput(body) {
  const {
    routeId,
    busId,
    driverId,
    day,
    departureTime,
    arrivalTime,
    status,
  } = body;

  if (
    !routeId ||
    !busId ||
    !driverId ||
    !day ||
    !departureTime ||
    !arrivalTime
  ) {
    return 'Route, bus, driver, day, departure time and arrival time are required';
  }

  if (![routeId, busId, driverId].every(id =>
    mongoose.isValidObjectId(id)
  )) {
    return 'Invalid route, bus or driver ID';
  }

  const timeRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

  if (
    !timeRegex.test(departureTime) ||
    !timeRegex.test(arrivalTime)
  ) {
    return 'Time must be in HH:MM format';
  }

  if (departureTime >= arrivalTime) {
    return 'Arrival time must be later than departure time';
  }

  if (
    status &&
    !['scheduled', 'active', 'cancelled'].includes(status)
  ) {
    return 'Invalid schedule status';
  }

  return null;
}

// Check route, bus and driver availability
async function checkAvailability(body, excludeId = null) {
  const {
    routeId,
    busId,
    driverId,
    day,
    departureTime,
    arrivalTime,
    status,
  } = body;

  const [route, bus, driver] = await Promise.all([
    Route.findById(routeId),
    Bus.findById(busId),
    Driver.findById(driverId),
  ]);

  if (!route || !route.isActive) {
    return 'Route not found or inactive';
  }

  if (!bus) {
    return 'Bus not found';
  }

  if (bus.status === 'maintenance') {
    return 'Bus is under maintenance';
  }

  if (!driver) {
    return 'Driver not found';
  }

  if (driver.status === 'inactive') {
    return 'Driver is inactive';
  }

  // Cancelled schedules do not need conflict checking
  if (status === 'cancelled') {
    return null;
  }

  // Check overlapping schedules for the same bus or driver
  const overlapQuery = {
    day,
    status: { $ne: 'cancelled' },

    $or: [
      { busId },
      { driverId },
    ],

    departureTime: { $lt: arrivalTime },
    arrivalTime: { $gt: departureTime },
  };

  if (excludeId) {
    overlapQuery._id = { $ne: excludeId };
  }

  const conflict = await Schedule.findOne(overlapQuery);

  if (conflict) {
    return 'Bus or driver already has an overlapping schedule';
  }

  return null;
}

// Get all schedules
export async function listSchedules(request, response) {
  try {
    const schedules = await Schedule.find()
      .populate('routeId', 'name')
      .populate('busId', 'busNumber')
      .populate('driverId', 'name')
      .sort({ day: 1, departureTime: 1 });

    return response.json({ schedules });

  } catch (error) {
    console.error('List schedules error:', error);

    return response.status(500).json({
      message: 'Unable to fetch schedules',
    });
  }
}

// Get a single schedule
export async function getSchedule(request, response) {
  try {
    const { id } = request.params;

    if (!mongoose.isValidObjectId(id)) {
      return response.status(400).json({
        message: 'Invalid schedule ID',
      });
    }

    const schedule = await Schedule.findById(id)
      .populate('routeId', 'name')
      .populate('busId', 'busNumber')
      .populate('driverId', 'name');

    if (!schedule) {
      return response.status(404).json({
        message: 'Schedule not found',
      });
    }

    return response.json({ schedule });

  } catch (error) {
    console.error('Get schedule error:', error);

    return response.status(500).json({
      message: 'Unable to fetch schedule',
    });
  }
}

// Create a schedule
export async function createSchedule(request, response) {
  try {
    const validationError = validateScheduleInput(request.body);

    if (validationError) {
      return response.status(400).json({
        message: validationError,
      });
    }

    const availabilityError = await checkAvailability(request.body);

    if (availabilityError) {
      return response.status(409).json({
        message: availabilityError,
      });
    }

    const schedule = await Schedule.create({
      routeId: request.body.routeId,
      busId: request.body.busId,
      driverId: request.body.driverId,
      day: request.body.day,
      departureTime: request.body.departureTime,
      arrivalTime: request.body.arrivalTime,
      status: request.body.status || 'scheduled',
    });

    return response.status(201).json({ schedule });

  } catch (error) {
    console.error('Create schedule error:', error);

    return response.status(500).json({
      message: 'Unable to create schedule',
    });
  }
}

// Update a schedule
export async function updateSchedule(request, response) {
  try {
    const { id } = request.params;

    if (!mongoose.isValidObjectId(id)) {
      return response.status(400).json({
        message: 'Invalid schedule ID',
      });
    }

    const existingSchedule = await Schedule.findById(id);

    if (!existingSchedule) {
      return response.status(404).json({
        message: 'Schedule not found',
      });
    }

    const validationError = validateScheduleInput(request.body);

    if (validationError) {
      return response.status(400).json({
        message: validationError,
      });
    }

    const availabilityError = await checkAvailability(
      request.body,
      id
    );

    if (availabilityError) {
      return response.status(409).json({
        message: availabilityError,
      });
    }

    existingSchedule.routeId = request.body.routeId;
    existingSchedule.busId = request.body.busId;
    existingSchedule.driverId = request.body.driverId;
    existingSchedule.day = request.body.day;
    existingSchedule.departureTime = request.body.departureTime;
    existingSchedule.arrivalTime = request.body.arrivalTime;
    existingSchedule.status = request.body.status || 'scheduled';

    await existingSchedule.save();

    return response.json({ schedule: existingSchedule });

  } catch (error) {
    console.error('Update schedule error:', error);

    return response.status(500).json({
      message: 'Unable to update schedule',
    });
  }
}

// Delete a schedule
export async function deleteSchedule(request, response) {
  try {
    const { id } = request.params;

    if (!mongoose.isValidObjectId(id)) {
      return response.status(400).json({
        message: 'Invalid schedule ID',
      });
    }

    const schedule = await Schedule.findByIdAndDelete(id);

    if (!schedule) {
      return response.status(404).json({
        message: 'Schedule not found',
      });
    }

    return response.json({
      message: 'Schedule deleted successfully',
    });

  } catch (error) {
    console.error('Delete schedule error:', error);

    return response.status(500).json({
      message: 'Unable to delete schedule',
    });
  }
}