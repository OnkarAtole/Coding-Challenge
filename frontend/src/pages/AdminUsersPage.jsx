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

const INITIAL_FILTERS = { name: '', email: '', address: '', role: '' };

const INITIAL_USER_FORM = {
  name: '',
  email: '',
  password: '',
  address: '',
  role: 'USER',
};

const ROLE_LABELS = {
  ADMIN: 'System Administrator',
  USER: 'Normal User',
  STORE_OWNER: 'Store Owner',
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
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
  const [formData, setFormData] = useState(INITIAL_USER_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [formApiError, setFormApiError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [selectedUser, setSelectedUser] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getUsers({
        ...appliedFilters,
        sortBy,
        sortOrder,
        page,
        limit: 10,
      });
      setUsers(data.users);
      setPagination(data.pagination);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load users.'));
    } finally {
      setLoading(false);
    }
  }, [appliedFilters, sortBy, sortOrder, page]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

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

  const openAddModal = () => {
    setFormData(INITIAL_USER_FORM);
    setFormErrors({});
    setFormApiError('');
    setShowAddModal(true);
  };

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setFormErrors((prev) => ({ ...prev, [name]: '' }));
    setFormApiError('');
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();

    const validationErrors = {
      name: validateName(formData.name),
      email: validateEmail(formData.email),
      password: validatePassword(formData.password),
      address: validateAddress(formData.address),
    };

    if (Object.values(validationErrors).some(Boolean)) {
      setFormErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setFormApiError('');
    try {
      await adminService.createUser({
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        address: formData.address.trim(),
        role: formData.role,
      });
      setShowAddModal(false);
      setSuccessMsg('User created successfully.');
      fetchUsers();
    } catch (err) {
      setFormApiError(extractApiError(err, 'Failed to create user.'));
      const serverErrors = extractFieldErrors(err);
      if (Object.keys(serverErrors).length > 0) {
        setFormErrors(serverErrors);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewDetails = async (userId) => {
    setDetailsLoading(true);
    setSelectedUser({ loading: true });
    try {
      const data = await adminService.getUserDetails(userId);
      setSelectedUser(data.user);
    } catch (err) {
      setSelectedUser(null);
      setError(extractApiError(err, 'Failed to load user details.'));
    } finally {
      setDetailsLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Users Management</h1>
          <p className="page-subtitle">
            View, filter, sort, inspect details, and add new users.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAddModal}>
          + Add New User
        </button>
      </div>

      {successMsg && <div className="alert alert-success">{successMsg}</div>}
      {error && <div className="alert alert-error">{error}</div>}

      <div className="card">
        <form onSubmit={handleFilterSubmit} className="filters-grid">
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="filter-user-name" className="form-label">
              Name
            </label>
            <input
              id="filter-user-name"
              type="text"
              className="form-input"
              value={filters.name}
              onChange={(e) => setFilters((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="Filter by name"
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="filter-user-email" className="form-label">
              Email
            </label>
            <input
              id="filter-user-email"
              type="text"
              className="form-input"
              value={filters.email}
              onChange={(e) => setFilters((prev) => ({ ...prev, email: e.target.value }))}
              placeholder="Filter by email"
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="filter-user-address" className="form-label">
              Address
            </label>
            <input
              id="filter-user-address"
              type="text"
              className="form-input"
              value={filters.address}
              onChange={(e) => setFilters((prev) => ({ ...prev, address: e.target.value }))}
              placeholder="Filter by address"
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label htmlFor="filter-user-role" className="form-label">
              Role
            </label>
            <select
              id="filter-user-role"
              className="form-select"
              value={filters.role}
              onChange={(e) => setFilters((prev) => ({ ...prev, role: e.target.value }))}
            >
              <option value="">All Roles</option>
              <option value="USER">Normal User</option>
              <option value="ADMIN">System Administrator</option>
              <option value="STORE_OWNER">Store Owner</option>
            </select>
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
          <div className="loading-state">Loading users...</div>
        ) : users.length === 0 ? (
          <div className="empty-state">No users found matching your filters.</div>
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
                      label="Role"
                      field="role"
                      sortBy={sortBy}
                      sortOrder={sortOrder}
                      onSort={handleSort}
                    />
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td>{u.name}</td>
                      <td>{u.email}</td>
                      <td>{u.address}</td>
                      <td>
                        <span className={`role-badge role-${u.role.toLowerCase()}`}>
                          {ROLE_LABELS[u.role] || u.role}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => handleViewDetails(u.id)}
                        >
                          View Details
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

      {showAddModal && (
        <Modal title="Add New User" onClose={() => setShowAddModal(false)}>
          {formApiError && <div className="alert alert-error">{formApiError}</div>}
          <form onSubmit={handleCreateUser} noValidate>
            <div className="form-group">
              <label htmlFor="add-user-role" className="form-label">
                Role
              </label>
              <select
                id="add-user-role"
                name="role"
                className="form-select"
                value={formData.role}
                onChange={handleFormChange}
              >
                <option value="USER">Normal User</option>
                <option value="ADMIN">System Administrator</option>
                <option value="STORE_OWNER">Store Owner</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="add-user-name" className="form-label">
                Name
              </label>
              <input
                id="add-user-name"
                type="text"
                name="name"
                className={`form-input ${formErrors.name ? 'input-error' : ''}`}
                value={formData.name}
                onChange={handleFormChange}
                placeholder="Full name (20–60 characters)"
              />
              {formErrors.name && <p className="field-error">{formErrors.name}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="add-user-email" className="form-label">
                Email
              </label>
              <input
                id="add-user-email"
                type="email"
                name="email"
                className={`form-input ${formErrors.email ? 'input-error' : ''}`}
                value={formData.email}
                onChange={handleFormChange}
                placeholder="user@example.com"
              />
              {formErrors.email && <p className="field-error">{formErrors.email}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="add-user-password" className="form-label">
                Password
              </label>
              <input
                id="add-user-password"
                type="password"
                name="password"
                className={`form-input ${formErrors.password ? 'input-error' : ''}`}
                value={formData.password}
                onChange={handleFormChange}
                placeholder="8–16 chars, 1 uppercase, 1 special char"
              />
              {formErrors.password && <p className="field-error">{formErrors.password}</p>}
            </div>

            <div className="form-group">
              <label htmlFor="add-user-address" className="form-label">
                Address
              </label>
              <textarea
                id="add-user-address"
                name="address"
                className={`form-textarea ${formErrors.address ? 'input-error' : ''}`}
                value={formData.address}
                onChange={handleFormChange}
                placeholder="Address (max 400 characters)"
              />
              {formErrors.address && <p className="field-error">{formErrors.address}</p>}
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowAddModal(false)}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Creating...' : 'Create User'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {selectedUser && (
        <Modal title="User Details" onClose={() => setSelectedUser(null)}>
          {detailsLoading || selectedUser.loading ? (
            <div className="loading-state">Loading details...</div>
          ) : (
            <div className="detail-list">
              <div className="detail-item">
                <span className="detail-label">Name</span>
                <span className="detail-value">{selectedUser.name}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Email</span>
                <span className="detail-value">{selectedUser.email}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Address</span>
                <span className="detail-value">{selectedUser.address}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Role</span>
                <span className="detail-value">
                  {ROLE_LABELS[selectedUser.role] || selectedUser.role}
                </span>
              </div>

              {selectedUser.role === 'STORE_OWNER' && (
                <>
                  <div className="detail-item">
                    <span className="detail-label">Owned Store</span>
                    <span className="detail-value">
                      {selectedUser.store ? selectedUser.store.name : 'No store assigned yet'}
                    </span>
                  </div>
                  <div className="detail-item">
                    <span className="detail-label">Store Average Rating</span>
                    <span className="detail-value">
                      {selectedUser.store
                        ? selectedUser.store.totalRatings > 0
                          ? `${Number(selectedUser.store.rating).toFixed(2)} / 5 (${selectedUser.store.totalRatings} ratings)`
                          : 'No ratings yet'
                        : 'N/A'}
                    </span>
                  </div>
                </>
              )}
            </div>
          )}
          <div className="form-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setSelectedUser(null)}
            >
              Close
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
