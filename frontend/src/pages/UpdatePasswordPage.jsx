import { useState } from 'react';
import { authService, extractApiError, extractFieldErrors } from '../services/api';
import { validatePassword } from '../utils/validators';

export default function UpdatePasswordPage() {
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '' }));
    setApiError('');
    setSuccessMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const validationErrors = {
      currentPassword: formData.currentPassword ? '' : 'Current password is required.',
      newPassword: validatePassword(formData.newPassword, 'New password'),
      confirmPassword:
        formData.confirmPassword === formData.newPassword
          ? ''
          : 'Confirm password must match the new password.',
    };

    if (Object.values(validationErrors).some(Boolean)) {
      setErrors(validationErrors);
      return;
    }

    setSubmitting(true);
    setApiError('');
    setSuccessMsg('');
    try {
      const res = await authService.updatePassword({
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
      });
      setSuccessMsg(res.message || 'Password updated successfully.');
      setFormData({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      setApiError(extractApiError(err, 'Failed to update password.'));
      const serverErrors = extractFieldErrors(err);
      if (Object.keys(serverErrors).length > 0) {
        setErrors(serverErrors);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container">
      <div className="page-header">
        <div>
          <h1 className="page-title">Update Password</h1>
          <p className="page-subtitle">Change your account password securely.</p>
        </div>
      </div>

      <div className="card" style={{ maxWidth: '500px' }}>
        {apiError && <div className="alert alert-error">{apiError}</div>}
        {successMsg && <div className="alert alert-success">{successMsg}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="current-password" className="form-label">
              Current Password
            </label>
            <input
              id="current-password"
              type="password"
              name="currentPassword"
              className={`form-input ${errors.currentPassword ? 'input-error' : ''}`}
              value={formData.currentPassword}
              onChange={handleChange}
            />
            {errors.currentPassword && <p className="field-error">{errors.currentPassword}</p>}
          </div>

          <div className="form-group">
            <label htmlFor="new-password" className="form-label">
              New Password
            </label>
            <input
              id="new-password"
              type="password"
              name="newPassword"
              className={`form-input ${errors.newPassword ? 'input-error' : ''}`}
              value={formData.newPassword}
              onChange={handleChange}
            />
            <p className="field-hint">
              8–16 characters, at least 1 uppercase letter and 1 special character.
            </p>
            {errors.newPassword && <p className="field-error">{errors.newPassword}</p>}
          </div>

          <div className="form-group">
            <label htmlFor="confirm-password" className="form-label">
              Confirm New Password
            </label>
            <input
              id="confirm-password"
              type="password"
              name="confirmPassword"
              className={`form-input ${errors.confirmPassword ? 'input-error' : ''}`}
              value={formData.confirmPassword}
              onChange={handleChange}
            />
            {errors.confirmPassword && <p className="field-error">{errors.confirmPassword}</p>}
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
