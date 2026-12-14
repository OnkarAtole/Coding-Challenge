import { useCallback, useEffect, useState } from 'react';
import Pagination from '../components/Pagination';
import SortHeader from '../components/SortHeader';
import { extractApiError, ownerService } from '../services/api';

export default function OwnerDashboardPage() {
  const [store, setStore] = useState(null);
  const [averageRating, setAverageRating] = useState(0);
  const [totalRatings, setTotalRatings] = useState(0);
  const [ratings, setRatings] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [sortBy, setSortBy] = useState('updated_at');
  const [sortOrder, setSortOrder] = useState('DESC');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await ownerService.getDashboard({
        sortBy,
        sortOrder,
        page,
        limit: 10,
      });
      setStore(data.store);
      setAverageRating(data.averageRating);
      setTotalRatings(data.totalRatings);
      setRatings(data.ratings);
      setPagination(data.pagination);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load store owner dashboard.'));
    } finally {
      setLoading(false);
    }
  }, [sortBy, sortOrder, page]);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'ASC' ? 'DESC' : 'ASC'));
    } else {
      setSortBy(field);
      setSortOrder('ASC');
    }
    setPage(1);
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Store Owner Dashboard</h1>
          <p className="page-subtitle">View your store&apos;s average rating and customer feedback.</p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loading-state">Loading your store dashboard...</div>
      ) : !store ? (
        <div className="card">
          <div className="empty-state">
            No store is currently assigned to your account. Please contact a System Administrator.
          </div>
        </div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Store Name</div>
              <div style={{ fontSize: '18px', fontWeight: 600 }}>{store.name}</div>
              <div className="page-subtitle" style={{ marginTop: '4px' }}>
                {store.address}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Average Rating</div>
              <div className="stat-value">
                {totalRatings > 0 ? `${Number(averageRating).toFixed(2)} / 5` : 'No ratings'}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Ratings Received</div>
              <div className="stat-value">{totalRatings}</div>
            </div>
          </div>

          <div className="card">
            <h2 className="card-title">Users Who Rated Your Store</h2>
            {ratings.length === 0 ? (
              <div className="empty-state">No users have submitted ratings for your store yet.</div>
            ) : (
              <>
                <div className="table-responsive">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <SortHeader
                          label="User Name"
                          field="name"
                          sortBy={sortBy}
                          sortOrder={sortOrder}
                          onSort={handleSort}
                        />
                        <SortHeader
                          label="Email"
                          field="email"
                          sortBy={sortBy}
                          sortOrder={sortOrder}
                          onSort={handleSort}
                        />
                        <SortHeader
                          label="Rating"
                          field="rating"
                          sortBy={sortBy}
                          sortOrder={sortOrder}
                          onSort={handleSort}
                        />
                        <SortHeader
                          label="Last Updated"
                          field="updated_at"
                          sortBy={sortBy}
                          sortOrder={sortOrder}
                          onSort={handleSort}
                        />
                      </tr>
                    </thead>
                    <tbody>
                      {ratings.map((item) => (
                        <tr key={item.id}>
                          <td>{item.user_name}</td>
                          <td>{item.user_email}</td>
                          <td>
                            <span className="rating-text">{item.rating} / 5</span>
                          </td>
                          <td>{new Date(item.updated_at).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <Pagination pagination={pagination} onPageChange={setPage} />
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
