import { useCallback, useEffect, useState } from 'react';
import Modal from '../components/Modal';
import Pagination from '../components/Pagination';
import RatingSelector from '../components/RatingSelector';
import SortHeader from '../components/SortHeader';
import { extractApiError, userService } from '../services/api';
import { validateRating } from '../utils/validators';

const INITIAL_SEARCH = { name: '', address: '' };

export default function UserStoresPage() {
  const [stores, setStores] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [search, setSearch] = useState(INITIAL_SEARCH);
  const [appliedSearch, setAppliedSearch] = useState(INITIAL_SEARCH);
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('ASC');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [ratingModalStore, setRatingModalStore] = useState(null);
  const [selectedRating, setSelectedRating] = useState(5);
  const [ratingError, setRatingError] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);

  const fetchStores = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await userService.getStores({
        ...appliedSearch,
        sortBy,
        sortOrder,
        page,
        limit: 10,
      });
      setStores(data.stores);
      setPagination(data.pagination);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load stores.'));
    } finally {
      setLoading(false);
    }
  }, [appliedSearch, sortBy, sortOrder, page]);

  useEffect(() => {
    fetchStores();
  }, [fetchStores]);

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'ASC' ? 'DESC' : 'ASC'));
    } else {
      setSortBy(field);
      setSortOrder('ASC');
    }
    setPage(1);
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setAppliedSearch(search);
    setPage(1);
  };

  const handleClearSearch = () => {
    setSearch(INITIAL_SEARCH);
    setAppliedSearch(INITIAL_SEARCH);
    setPage(1);
  };

  const openRatingModal = (store) => {
    setRatingModalStore(store);
    setSelectedRating(store.user_rating || 5);
    setRatingError('');
  };

  const handleSubmitRating = async (e) => {
    e.preventDefault();
    const validationErr = validateRating(selectedRating);
    if (validationErr) {
      setRatingError(validationErr);
      return;
    }

    setSubmittingRating(true);
    setRatingError('');
    try {
      const isModify = Boolean(ratingModalStore.user_rating);
      if (isModify) {
        await userService.updateRating(ratingModalStore.id, selectedRating);
        setSuccessMsg(`Updated your rating for "${ratingModalStore.name}" to ${selectedRating} / 5.`);
      } else {
        await userService.submitRating(ratingModalStore.id, selectedRating);
        setSuccessMsg(
          `Submitted your rating for "${ratingModalStore.name}" (${selectedRating} / 5).`
        );
      }
      setRatingModalStore(null);
      fetchStores();
    } catch (err) {
      setRatingError(extractApiError(err, 'Failed to save rating.'));
    } finally {
      setSubmittingRating(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Registered Stores</h1>
          <p className="page-subtitle">Search stores and submit or update your ratings (1–5).</p>
        </div>
      </div>

      {successMsg && <div className="alert alert-success">{successMsg}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <form onSubmit={handleSearchSubmit} className="filters-grid">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="search-store-name" className="form-label">
              Search by Store Name
            </label>
            <input
              id="search-store-name"
              type="text"
              className="form-input"
              value={search.name}
              onChange={(e) => setSearch((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="Enter store name"
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="search-store-address" className="form-label">
              Search by Store Address
            </label>
            <input
              id="search-store-address"
              type="text"
              className="form-input"
              value={search.address}
              onChange={(e) => setSearch((prev) => ({ ...prev, address: e.target.value }))}
              placeholder="Enter store address"
            />
          </div>
          <div className="filter-actions">
            <button type="submit" className="btn btn-primary">
              Search
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleClearSearch}>
              Reset
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading-state">Loading stores...</div>
        ) : stores.length === 0 ? (
          <div className="empty-state">No stores found matching your search.</div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <SortHeader
                      label="Store Name"
                      field="name"
                      sortBy={sortBy}
                      sortOrder={sortOrder}
                      onSort={handleSort}
                    />
                    <SortHeader
                      label="Address"
                      field="address"
                      sortBy={sortBy}
                      sortOrder={sortOrder}
                      onSort={handleSort}
                    />
                    <SortHeader
                      label="Overall Rating"
                      field="rating"
                      sortBy={sortBy}
                      sortOrder={sortOrder}
                      onSort={handleSort}
                    />
                    <SortHeader
                      label="Your Rating"
                      field="user_rating"
                      sortBy={sortBy}
                      sortOrder={sortOrder}
                      onSort={handleSort}
                    />
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {stores.map((store) => (
                    <tr key={store.id}>
                      <td>{store.name}</td>
                      <td>{store.address}</td>
                      <td>
                        {store.total_ratings > 0 ? (
                          <span className="rating-text">
                            {Number(store.average_rating).toFixed(2)} / 5 ({store.total_ratings})
                          </span>
                        ) : (
                          <span className="rating-muted">No ratings yet</span>
                        )}
                      </td>
                      <td>
                        {store.user_rating ? (
                          <span className="rating-text">{store.user_rating} / 5</span>
                        ) : (
                          <span className="rating-muted">Not rated</span>
                        )}
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            store.user_rating ? 'btn-secondary' : 'btn-primary'
                          }`}
                          onClick={() => openRatingModal(store)}
                        >
                          {store.user_rating ? 'Modify Rating' : 'Submit Rating'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination pagination={pagination} onPageChange={setPage} />
          </>
        )}
      </div>

      {ratingModalStore && (
        <Modal
          title={
            ratingModalStore.user_rating
              ? `Modify Rating — ${ratingModalStore.name}`
              : `Submit Rating — ${ratingModalStore.name}`
          }
          onClose={() => setRatingModalStore(null)}
        >
          {ratingError && <div className="alert alert-error">{ratingError}</div>}
          <form onSubmit={handleSubmitRating}>
            <p className="page-subtitle" style={{ marginBottom: '14px' }}>
              Select a rating from 1 (lowest) to 5 (highest).
            </p>

            <div className="form-group">
              <label className="form-label">Your Rating</label>
              <RatingSelector value={selectedRating} onChange={setSelectedRating} />
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setRatingModalStore(null)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submittingRating}>
                {submittingRating
                  ? 'Saving...'
                  : ratingModalStore.user_rating
                  ? 'Update Rating'
                  : 'Submit Rating'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
