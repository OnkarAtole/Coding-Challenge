const { query } = require('../config/db');

const OWNER_RATING_SORT_COLUMNS = {
  name: 'u.name',
  email: 'u.email',
  rating: 'r.rating',
  updated_at: 'r.updated_at',
};

function getSortDirection(sortOrder) {
  return String(sortOrder).toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
}

async function findRating(userId, storeId) {
  const result = await query(
    `SELECT id, user_id, store_id, rating, created_at, updated_at
     FROM ratings
     WHERE user_id = $1 AND store_id = $2`,
    [userId, storeId]
  );
  return result.rows[0] || null;
}

async function createRating({ userId, storeId, rating }) {
  const result = await query(
    `INSERT INTO ratings (user_id, store_id, rating)
     VALUES ($1, $2, $3)
     RETURNING id, user_id, store_id, rating, created_at, updated_at`,
    [userId, storeId, rating]
  );
  return result.rows[0];
}

async function updateRating({ userId, storeId, rating }) {
  const result = await query(
    `UPDATE ratings
     SET rating = $1, updated_at = CURRENT_TIMESTAMP
     WHERE user_id = $2 AND store_id = $3
     RETURNING id, user_id, store_id, rating, created_at, updated_at`,
    [rating, userId, storeId]
  );
  return result.rows[0] || null;
}

async function getStoreRatingSummary(storeId) {
  const result = await query(
    `SELECT
       COALESCE(ROUND(AVG(rating), 2), 0)::float AS average_rating,
       COUNT(*)::int AS total_ratings
     FROM ratings
     WHERE store_id = $1`,
    [storeId]
  );
  return result.rows[0];
}

async function getRatingsByStoreId(
  storeId,
  { sortBy = 'updated_at', sortOrder = 'DESC', page = 1, limit = 10 }
) {
  const orderCol = OWNER_RATING_SORT_COLUMNS[sortBy] || OWNER_RATING_SORT_COLUMNS.updated_at;
  const orderDir = getSortDirection(sortOrder);

  const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const offset = (safePage - 1) * safeLimit;

  const countResult = await query(
    `SELECT COUNT(*)::int AS total FROM ratings WHERE store_id = $1`,
    [storeId]
  );
  const total = countResult.rows[0].total;

  const dataResult = await query(
    `SELECT
       r.id,
       r.rating,
       r.created_at,
       r.updated_at,
       u.id AS user_id,
       u.name AS user_name,
       u.email AS user_email,
       u.address AS user_address
     FROM ratings r
     JOIN users u ON u.id = r.user_id
     WHERE r.store_id = $1
     ORDER BY ${orderCol} ${orderDir}, r.id ASC
     LIMIT $2 OFFSET $3`,
    [storeId, safeLimit, offset]
  );

  return {
    ratings: dataResult.rows,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit) || 1,
    },
  };
}

module.exports = {
  findRating,
  createRating,
  updateRating,
  getStoreRatingSummary,
  getRatingsByStoreId,
};
