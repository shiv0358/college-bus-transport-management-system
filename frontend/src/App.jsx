import { useState, useEffect, useCallback } from 'react';

import Routes from './pages/Routes';
import Stops from './pages/Stops';
import Schedules from './pages/Schedules';
import Login from './pages/Login';

import { apiRequest, logoutUser } from './api/api';

const DAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

function App() {
  const [activePage, setActivePage] = useState('Dashboard');

  // Authentication state
  const [user, setUser] = useState(() => {
    try {
      const token = localStorage.getItem('token');
      const savedUser = localStorage.getItem('user');

      if (!token || !savedUser) {
        return null;
      }

      return JSON.parse(savedUser);
    } catch {
      return null;
    }
  });

  // Dashboard statistics
  const [counts, setCounts] = useState({
    routes: 0,
    stops: 0,
    schedules: 0,
    activeSchedules: 0,
    cancelledSchedules: 0,
    scheduledSchedules: 0,
  });

  const [recentSchedules, setRecentSchedules] = useState([]);
  const [weeklyData, setWeeklyData] = useState([]);
  const [dashboardLoading, setDashboardLoading] = useState(false);
  const [dashboardError, setDashboardError] = useState('');

  const menuItems = ['Dashboard', 'Routes', 'Stops', 'Schedules'];

  // Load Dashboard data from MongoDB through backend APIs
  const updateDashboardData = useCallback(async () => {
    setDashboardLoading(true);
    setDashboardError('');

    try {
      // Fetch routes and schedules
      const [routeResponse, scheduleResponse] = await Promise.all([
        apiRequest('/routes'),
        apiRequest('/schedules'),
      ]);

      const routes = Array.isArray(routeResponse)
        ? routeResponse
        : routeResponse.routes || [];

      const schedules = Array.isArray(scheduleResponse)
        ? scheduleResponse
        : scheduleResponse.schedules || [];

      // Fetch stops belonging to each route
      const stopResponses = await Promise.all(
        routes.map((route) =>
          apiRequest(`/routes/${route._id}/stops`)
        )
      );

      const totalStops = stopResponses.reduce((total, response) => {
        const stops = Array.isArray(response)
          ? response
          : response.stops || [];

        return total + stops.length;
      }, 0);

      // Calculate schedule statuses
      const activeSchedules = schedules.filter(
        (schedule) => schedule.status === 'active'
      );

      const cancelledSchedules = schedules.filter(
        (schedule) => schedule.status === 'cancelled'
      );

      const scheduledSchedules = schedules.filter(
        (schedule) => schedule.status === 'scheduled'
      );

      // Update statistics
      setCounts({
        routes: routes.length,
        stops: totalStops,
        schedules: schedules.length,
        activeSchedules: activeSchedules.length,
        cancelledSchedules: cancelledSchedules.length,
        scheduledSchedules: scheduledSchedules.length,
      });

      // Get latest schedules
      const latestSchedules = [...schedules]
        .sort(
          (a, b) =>
            new Date(b.createdAt || 0) -
            new Date(a.createdAt || 0)
        )
        .slice(0, 5)
        .map((schedule) => ({
          ...schedule,
          id: schedule._id || schedule.id,
          routeName: schedule.routeId?.name || 'Unknown Route',
          busNumber: schedule.busId?.busNumber || 'Unknown Bus',
        }));

      setRecentSchedules(latestSchedules);

      // Weekly schedule overview
      const dayCounts = DAYS.map((day) => ({
        day,
        count: schedules.filter(
          (schedule) => schedule.day === day
        ).length,
      }));

      setWeeklyData(dayCounts);

    } catch (error) {
      console.error('Dashboard loading error:', error);

      setDashboardError(
        error.message || 'Unable to load Dashboard data.'
      );
    } finally {
      setDashboardLoading(false);
    }
  }, []);

  // Load Dashboard data when user logs in or returns to Dashboard
  useEffect(() => {
    if (user && activePage === 'Dashboard') {
      updateDashboardData();
    }
  }, [activePage, user, updateDashboardData]);

  // Schedule status styles
  const getStatusStyle = (status) => {
    if (status === 'active') {
      return 'bg-green-100 text-green-700';
    }

    if (status === 'cancelled') {
      return 'bg-red-100 text-red-700';
    }

    return 'bg-yellow-100 text-yellow-700';
  };

  const maxSchedules = Math.max(
    ...weeklyData.map((item) => item.count),
    5
  );

  // Dashboard cards
  const statCards = [
    {
      title: 'Total Routes',
      value: counts.routes,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      icon: '🛣️',
    },
    {
      title: 'Total Stops',
      value: counts.stops,
      color: 'text-green-600',
      bg: 'bg-green-50',
      icon: '📍',
    },
    {
      title: 'Total Schedules',
      value: counts.schedules,
      color: 'text-purple-600',
      bg: 'bg-purple-50',
      icon: '📅',
    },
    {
      title: 'Active Schedules',
      value: counts.activeSchedules,
      color: 'text-orange-600',
      bg: 'bg-orange-50',
      icon: '🚌',
    },
  ];

  // Logout
  const handleLogout = () => {
    logoutUser();
    setUser(null);
    setActivePage('Dashboard');
  };

  // Show login page if user is not authenticated
  if (!user) {
    return <Login onLogin={setUser} />;
  }

  return (
    <div className="min-h-screen bg-slate-100 flex">

      {/* Sidebar */}
      <aside className="w-64 min-h-screen bg-slate-900 text-white p-6 flex flex-col sticky top-0">

        <div>
          <h1 className="text-2xl font-bold mb-2">
            College Transport
          </h1>

          <p className="text-gray-400 text-sm mb-10">
            Management System
          </p>

          <nav className="space-y-3">
            {menuItems.map((item) => (
              <button
                key={item}
                onClick={() => setActivePage(item)}
                className={`w-full text-left px-4 py-3 rounded-lg transition-all duration-200 ${
                  activePage === item
                    ? 'bg-blue-600 text-white shadow-lg'
                    : 'text-gray-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {item}
              </button>
            ))}
          </nav>
        </div>

        {/* User and Logout */}
        <div className="mt-auto pt-10">

          <p className="text-sm text-gray-400 mb-3">
            Logged in as:
          </p>

          <p className="text-white font-semibold mb-4">
            {user.name}
          </p>

          <button
            onClick={handleLogout}
            className="w-full bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg transition"
          >
            Logout
          </button>

          <p className="text-xs text-gray-500 mt-4">
            College Bus Management System
          </p>

        </div>

      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0 p-5 md:p-8">

        {/* Header */}
        <header className="mb-8">
          <h2 className="text-3xl font-bold text-slate-800">
            {activePage}
          </h2>

          <p className="text-gray-500 mt-2">
            College Bus and Transport Management System
          </p>
        </header>

        {/* Dashboard */}
        {activePage === 'Dashboard' && (
          <div className="space-y-6">

            {/* Loading and Error Messages */}
            {dashboardLoading && (
              <div className="bg-blue-50 text-blue-700 p-4 rounded-lg">
                Loading Dashboard data...
              </div>
            )}

            {dashboardError && (
              <div className="bg-red-50 border border-red-200 text-red-600 p-4 rounded-lg">
                {dashboardError}

                <button
                  onClick={updateDashboardData}
                  className="ml-3 underline font-semibold"
                >
                  Retry
                </button>
              </div>
            )}

            {/* Statistics Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

              {statCards.map((item) => (
                <div
                  key={item.title}
                  className={`${item.bg} p-6 rounded-xl shadow-sm border border-white hover:shadow-md hover:-translate-y-1 transition-all duration-200`}
                >
                  <div className="flex justify-between items-center">

                    <p className="text-gray-600 font-medium">
                      {item.title}
                    </p>

                    <span className="text-2xl">
                      {item.icon}
                    </span>

                  </div>

                  <h3 className={`text-4xl font-bold mt-5 ${item.color}`}>
                    {item.value}
                  </h3>

                </div>
              ))}

            </div>

            {/* Schedule Status Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition">
                <p className="text-gray-500 font-medium">
                  Scheduled Schedules
                </p>

                <h3 className="text-3xl font-bold text-yellow-600 mt-3">
                  {counts.scheduledSchedules}
                </h3>

                <p className="text-sm text-gray-400 mt-2">
                  Waiting to operate
                </p>
              </div>

              <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition">
                <p className="text-gray-500 font-medium">
                  Cancelled Schedules
                </p>

                <h3 className="text-3xl font-bold text-red-600 mt-3">
                  {counts.cancelledSchedules}
                </h3>

                <p className="text-sm text-gray-400 mt-2">
                  Cancelled bus schedules
                </p>
              </div>

            </div>

            {/* Weekly Schedule Overview */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">

              <div className="mb-6">
                <h3 className="text-xl font-bold text-slate-800">
                  Weekly Schedule Overview
                </h3>

                <p className="text-gray-500 text-sm mt-1">
                  Number of bus schedules assigned for each day.
                </p>
              </div>

              <div className="space-y-4">

                {weeklyData.map((item) => (
                  <div
                    key={item.day}
                    className="grid grid-cols-12 gap-3 items-center"
                  >

                    <div className="col-span-3 sm:col-span-2 text-sm font-medium text-gray-600">
                      {item.day}
                    </div>

                    <div className="col-span-7 sm:col-span-9 bg-gray-100 rounded-full h-3 overflow-hidden">

                      <div
                        className="bg-blue-600 h-3 rounded-full transition-all duration-500"
                        style={{
                          width: `${(item.count / maxSchedules) * 100}%`,
                        }}
                      />

                    </div>

                    <div className="col-span-2 text-right text-sm font-semibold text-gray-700">
                      {item.count}
                    </div>

                  </div>
                ))}

              </div>

            </div>

            {/* Recent Schedules */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">

              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 mb-5">

                <div>
                  <h3 className="text-xl font-bold text-slate-800">
                    Recent Schedules
                  </h3>

                  <p className="text-gray-500 text-sm mt-1">
                    Latest bus schedules added to the system.
                  </p>
                </div>

                <button
                  onClick={() => setActivePage('Schedules')}
                  className="text-blue-600 font-medium hover:text-blue-800 transition"
                >
                  View All →
                </button>

              </div>

              <div className="overflow-x-auto">

                <table className="w-full text-left">

                  <thead>
                    <tr className="border-b bg-gray-50 text-gray-500 text-sm">
                      <th className="p-4">Route</th>
                      <th className="p-4">Day</th>
                      <th className="p-4">Departure</th>
                      <th className="p-4">Arrival</th>
                      <th className="p-4">Bus</th>
                      <th className="p-4">Status</th>
                    </tr>
                  </thead>

                  <tbody>

                    {recentSchedules.length === 0 ? (
                      <tr>
                        <td
                          colSpan="6"
                          className="p-8 text-center text-gray-500"
                        >
                          No schedules available. Add your first schedule.
                        </td>
                      </tr>
                    ) : (
                      recentSchedules.map((schedule) => (
                        <tr
                          key={schedule.id}
                          className="border-b last:border-0 hover:bg-gray-50 transition"
                        >

                          <td className="p-4 font-medium text-gray-800">
                            {schedule.routeName || 'Unknown Route'}
                          </td>

                          <td className="p-4 text-gray-600">
                            {schedule.day}
                          </td>

                          <td className="p-4 text-gray-600">
                            {schedule.departureTime}
                          </td>

                          <td className="p-4 text-gray-600">
                            {schedule.arrivalTime}
                          </td>

                          <td className="p-4 text-gray-600">
                            {schedule.busNumber || 'Unknown Bus'}
                          </td>

                          <td className="p-4">
                            <span
                              className={`px-3 py-1 rounded-full text-xs font-semibold capitalize ${getStatusStyle(schedule.status)}`}
                            >
                              {schedule.status}
                            </span>
                          </td>

                        </tr>
                      ))
                    )}

                  </tbody>

                </table>

              </div>

            </div>

          </div>
        )}

        {/* Routes */}
        {activePage === 'Routes' && <Routes />}

        {/* Stops */}
        {activePage === 'Stops' && <Stops />}

        {/* Schedules */}
        {activePage === 'Schedules' && <Schedules />}

      </main>

    </div>
  );
}

export default App;