import { useCallback, useEffect, useState } from 'react';
import Modal from '../components/Modal';
import Pagination from '../components/Pagination';
import SortHeader from '../components/SortHeader';
import { adminService, extractApiError, extractFieldErrors } from '../services/api';
import {
  validateAddress,
  validateEmail,
  validateName,
  validatePassword,
} from '../utils/validators';

const INITIAL_FILTERS = { name: '', email: '', address: '' };

const INITIAL_STORE_FORM = {
  name: '',
  email: '',
  address: '',
  ownerMode: 'none', // 'none' | 'existing' | 'new'
  ownerId: '',
  ownerName: '',
  ownerEmail: '',
  ownerAddress: '',
  ownerPassword: '',
};

export default function AdminStoresPage() {
  const [stores, setStores] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [appliedFilters, setAppliedFilters] = useState(INITIAL_FILTERS);
  const [sortBy, setSortBy] = useState('name');
  const [sortOrder, setSortOrder] = useState('ASC');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [showAddModal, setShowAddModal] = useState(false);
  const [storeOwners, setStoreOwners] = useState([]);
  const [formData, setFormData] = useState(INITIAL_STORE_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [formApiError, setFormApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchStores = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getStores({
        ...appliedFilters,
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
  }, [appliedFilters, sortBy, sortOrder, page]);

  useEffect(() => {
    fetchStores();
  }, [fetchStores]);

  const openAddModal = async () => {
    setFormData(INITIAL_STORE_FORM);
    setFormErrors({});
    setFormApiError('');
    setShowAddModal(true);
    try {
      const data = await adminService.getStoreOwners();
      setStoreOwners(data.owners.filter((o) => !o.assigned_store_id));
    } catch {
      setStoreOwners([]);
    }
  };

  const handleSort = (field) => {
    if (sortBy === field) {
      setSortOrder((prev) => (prev === 'ASC' ? 'DESC' : 'ASC'));
    } else {
      setSortBy(field);
      setSortOrder('ASC');
    }
    setPage(1);
  };

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    setAppliedFilters(filters);
    setPage(1);
  };

  const handleClearFilters = () => {
    setFilters(INITIAL_FILTERS);
    setAppliedFilters(INITIAL_FILTERS);
    setPage(1);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setFormErrors((prev) => ({ ...prev, [name]: '' }));
    setFormApiError('');
  };

  const handleCreateStore = async (e) => {
    e.preventDefault();

    const validationErrors = {
      name: validateName(formData.name, 'Store name'),
      email: validateEmail(formData.email, 'Store email'),
      address: validateAddress(formData.address, 'Store address'),
    };

    if (formData.ownerMode === 'existing' && !formData.ownerId) {
      validationErrors.ownerId = 'Please select a store owner.';
    }

    if (formData.ownerMode === 'new') {
      validationErrors.ownerName = validateName(formData.ownerName, 'Owner name');
      validationErrors.ownerEmail = validateEmail(formData.ownerEmail, 'Owner email');
      validationErrors.ownerAddress = validateAddress(formData.ownerAddress, 'Owner address');
      validationErrors.ownerPassword = validatePassword(formData.ownerPassword, 'Owner password');
    }

    if (Object.values(validationErrors).some(Boolean)) {
      setFormErrors(validationErrors);
      return;
    }

    const payload = {
      name: formData.name.trim(),
      email: formData.email.trim(),
      address: formData.address.trim(),
    };

    if (formData.ownerMode === 'existing') {
      payload.ownerId = Number(formData.ownerId);
    } else if (formData.ownerMode === 'new') {
      payload.newOwner = {
        name: formData.ownerName.trim(),
        email: formData.ownerEmail.trim(),
        address: formData.ownerAddress.trim(),
        password: formData.ownerPassword,
      };
    }

    setSubmitting(true);
    setFormApiError('');
    try {
      await adminService.createStore(payload);
      setShowAddModal(false);
      setSuccessMsg('Store added successfully.');
      fetchStores();
    } catch (err) {
      setFormApiError(extractApiError(err, 'Failed to add store.'));
      const serverErrors = extractFieldErrors(err);
      if (Object.keys(serverErrors).length > 0) {
        setFormErrors(serverErrors);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Stores Management</h1>
          <p className="page-subtitle">View, filter, sort, and add registered stores.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          + Add New Store
        </button>
      </div>

      {successMsg && <div className="alert alert-success">{successMsg}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <form onSubmit={handleFilterSubmit} className="filters-grid">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="filter-store-name" className="form-label">
              Name
            </label>
            <input
              id="filter-store-name"
              type="text"
              className="form-input"
              value={filters.name}
              onChange={(e) => setFilters((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="Filter by store name"
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="filter-store-email" className="form-label">
              Email
            </label>
            <input
              id="filter-store-email"
              type="text"
              className="form-input"
              value={filters.email}
              onChange={(e) => setFilters((prev) => ({ ...prev, email: e.target.value }))}
              placeholder="Filter by store email"
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="filter-store-address" className="form-label">
              Address
            </label>
            <input
              id="filter-store-address"
              type="text"
              className="form-input"
              value={filters.address}
              onChange={(e) => setFilters((prev) => ({ ...prev, address: e.target.value }))}
              placeholder="Filter by store address"
            />
          </div>
          <div className="filter-actions">
            <button type="submit" className="btn btn-primary">
              Apply Filters
            </button>
            <button type="button" className="btn btn-secondary" onClick={handleClearFilters}>
              Clear
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        {loading ? (
          <div className="loading-state">Loading stores...</div>
        ) : stores.length === 0 ? (
          <div className="empty-state">No stores found matching your filters.</div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <SortHeader
                      label="Name"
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
                      label="Address"
                      field="address"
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
                    <th>Store Owner</th>
                  </tr>
                </thead>
                <tbody>
                  {stores.map((store) => (
                    <tr key={store.id}>
                      <td>{store.name}</td>
                      <td>{store.email}</td>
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
                        {store.owner_name ? (
                          <span>
                            {store.owner_name}
                            <br />
                            <small className="rating-muted">{store.owner_email}</small>
                          </span>
                        ) : (
                          <span className="rating-muted">Unassigned</span>
                        )}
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

      {showAddModal && (
        <Modal title="Add New Store" onClose={() => setShowAddModal(false)}>
          {formApiError && <div className="alert alert-error">{formApiError}</div>}
          <form onSubmit={handleCreateStore} noValidate>
            <div className="form-group">
              <label htmlFor="store-name" className="form-label">
                Store Name
              </label>
              <input
                id="store-name"
                type="text"
                name="name"
                className={`form-input ${formErrors.name ? 'input-error' : ''}`}
                value={formData.name}
                onChange={handleFormChange}
                placeholder="Store name (20–60 characters)"
              />
              {formErrors.name && <p className="field-error">{formErrors.name}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="store-email" className="form-label">
                Store Email
              </label>
              <input
                id="store-email"
                type="email"
                name="email"
                className={`form-input ${formErrors.email ? 'input-error' : ''}`}
                value={formData.email}
                onChange={handleFormChange}
                placeholder="store@example.com"
              />
              {formErrors.email && <p className="field-error">{formErrors.email}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="store-address" className="form-label">
                Store Address
              </label>
              <textarea
                id="store-address"
                name="address"
                className={`form-textarea ${formErrors.address ? 'input-error' : ''}`}
                value={formData.address}
                onChange={handleFormChange}
                placeholder="Store address (max 400 characters)"
              />
              {formErrors.address && <p className="field-error">{formErrors.address}</p>}
            </div>

            <hr className="section-divider" />

            <div className="form-group">
              <label htmlFor="owner-mode" className="form-label">
                Store Owner Assignment
              </label>
              <select
                id="owner-mode"
                name="ownerMode"
                className="form-select"
                value={formData.ownerMode}
                onChange={handleFormChange}
              >
                <option value="none">Leave unassigned for now</option>
                <option value="existing">Assign an existing Store Owner</option>
                <option value="new">Create a new Store Owner account</option>
              </select>
            </div>

            {formData.ownerMode === 'existing' && (
              <div className="form-group">
                <label htmlFor="owner-id" className="form-label">
                  Select Store Owner
                </label>
                <select
                  id="owner-id"
                  name="ownerId"
                  className={`form-select ${formErrors.ownerId ? 'input-error' : ''}`}
                  value={formData.ownerId}
                  onChange={handleFormChange}
                >
                  <option value="">-- Choose a Store Owner --</option>
                  {storeOwners.map((owner) => (
                    <option key={owner.id} value={owner.id}>
                      {owner.name} ({owner.email})
                    </option>
                  ))}
                </select>
                {storeOwners.length === 0 && (
                  <p className="field-hint">
                    No unassigned Store Owners found. You can create a new Store Owner below.
                  </p>
                )}
                {formErrors.ownerId && <p className="field-error">{formErrors.ownerId}</p>}
              </div>
            )}

            {formData.ownerMode === 'new' && (
              <>
                <div className="form-group">
                  <label htmlFor="owner-name" className="form-label">
                    Owner Name
                  </label>
                  <input
                    id="owner-name"
                    type="text"
                    name="ownerName"
                    className={`form-input ${formErrors.ownerName ? 'input-error' : ''}`}
                    value={formData.ownerName}
                    onChange={handleFormChange}
                    placeholder="Owner full name (20–60 characters)"
                  />
                  {formErrors.ownerName && <p className="field-error">{formErrors.ownerName}</p>}
                </div>

                <div className="form-group">
                  <label htmlFor="owner-email" className="form-label">
                    Owner Email
                  </label>
                  <input
                    id="owner-email"
                    type="email"
                    name="ownerEmail"
                    className={`form-input ${formErrors.ownerEmail ? 'input-error' : ''}`}
                    value={formData.ownerEmail}
                    onChange={handleFormChange}
                    placeholder="owner@example.com"
                  />
                  {formErrors.ownerEmail && <p className="field-error">{formErrors.ownerEmail}</p>}
                </div>

                <div className="form-group">
                  <label htmlFor="owner-address" className="form-label">
                    Owner Address
                  </label>
                  <textarea
                    id="owner-address"
                    name="ownerAddress"
                    className={`form-textarea ${formErrors.ownerAddress ? 'input-error' : ''}`}
                    value={formData.ownerAddress}
                    onChange={handleFormChange}
                    placeholder="Owner address (max 400 characters)"
                  />
                  {formErrors.ownerAddress && (
                    <p className="field-error">{formErrors.ownerAddress}</p>
                  )}
                </div>

                <div className="form-group">
                  <label htmlFor="owner-password" className="form-label">
                    Owner Password
                  </label>
                  <input
                    id="owner-password"
                    type="password"
                    name="ownerPassword"
                    className={`form-input ${formErrors.ownerPassword ? 'input-error' : ''}`}
                    value={formData.ownerPassword}
                    onChange={handleFormChange}
                    placeholder="8–16 chars, 1 uppercase, 1 special char"
                  />
                  {formErrors.ownerPassword && (
                    <p className="field-error">{formErrors.ownerPassword}</p>
                  )}
                </div>
              </>
            )}

            <div className="form-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowAddModal(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : 'Create Store'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
