import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../api/api';

function Stops() {
  const [stops, setStops] = useState([]);
  const [routes, setRoutes] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [filterRoute, setFilterRoute] = useState('All');
  const [searchName, setSearchName] = useState('');

  const [formData, setFormData] = useState({
    routeId: '',
    name: '',
    sequence: '',
    pickupTime: '',
  });

  // Fetch routes and their stops from MongoDB
  const fetchData = useCallback(async () => {
    try {
      setError('');
      setLoading(true);

      const routeData = await apiRequest('/routes');

      const fetchedRoutes = (routeData.routes || []).map((route) => ({
        ...route,
        id: route._id,
      }));

      setRoutes(fetchedRoutes);

      const stopResults = await Promise.all(
        fetchedRoutes.map(async (route) => {
          const data = await apiRequest(
            `/routes/${route.id}/stops`
          );

          return (data.stops || []).map((stop) => ({
            ...stop,
            id: stop._id,
            routeId:
              typeof stop.routeId === 'object'
                ? stop.routeId._id
                : stop.routeId,
          }));
        })
      );

      setStops(stopResults.flat());
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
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
      name: '',
      sequence: '',
      pickupTime: '',
    });

    setEditingId(null);
    setShowForm(false);
  };

  // Add or update stop
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSubmitting(true);
      setError('');

      const duplicate = stops.some(
        (stop) =>
          String(stop.routeId) === String(formData.routeId) &&
          Number(stop.sequence) === Number(formData.sequence) &&
          stop.id !== editingId
      );

      if (duplicate) {
        setError(
          'This sequence number already exists for this route.'
        );
        return;
      }

      const payload = {
        name: formData.name.trim(),
        sequence: Number(formData.sequence),
        pickupTime: formData.pickupTime,
      };

      if (editingId) {
        await apiRequest(`/stops/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest(
          `/routes/${formData.routeId}/stops`,
          {
            method: 'POST',
            body: JSON.stringify(payload),
          }
        );
      }

      await fetchData();
      resetForm();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Edit stop
  const handleEdit = (stop) => {
    setFormData({
      routeId: String(stop.routeId),
      name: stop.name,
      sequence: String(stop.sequence),
      pickupTime: stop.pickupTime || '',
    });

    setEditingId(stop.id);
    setShowForm(true);
  };

  // Delete stop
  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this stop?')) {
      return;
    }

    try {
      setError('');

      await apiRequest(`/stops/${id}`, {
        method: 'DELETE',
      });

      await fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  // Get route name
  const getRouteName = (routeId) => {
    const route = routes.find(
      (item) => String(item.id) === String(routeId)
    );

    return route ? route.name : 'Unknown Route';
  };

  // Filter and sort stops
  const filteredStops = stops
    .filter((stop) => {
      const matchesRoute =
        filterRoute === 'All' ||
        String(stop.routeId) === filterRoute;

      const matchesName = stop.name
        .toLowerCase()
        .includes(searchName.toLowerCase());

      return matchesRoute && matchesName;
    })
    .sort(
      (a, b) =>
        String(a.routeId).localeCompare(String(b.routeId)) ||
        Number(a.sequence) - Number(b.sequence)
    );

  // Statistics
  const routesWithStops = new Set(
    stops.map((stop) => String(stop.routeId))
  ).size;

  return (
    <div className="bg-white p-5 md:p-8 rounded-2xl shadow-sm border border-gray-100">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-7">

        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Stop Management
          </h2>

          <p className="text-gray-500 mt-1">
            Manage stops and their sequence for each route.
          </p>
        </div>

        <button
          onClick={() => {
            setEditingId(null);
            setFormData({
              routeId: '',
              name: '',
              sequence: '',
              pickupTime: '',
            });
            setShowForm(true);
          }}
          className="bg-blue-600 text-white px-5 py-3 rounded-xl font-medium hover:bg-blue-700 shadow-sm hover:shadow-md transition"
        >
          + Add New Stop
        </button>

      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl mb-6">
          {error}
        </div>
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-8">

        <div className="bg-blue-50 p-5 rounded-xl border border-blue-100 hover:shadow-md transition">
          <p className="text-gray-600 font-medium">
            Total Stops
          </p>

          <h3 className="text-3xl font-bold text-blue-600 mt-3">
            {stops.length}
          </h3>
        </div>

        <div className="bg-green-50 p-5 rounded-xl border border-green-100 hover:shadow-md transition">
          <p className="text-gray-600 font-medium">
            Routes with Stops
          </p>

          <h3 className="text-3xl font-bold text-green-600 mt-3">
            {routesWithStops}
          </h3>
        </div>

      </div>

      {/* Add/Edit Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-blue-50/50 p-6 rounded-xl mb-8 border border-blue-100"
        >

          <h3 className="text-xl font-bold text-slate-800 mb-5">
            {editingId ? 'Edit Stop' : 'Add New Stop'}
          </h3>

          <div className="mb-5">
            <label className="block mb-2 text-sm font-semibold text-gray-700">
              Select Route
            </label>

            <select
              name="routeId"
              value={formData.routeId}
              onChange={handleChange}
              required
              disabled={Boolean(editingId)}
              className="w-full border border-gray-200 rounded-lg p-3 bg-white outline-none focus:ring-2 focus:ring-blue-500 transition disabled:bg-gray-100"
            >
              <option value="">Choose a route</option>

              {routes.map((route) => (
                <option key={route.id} value={route.id}>
                  {route.name}
                </option>
              ))}
            </select>

            {routes.length === 0 && (
              <p className="text-sm text-red-600 mt-2">
                No routes found. Add a route first.
              </p>
            )}
          </div>

          <div className="mb-5">
            <label className="block mb-2 text-sm font-semibold text-gray-700">
              Stop Name
            </label>

            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter stop name"
              required
              className="w-full border border-gray-200 rounded-lg p-3 bg-white outline-none focus:ring-2 focus:ring-blue-500 transition"
            />
          </div>

          <div className="mb-5">
            <label className="block mb-2 text-sm font-semibold text-gray-700">
              Stop Sequence
            </label>

            <input
              type="number"
              name="sequence"
              value={formData.sequence}
              onChange={handleChange}
              placeholder="Example: 1, 2, 3"
              min="1"
              step="1"
              required
              className="w-full border border-gray-200 rounded-lg p-3 bg-white outline-none focus:ring-2 focus:ring-blue-500 transition"
            />
          </div>

          <div className="mb-6">
            <label className="block mb-2 text-sm font-semibold text-gray-700">
              Pickup Time
            </label>

            <input
              type="time"
              name="pickupTime"
              value={formData.pickupTime}
              onChange={handleChange}
              className="w-full border border-gray-200 rounded-lg p-3 bg-white outline-none focus:ring-2 focus:ring-blue-500 transition"
            />
          </div>

          <div className="flex gap-3 flex-wrap">

            <button
              type="submit"
              disabled={routes.length === 0 || submitting}
              className="bg-blue-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 transition"
            >
              {submitting
                ? 'Saving...'
                : editingId
                  ? 'Update Stop'
                  : 'Save Stop'}
            </button>

            <button
              type="button"
              onClick={resetForm}
              className="bg-gray-200 text-gray-700 px-6 py-2.5 rounded-lg font-medium hover:bg-gray-300 transition"
            >
              Cancel
            </button>

          </div>

        </form>
      )}

      {/* Filters */}
      <div className="bg-slate-50 border border-gray-100 rounded-xl p-5 mb-6">

        <h3 className="font-semibold text-slate-800 mb-4">
          Filter Stops
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

          <div>
            <label className="block mb-2 text-sm font-medium text-gray-600">
              Select Route
            </label>

            <select
              value={filterRoute}
              onChange={(e) => setFilterRoute(e.target.value)}
              className="w-full border border-gray-200 rounded-lg p-3 bg-white outline-none focus:ring-2 focus:ring-blue-500 transition"
            >
              <option value="All">All Routes</option>

              {routes.map((route) => (
                <option key={route.id} value={String(route.id)}>
                  {route.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block mb-2 text-sm font-medium text-gray-600">
              Search Stop
            </label>

            <input
              type="text"
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
              placeholder="Enter stop name"
              className="w-full border border-gray-200 rounded-lg p-3 bg-white outline-none focus:ring-2 focus:ring-blue-500 transition"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={() => {
                setFilterRoute('All');
                setSearchName('');
              }}
              className="w-full bg-gray-200 text-gray-700 px-4 py-3 rounded-lg font-medium hover:bg-gray-300 transition"
            >
              Reset Filters
            </button>
          </div>

        </div>
      </div>

      {/* Stop Counter */}
      <div className="mb-4 text-gray-500 text-sm">
        Showing{' '}
        <strong className="text-slate-800">
          {filteredStops.length}
        </strong>{' '}
        stops

        {filterRoute !== 'All' && (
          <span>
            {' '}for{' '}
            <strong className="text-slate-800">
              {getRouteName(filterRoute)}
            </strong>
          </span>
        )}
      </div>

      {/* Stops Table */}
      <div className="overflow-x-auto rounded-xl border border-gray-100">

        <table className="w-full text-left">

          <thead>
            <tr className="bg-slate-50 text-gray-500 text-sm">
              <th className="p-4 font-semibold">Route</th>
              <th className="p-4 font-semibold">Stop Name</th>
              <th className="p-4 font-semibold">Sequence</th>
              <th className="p-4 font-semibold">Pickup Time</th>
              <th className="p-4 font-semibold">Actions</th>
            </tr>
          </thead>

          <tbody>

            {loading ? (
              <tr>
                <td colSpan="5" className="p-8 text-center text-gray-500">
                  Loading stops...
                </td>
              </tr>
            ) : filteredStops.length === 0 ? (
              <tr>
                <td colSpan="5" className="p-8 text-center text-gray-500">
                  {stops.length === 0
                    ? 'No stops available. Add your first stop.'
                    : 'No stops match the selected filters.'}
                </td>
              </tr>
            ) : (
              filteredStops.map((stop) => (
                <tr
                  key={stop.id}
                  className="border-t border-gray-100 hover:bg-blue-50/40 transition"
                >

                  <td className="p-4 text-gray-600">
                    {getRouteName(stop.routeId)}
                  </td>

                  <td className="p-4 font-semibold text-gray-800">
                    {stop.name}
                  </td>

                  <td className="p-4">
                    <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-lg text-sm font-semibold">
                      {stop.sequence}
                    </span>
                  </td>

                  <td className="p-4 text-gray-600">
                    {stop.pickupTime || '-'}
                  </td>

                  <td className="p-4">
                    <div className="flex gap-2 flex-wrap">

                      <button
                        onClick={() => handleEdit(stop)}
                        className="text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-blue-100 transition"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => handleDelete(stop.id)}
                        className="text-red-700 bg-red-50 px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-red-100 transition"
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

export default Stops;