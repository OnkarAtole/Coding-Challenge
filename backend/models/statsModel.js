const { query } = require('../config/db');

async function getDashboardStats() {
  const result = await query(`
    SELECT
      (SELECT COUNT(*)::int FROM users) AS total_users,
      (SELECT COUNT(*)::int FROM stores) AS total_stores,
      (SELECT COUNT(*)::int FROM ratings) AS total_ratings
  `);
  return result.rows[0];
}

module.exports = {
  getDashboardStats,
};
