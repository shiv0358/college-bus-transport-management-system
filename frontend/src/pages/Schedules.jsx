import { useState, useEffect, useCallback } from 'react';
import { apiRequest, memberApiRequest } from '../api/api';

function Schedules() {
  const [schedules, setSchedules] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [buses, setBuses] = useState([]);
  const [drivers, setDrivers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [filterRoute, setFilterRoute] = useState('All');
  const [filterDay, setFilterDay] = useState('All');
  const [filterStatus, setFilterStatus] = useState('All');
  const [searchText, setSearchText] = useState('');

  const [formData, setFormData] = useState({
    routeId: '',
    busId: '',
    driverId: '',
    day: 'Monday',
    departureTime: '',
    arrivalTime: '',
    status: 'scheduled',
  });

  const days = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ];

  // Fetch schedules and routes from your backend.
  // Fetch buses and drivers independently from Member 1's backend.
  const fetchData = useCallback(async () => {
    // First fetch schedules and routes
    try {
      setLoading(true);
      setError('');

      const [scheduleData, routeData] = await Promise.all([
        apiRequest('/schedules'),
        apiRequest('/routes'),
      ]);

      // Update schedules
      setSchedules(
        (scheduleData.schedules || []).map((schedule) => ({
          ...schedule,
          id: schedule._id,
          routeId: schedule.routeId?._id || schedule.routeId,
          routeName: schedule.routeId?.name || 'Unknown Route',
          busId: schedule.busId?._id || schedule.busId,
          busNumber: schedule.busId?.busNumber || 'Unknown Bus',
          driverId: schedule.driverId?._id || schedule.driverId,
          driverName: schedule.driverId?.name || 'Unknown Driver',
        }))
      );

      // Update routes independently
      setRoutes(
        (routeData.routes || []).map((route) => ({
          ...route,
          id: route._id,
        }))
      );

    } catch (err) {
      setError(err.message || 'Unable to load schedules and routes.');
      setSchedules([]);
      setRoutes([]);
    } finally {
      setLoading(false);
    }

    // Fetch buses and drivers separately
    try {
      const [busData, driverData] = await Promise.all([
        memberApiRequest('/buses'),
        memberApiRequest('/drivers'),
      ]);

      setBuses(busData.buses || []);
      setDrivers(driverData.drivers || []);

    } catch (err) {
      setBuses([]);
      setDrivers([]);

      console.warn(
        'Bus and Driver APIs are not connected yet:',
        err.message
      );
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Handle form changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      routeId: '',
      busId: '',
      driverId: '',
      day: 'Monday',
      departureTime: '',
      arrivalTime: '',
      status: 'scheduled',
    });

    setEditingId(null);
    setShowForm(false);
  };

  // Create or update schedule
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSubmitting(true);
      setError('');

      if (formData.arrivalTime <= formData.departureTime) {
        throw new Error(
          'Arrival time must be later than departure time.'
        );
      }

      const payload = {
        ...formData,
      };

      if (editingId) {
        await apiRequest(`/schedules/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/schedules', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      await fetchData();
      resetForm();

    } catch (err) {
      setError(err.message || 'Unable to save schedule.');
    } finally {
      setSubmitting(false);
    }
  };

  // Edit schedule
  const handleEdit = (schedule) => {
    setFormData({
      routeId: String(schedule.routeId?._id || schedule.routeId || ''),
      busId: String(schedule.busId?._id || schedule.busId || ''),
      driverId: String(schedule.driverId?._id || schedule.driverId || ''),
      day: schedule.day,
      departureTime: schedule.departureTime,
      arrivalTime: schedule.arrivalTime,
      status: schedule.status,
    });

    setEditingId(schedule.id);
    setShowForm(true);
  };

  // Delete schedule
  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this schedule?')) {
      return;
    }

    try {
      setError('');

      await apiRequest(`/schedules/${id}`, {
        method: 'DELETE',
      });

      await fetchData();

    } catch (err) {
      setError(err.message || 'Unable to delete schedule.');
    }
  };

  // Statistics
  const totalSchedules = schedules.length;

  const activeSchedules = schedules.filter(
    (schedule) => schedule.status === 'active'
  ).length;

  const cancelledSchedules = schedules.filter(
    (schedule) => schedule.status === 'cancelled'
  ).length;

  // Search and filters
  const filteredSchedules = schedules.filter((schedule) => {
    const matchesRoute =
      filterRoute === 'All' ||
      String(schedule.routeId) === filterRoute;

    const matchesDay =
      filterDay === 'All' || schedule.day === filterDay;

    const matchesStatus =
      filterStatus === 'All' ||
      schedule.status === filterStatus;

    const search = searchText.toLowerCase();

    const matchesSearch =
      String(schedule.busNumber || '').toLowerCase().includes(search) ||
      String(schedule.driverName || '').toLowerCase().includes(search);

    return (
      matchesRoute &&
      matchesDay &&
      matchesStatus &&
      matchesSearch
    );
  });

  // Reset filters
  const resetFilters = () => {
    setFilterRoute('All');
    setFilterDay('All');
    setFilterStatus('All');
    setSearchText('');
  };

  return (
    <div className="bg-white p-5 md:p-8 rounded-2xl shadow-sm border border-gray-100">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-7">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">
            Schedule Management
          </h2>

          <p className="text-gray-500 mt-1">
            Manage bus schedules and assignments.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setError('');
            setEditingId(null);

            setFormData({
              routeId: '',
              busId: '',
              driverId: '',
              day: 'Monday',
              departureTime: '',
              arrivalTime: '',
              status: 'scheduled',
            });

            setShowForm(true);
          }}
          className="bg-blue-600 text-white px-5 py-3 rounded-lg hover:bg-blue-700"
        >
          + Add Schedule
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl mb-6">
          {error}
        </div>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-8">

        <div className="bg-blue-50 p-6 rounded-xl">
          <p className="text-gray-600 font-medium">
            Total Schedules
          </p>

          <h3 className="text-3xl font-bold text-blue-600 mt-2">
            {totalSchedules}
          </h3>
        </div>

        <div className="bg-green-50 p-6 rounded-xl">
          <p className="text-gray-600 font-medium">
            Active Schedules
          </p>

          <h3 className="text-3xl font-bold text-green-600 mt-2">
            {activeSchedules}
          </h3>
        </div>

        <div className="bg-red-50 p-6 rounded-xl">
          <p className="text-gray-600 font-medium">
            Cancelled Schedules
          </p>

          <h3 className="text-3xl font-bold text-red-600 mt-2">
            {cancelledSchedules}
          </h3>
        </div>

      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-gray-50 p-6 rounded-xl mb-8 border"
        >
          <h3 className="text-xl font-semibold mb-5">
            {editingId ? 'Edit Schedule' : 'Add New Schedule'}
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            {/* Route */}
            <div>
              <label className="block mb-2 font-medium">
                Route
              </label>

              <select
                name="routeId"
                value={formData.routeId}
                onChange={handleChange}
                required
                className="w-full border rounded-lg p-3"
              >
                <option value="">Select Route</option>

                {routes.map((route) => (
                  <option key={route.id} value={route.id}>
                    {route.name}
                  </option>
                ))}
              </select>

              {routes.length === 0 && (
                <p className="text-sm text-red-600 mt-1">
                  No routes found. Check your Routes API.
                </p>
              )}
            </div>

            {/* Bus */}
            <div>
              <label className="block mb-2 font-medium">
                Bus
              </label>

              <select
                name="busId"
                value={formData.busId}
                onChange={handleChange}
                required
                className="w-full border rounded-lg p-3"
              >
                <option value="">Select Bus</option>

                {buses.map((bus) => (
                  <option key={bus._id} value={bus._id}>
                    {bus.busNumber} - {bus.registrationNumber}
                  </option>
                ))}
              </select>

              {buses.length === 0 && (
                <p className="text-sm text-red-600 mt-1">
                  No buses found. Bus API connection is pending.
                </p>
              )}
            </div>

            {/* Driver */}
            <div>
              <label className="block mb-2 font-medium">
                Driver
              </label>

              <select
                name="driverId"
                value={formData.driverId}
                onChange={handleChange}
                required
                className="w-full border rounded-lg p-3"
              >
                <option value="">Select Driver</option>

                {drivers.map((driver) => (
                  <option key={driver._id} value={driver._id}>
                    {driver.name} - {driver.licenseNumber}
                  </option>
                ))}
              </select>

              {drivers.length === 0 && (
                <p className="text-sm text-red-600 mt-1">
                  No drivers found. Driver API connection is pending.
                </p>
              )}
            </div>

            {/* Day */}
            <div>
              <label className="block mb-2 font-medium">
                Day
              </label>

              <select
                name="day"
                value={formData.day}
                onChange={handleChange}
                className="w-full border rounded-lg p-3"
              >
                {days.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </div>

            {/* Departure Time */}
            <div>
              <label className="block mb-2 font-medium">
                Departure Time
              </label>

              <input
                type="time"
                name="departureTime"
                value={formData.departureTime}
                onChange={handleChange}
                required
                className="w-full border rounded-lg p-3"
              />
            </div>

            {/* Arrival Time */}
            <div>
              <label className="block mb-2 font-medium">
                Arrival Time
              </label>

              <input
                type="time"
                name="arrivalTime"
                value={formData.arrivalTime}
                onChange={handleChange}
                required
                className="w-full border rounded-lg p-3"
              />
            </div>

            {/* Status */}
            <div>
              <label className="block mb-2 font-medium">
                Status
              </label>

              <select
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full border rounded-lg p-3"
              >
                <option value="scheduled">Scheduled</option>
                <option value="active">Active</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

          </div>

          {/* Form Buttons */}
          <div className="flex gap-3 mt-6">

            <button
              type="submit"
              disabled={submitting}
              className="bg-blue-600 text-white px-5 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting
                ? 'Saving...'
                : editingId
                  ? 'Update Schedule'
                  : 'Save Schedule'}
            </button>

            <button
              type="button"
              onClick={resetForm}
              className="bg-gray-300 px-5 py-2 rounded-lg"
            >
              Cancel
            </button>

          </div>
        </form>
      )}

      {/* Search and Filters */}
      <div className="bg-gray-50 border rounded-xl p-5 mb-6">

        <h3 className="font-semibold text-gray-800 mb-4">
          Search and Filter Schedules
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">

          {/* Search */}
          <div>
            <label className="block mb-2 text-sm font-medium">
              Search Bus or Driver
            </label>

            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Enter bus number or driver name"
              className="w-full border rounded-lg p-3 bg-white"
            />
          </div>

          {/* Status Filter */}
          <div>
            <label className="block mb-2 text-sm font-medium">
              Filter by Status
            </label>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full border rounded-lg p-3 bg-white"
            >
              <option value="All">All Statuses</option>
              <option value="scheduled">Scheduled</option>
              <option value="active">Active</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          {/* Route Filter */}
          <div>
            <label className="block mb-2 text-sm font-medium">
              Select Route
            </label>

            <select
              value={filterRoute}
              onChange={(e) => setFilterRoute(e.target.value)}
              className="w-full border rounded-lg p-3 bg-white"
            >
              <option value="All">All Routes</option>

              {routes.map((route) => (
                <option key={route.id} value={String(route.id)}>
                  {route.name}
                </option>
              ))}
            </select>
          </div>

          {/* Day Filter */}
          <div>
            <label className="block mb-2 text-sm font-medium">
              Select Day
            </label>

            <select
              value={filterDay}
              onChange={(e) => setFilterDay(e.target.value)}
              className="w-full border rounded-lg p-3 bg-white"
            >
              <option value="All">All Days</option>

              {days.map((day) => (
                <option key={day} value={day}>
                  {day}
                </option>
              ))}
            </select>
          </div>

        </div>

        <button
          type="button"
          onClick={resetFilters}
          className="w-full bg-gray-200 px-4 py-3 rounded-lg hover:bg-gray-300"
        >
          Reset Filters
        </button>

      </div>

      {/* Schedule Count */}
      <div className="mb-4 text-gray-600">
        Showing <strong>{filteredSchedules.length}</strong> of{' '}
        <strong>{schedules.length}</strong> schedules
      </div>

      {/* Schedule Table */}
      <div className="overflow-x-auto">

        <table className="w-full text-left">

          <thead>
            <tr className="border-b text-gray-500">
              <th className="p-4">Route</th>
              <th className="p-4">Bus</th>
              <th className="p-4">Driver</th>
              <th className="p-4">Day</th>
              <th className="p-4">Departure</th>
              <th className="p-4">Arrival</th>
              <th className="p-4">Status</th>
              <th className="p-4">Actions</th>
            </tr>
          </thead>

          <tbody>
            {loading ? (
              <tr>
                <td
                  colSpan="8"
                  className="p-6 text-center text-gray-500"
                >
                  Loading schedules...
                </td>
              </tr>
            ) : filteredSchedules.length === 0 ? (
              <tr>
                <td
                  colSpan="8"
                  className="p-6 text-center text-gray-500"
                >
                  No schedules available.
                </td>
              </tr>
            ) : (
              filteredSchedules.map((schedule) => (
                <tr key={schedule.id} className="border-b">

                  <td className="p-4">
                    {schedule.routeName}
                  </td>

                  <td className="p-4">
                    {schedule.busNumber}
                  </td>

                  <td className="p-4">
                    {schedule.driverName}
                  </td>

                  <td className="p-4">
                    {schedule.day}
                  </td>

                  <td className="p-4">
                    {schedule.departureTime}
                  </td>

                  <td className="p-4">
                    {schedule.arrivalTime}
                  </td>

                  <td className="p-4">
                    <span
                      className={`px-3 py-1 rounded-full text-sm capitalize ${
                        schedule.status === 'active'
                          ? 'bg-green-100 text-green-700'
                          : schedule.status === 'cancelled'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-blue-100 text-blue-700'
                      }`}
                    >
                      {schedule.status}
                    </span>
                  </td>

                  <td className="p-4">
                    <div className="flex gap-3">

                      <button
                        type="button"
                        onClick={() => handleEdit(schedule)}
                        className="text-blue-600 hover:underline"
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        onClick={() => handleDelete(schedule.id)}
                        className="text-red-600 hover:underline"
                      >
                        Delete
                      </button>

                    </div>
                  </td>

                </tr>
              ))
            )}
          </tbody>

        </table>

      </div>

    </div>
  );
}

export default Schedules;