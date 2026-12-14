import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminService, extractApiError } from '../services/api';

export default function AdminDashboardPage() {
  const [stats, setStats] = useState({ totalUsers: 0, totalStores: 0, totalRatings: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    adminService
      .getStats()
      .then((data) => {
        setStats(data.stats);
      })
      .catch((err) => {
        setError(extractApiError(err, 'Failed to load dashboard statistics.'));
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Administrator Dashboard</h1>
          <p className="page-subtitle">Platform overview and quick management links.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loading-state">Loading dashboard statistics...</div>
      ) : (
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-label">Total Users</div>
            <div className="stat-value">{stats.totalUsers}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Stores</div>
            <div className="stat-value">{stats.totalStores}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label">Total Submitted Ratings</div>
            <div className="stat-value">{stats.totalRatings}</div>
          </div>
        </div>
      )}

      <div className="form-row">
        <div className="card">
          <h2 className="card-title">Manage Stores</h2>
          <p className="page-subtitle" style={{ marginBottom: '14px' }}>
            View all registered stores, filter by name, email, or address, and register new stores.
          </p>
          <Link to="/admin/stores" className="btn btn-primary">
            Go to Stores
          </Link>
        </div>

        <div className="card">
          <h2 className="card-title">Manage Users</h2>
          <p className="page-subtitle" style={{ marginBottom: '14px' }}>
            Browse normal users, administrators, and store owners, inspect details, and add new
            accounts.
          </p>
          <Link to="/admin/users" className="btn btn-primary">
            Go to Users
          </Link>
        </div>
      </div>
    </div>
  );
}
