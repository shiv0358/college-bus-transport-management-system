import { useState, useEffect, useCallback } from 'react';
import { apiRequest } from '../api/api';

function Routes() {
  const [routes, setRoutes] = useState([]);
  const [stops, setStops] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [selectedRoute, setSelectedRoute] = useState(null);

  const [searchName, setSearchName] = useState('');
  const [filterStatus, setFilterStatus] = useState('All');

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    isActive: true,
  });

  // Fetch routes from MongoDB
  const fetchRoutes = useCallback(async () => {
    try {
      setError('');
      const data = await apiRequest('/routes');

      setRoutes(
        (data.routes || []).map((route) => ({
          ...route,
          id: route._id,
        }))
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRoutes();
  }, [fetchRoutes]);

  // Handle form changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Add or update route
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSubmitting(true);
      setError('');

      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        isActive: formData.isActive,
      };

      if (editingId) {
        await apiRequest(`/routes/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/routes', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      await fetchRoutes();
      resetForm();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  // Reset form
  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      isActive: true,
    });

    setEditingId(null);
    setShowForm(false);
  };

  // Edit route
  const handleEdit = (route) => {
    setFormData({
      name: route.name,
      description: route.description || '',
      isActive: route.isActive,
    });

    setEditingId(route.id);
    setShowForm(true);
  };

  // Delete route
  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this route?')) {
      return;
    }

    try {
      setError('');

      await apiRequest(`/routes/${id}`, {
        method: 'DELETE',
      });

      setRoutes((previous) =>
        previous.filter((route) => route.id !== id)
      );

      if (selectedRoute?.id === id) {
        setSelectedRoute(null);
        setStops([]);
      }
    } catch (err) {
      setError(err.message);
    }
  };

  // Fetch stops belonging to a route
  const handleViewStops = async (route) => {
    try {
      setError('');
      setSelectedRoute(route);
      setStops([]);

      const data = await apiRequest(`/routes/${route.id}/stops`);

      setStops(data.stops || []);
    } catch (err) {
      setError(err.message);
    }
  };

  // Route statistics
  const activeRoutes = routes.filter(
    (route) => route.isActive
  ).length;

  const inactiveRoutes = routes.filter(
    (route) => !route.isActive
  ).length;

  // Search and filter
  const filteredRoutes = routes.filter((route) => {
    const matchesName = route.name
      .toLowerCase()
      .includes(searchName.toLowerCase());

    const matchesStatus =
      filterStatus === 'All' ||
      (filterStatus === 'Active' && route.isActive) ||
      (filterStatus === 'Inactive' && !route.isActive);

    return matchesName && matchesStatus;
  });

  const routeStops = [...stops].sort(
    (a, b) => Number(a.sequence) - Number(b.sequence)
  );

  return (
    <div className="bg-white p-5 md:p-8 rounded-2xl shadow-sm border border-gray-100">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-7">

        <div>
          <h2 className="text-2xl font-bold text-slate-800">
            Route Management
          </h2>

          <p className="text-gray-500 mt-1">
            Manage your college bus routes.
          </p>
        </div>

        <button
          onClick={() => {
            setEditingId(null);
            setFormData({
              name: '',
              description: '',
              isActive: true,
            });
            setShowForm(true);
          }}
          className="bg-blue-600 text-white px-5 py-3 rounded-xl font-medium hover:bg-blue-700 shadow-sm hover:shadow-md transition"
        >
          + Add New Route
        </button>

      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl mb-6">
          {error}
        </div>
      )}

      {/* Route Statistics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">

        <div className="bg-blue-50 p-5 rounded-xl border border-blue-100 hover:shadow-md transition">
          <p className="text-gray-600 font-medium">
            Total Routes
          </p>

          <h3 className="text-3xl font-bold text-blue-600 mt-3">
            {routes.length}
          </h3>
        </div>

        <div className="bg-green-50 p-5 rounded-xl border border-green-100 hover:shadow-md transition">
          <p className="text-gray-600 font-medium">
            Active Routes
          </p>

          <h3 className="text-3xl font-bold text-green-600 mt-3">
            {activeRoutes}
          </h3>
        </div>

        <div className="bg-red-50 p-5 rounded-xl border border-red-100 hover:shadow-md transition">
          <p className="text-gray-600 font-medium">
            Inactive Routes
          </p>

          <h3 className="text-3xl font-bold text-red-600 mt-3">
            {inactiveRoutes}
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
            {editingId ? 'Edit Route' : 'Add New Route'}
          </h3>

          <div className="mb-5">
            <label className="block mb-2 text-sm font-semibold text-gray-700">
              Route Name
            </label>

            <input
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="Enter route name"
              required
              className="w-full border border-gray-200 rounded-lg p-3 bg-white outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
            />
          </div>

          <div className="mb-5">
            <label className="block mb-2 text-sm font-semibold text-gray-700">
              Description
            </label>

            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Enter route description"
              className="w-full border border-gray-200 rounded-lg p-3 bg-white outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
              rows="3"
            />
          </div>

          <div className="mb-6">
            <label className="block mb-2 text-sm font-semibold text-gray-700">
              Status
            </label>

            <select
              name="isActive"
              value={String(formData.isActive)}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  isActive: e.target.value === 'true',
                })
              }
              className="w-full border border-gray-200 rounded-lg p-3 bg-white outline-none focus:ring-2 focus:ring-blue-500 transition"
            >
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>

          <div className="flex gap-3 flex-wrap">

            <button
              type="submit"
              disabled={submitting}
              className="bg-blue-600 text-white px-6 py-2.5 rounded-lg font-medium hover:bg-blue-700 transition disabled:opacity-50"
            >
              {submitting
                ? 'Saving...'
                : editingId
                  ? 'Update Route'
                  : 'Save Route'}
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

      {/* Search and Filters */}
      <div className="bg-slate-50 border border-gray-100 rounded-xl p-5 mb-6">

        <h3 className="font-semibold text-slate-800 mb-4">
          Search and Filter Routes
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

          <div>
            <label className="block mb-2 text-sm font-medium text-gray-600">
              Search Route
            </label>

            <input
              type="text"
              value={searchName}
              onChange={(e) => setSearchName(e.target.value)}
              placeholder="Enter route name"
              className="w-full border border-gray-200 rounded-lg p-3 bg-white outline-none focus:ring-2 focus:ring-blue-500 transition"
            />
          </div>

          <div>
            <label className="block mb-2 text-sm font-medium text-gray-600">
              Filter by Status
            </label>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full border border-gray-200 rounded-lg p-3 bg-white outline-none focus:ring-2 focus:ring-blue-500 transition"
            >
              <option value="All">All Routes</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div className="flex items-end">
            <button
              onClick={() => {
                setSearchName('');
                setFilterStatus('All');
              }}
              className="w-full bg-gray-200 text-gray-700 px-4 py-3 rounded-lg font-medium hover:bg-gray-300 transition"
            >
              Reset Filters
            </button>
          </div>

        </div>
      </div>

      {/* Routes Count */}
      <div className="mb-4 flex justify-between items-center">
        <p className="text-gray-500 text-sm">
          Showing <strong className="text-slate-800">{filteredRoutes.length}</strong> of{' '}
          <strong className="text-slate-800">{routes.length}</strong> routes
        </p>
      </div>

      {/* Routes Table */}
      <div className="overflow-x-auto rounded-xl border border-gray-100">

        <table className="w-full text-left">

          <thead>
            <tr className="bg-slate-50 text-gray-500 text-sm">
              <th className="p-4 font-semibold">Route Name</th>
              <th className="p-4 font-semibold">Description</th>
              <th className="p-4 font-semibold">Status</th>
              <th className="p-4 font-semibold">Actions</th>
            </tr>
          </thead>

          <tbody>

            {loading ? (
              <tr>
                <td colSpan="4" className="p-8 text-center text-gray-500">
                  Loading routes...
                </td>
              </tr>
            ) : filteredRoutes.length === 0 ? (
              <tr>
                <td colSpan="4" className="p-8 text-center text-gray-500">
                  {routes.length === 0
                    ? 'No routes available. Add your first route.'
                    : 'No routes match your search or selected filter.'}
                </td>
              </tr>
            ) : (
              filteredRoutes.map((route) => (
                <tr
                  key={route.id}
                  className="border-t border-gray-100 hover:bg-blue-50/40 transition"
                >

                  <td className="p-4 font-semibold text-gray-800">
                    {route.name}
                  </td>

                  <td className="p-4 text-gray-600">
                    {route.description || '-'}
                  </td>

                  <td className="p-4">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        route.isActive
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}
                    >
                      {route.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>

                  <td className="p-4">
                    <div className="flex gap-2 flex-wrap">

                      <button
                        onClick={() => handleViewStops(route)}
                        className="text-green-700 bg-green-50 px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-green-100 transition"
                      >
                        View Stops
                      </button>

                      <button
                        onClick={() => handleEdit(route)}
                        className="text-blue-700 bg-blue-50 px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-blue-100 transition"
                      >
                        Edit
                      </button>

                      <button
                        onClick={() => handleDelete(route.id)}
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

      {/* Route-wise Stops Display */}
      {selectedRoute && (
        <div className="mt-8 bg-slate-50 border border-gray-100 rounded-xl p-6">

          <div className="flex justify-between items-center mb-5 gap-3">

            <div>
              <h3 className="text-xl font-bold text-slate-800">
                Stops - {selectedRoute.name}
              </h3>

              <p className="text-gray-500 text-sm mt-1">
                Stops arranged in pickup sequence.
              </p>
            </div>

            <button
              onClick={() => {
                setSelectedRoute(null);
                setStops([]);
              }}
              className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 transition"
            >
              Close
            </button>

          </div>

          {routeStops.length === 0 ? (
            <p className="text-center text-gray-500 py-6">
              No stops have been added to this route yet.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-gray-100 bg-white">

              <table className="w-full text-left">

                <thead>
                  <tr className="bg-white border-b text-gray-500 text-sm">
                    <th className="p-4 font-semibold">Sequence</th>
                    <th className="p-4 font-semibold">Stop Name</th>
                    <th className="p-4 font-semibold">Pickup Time</th>
                  </tr>
                </thead>

                <tbody>
                  {routeStops.map((stop) => (
                    <tr
                      key={stop._id}
                      className="border-b last:border-0 hover:bg-blue-50/40 transition"
                    >

                      <td className="p-4 font-semibold text-gray-700">
                        {stop.sequence}
                      </td>

                      <td className="p-4 text-gray-700">
                        {stop.name}
                      </td>

                      <td className="p-4 text-gray-700">
                        {stop.pickupTime || '-'}
                      </td>

                    </tr>
                  ))}
                </tbody>

              </table>

            </div>
          )}

          <div className="mt-4 text-sm font-medium text-gray-500">
            Total Stops: {routeStops.length}
          </div>

        </div>
      )}

    </div>
  );
}

export default Routes;