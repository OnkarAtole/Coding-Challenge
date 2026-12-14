const { query } = require('../config/db');

const ADMIN_STORE_SORT_COLUMNS = {
  name: 's.name',
  email: 's.email',
  address: 's.address',
  rating: 'average_rating',
  created_at: 's.created_at',
};

const USER_STORE_SORT_COLUMNS = {
  name: 's.name',
  address: 's.address',
  rating: 'average_rating',
  user_rating: 'user_rating',
};

function getSortDirection(sortOrder) {
  return String(sortOrder).toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
}

async function createStore({ name, email, address, ownerId = null }, dbClient = null) {
  const exec = dbClient ? dbClient.query.bind(dbClient) : query;
  const result = await exec(
    `INSERT INTO stores (name, email, address, owner_id)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, address, owner_id, created_at`,
    [name.trim(), email.trim().toLowerCase(), address.trim(), ownerId]
  );
  return result.rows[0];
}

async function findById(id) {
  const result = await query(
    `SELECT id, name, email, address, owner_id, created_at
     FROM stores
     WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

async function findByOwnerId(ownerId) {
  const result = await query(
    `SELECT id, name, email, address, owner_id, created_at
     FROM stores
     WHERE owner_id = $1`,
    [ownerId]
  );
  return result.rows[0] || null;
}

async function getStoresForAdmin({
  name = '',
  email = '',
  address = '',
  sortBy = 'name',
  sortOrder = 'ASC',
  page = 1,
  limit = 10,
}) {
  const conditions = [];
  const params = [];

  if (name.trim()) {
    params.push(`%${name.trim()}%`);
    conditions.push(`s.name ILIKE $${params.length}`);
  }
  if (email.trim()) {
    params.push(`%${email.trim()}%`);
    conditions.push(`s.email ILIKE $${params.length}`);
  }
  if (address.trim()) {
    params.push(`%${address.trim()}%`);
    conditions.push(`s.address ILIKE $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderCol = ADMIN_STORE_SORT_COLUMNS[sortBy] || ADMIN_STORE_SORT_COLUMNS.name;
  const orderDir = getSortDirection(sortOrder);

  const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const offset = (safePage - 1) * safeLimit;

  const countResult = await query(
    `SELECT COUNT(*)::int AS total FROM stores s ${whereClause}`,
    params
  );
  const total = countResult.rows[0].total;

  const dataParams = [...params, safeLimit, offset];
  const dataResult = await query(
    `SELECT
       s.id,
       s.name,
       s.email,
       s.address,
       s.owner_id,
       u.name AS owner_name,
       u.email AS owner_email,
       COALESCE(ROUND(AVG(r.rating), 2), 0)::float AS average_rating,
       COUNT(r.id)::int AS total_ratings,
       s.created_at
     FROM stores s
     LEFT JOIN users u ON u.id = s.owner_id
     LEFT JOIN ratings r ON r.store_id = s.id
     ${whereClause}
     GROUP BY s.id, u.id
     ORDER BY ${orderCol} ${orderDir}, s.id ASC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return {
    stores: dataResult.rows,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit) || 1,
    },
  };
}

async function getStoresForUser(
  userId,
  {
    name = '',
    address = '',
    sortBy = 'name',
    sortOrder = 'ASC',
    page = 1,
    limit = 10,
  }
) {
  const conditions = [];
  const params = [userId];

  if (name.trim()) {
    params.push(`%${name.trim()}%`);
    conditions.push(`s.name ILIKE $${params.length}`);
  }
  if (address.trim()) {
    params.push(`%${address.trim()}%`);
    conditions.push(`s.address ILIKE $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderCol = USER_STORE_SORT_COLUMNS[sortBy] || USER_STORE_SORT_COLUMNS.name;
  const orderDir = getSortDirection(sortOrder);

  const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const offset = (safePage - 1) * safeLimit;

  const countParams = params.slice(1);
  const countConditions = conditions.map((cond, idx) => cond.replace(`$${idx + 2}`, `$${idx + 1}`));
  const countWhere = countConditions.length > 0 ? `WHERE ${countConditions.join(' AND ')}` : '';

  const countResult = await query(
    `SELECT COUNT(*)::int AS total FROM stores s ${countWhere}`,
    countParams
  );
  const total = countResult.rows[0].total;

  const dataParams = [...params, safeLimit, offset];
  const dataResult = await query(
    `SELECT
       s.id,
       s.name,
       s.address,
       COALESCE(ROUND(AVG(r.rating), 2), 0)::float AS average_rating,
       COUNT(r.id)::int AS total_ratings,
       ur.rating::int AS user_rating
     FROM stores s
     LEFT JOIN ratings r ON r.store_id = s.id
     LEFT JOIN ratings ur ON ur.store_id = s.id AND ur.user_id = $1
     ${whereClause}
     GROUP BY s.id, ur.rating
     ORDER BY ${orderCol} ${orderDir} NULLS LAST, s.id ASC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return {
    stores: dataResult.rows,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit) || 1,
    },
  };
}

module.exports = {
  createStore,
  findById,
  findByOwnerId,
  getStoresForAdmin,
  getStoresForUser,
};
