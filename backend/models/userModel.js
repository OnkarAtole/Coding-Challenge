const { query } = require('../config/db');

const USER_SORT_COLUMNS = {
  name: 'u.name',
  email: 'u.email',
  address: 'u.address',
  role: 'u.role',
  created_at: 'u.created_at',
};

function getSortDirection(sortOrder) {
  return String(sortOrder).toUpperCase() === 'DESC' ? 'DESC' : 'ASC';
}

async function findByEmail(email) {
  const result = await query(
    `SELECT id, name, email, password_hash, address, role, created_at
     FROM users
     WHERE LOWER(email) = LOWER($1)`,
    [email]
  );
  return result.rows[0] || null;
}

async function findById(id) {
  const result = await query(
    `SELECT id, name, email, address, role, created_at
     FROM users
     WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

async function findByIdWithPassword(id) {
  const result = await query(
    `SELECT id, name, email, password_hash, address, role
     FROM users
     WHERE id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

async function createUser({ name, email, passwordHash, address, role }, dbClient = null) {
  const exec = dbClient ? dbClient.query.bind(dbClient) : query;
  const result = await exec(
    `INSERT INTO users (name, email, password_hash, address, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, email, address, role, created_at`,
    [name.trim(), email.trim().toLowerCase(), passwordHash, address.trim(), role]
  );
  return result.rows[0];
}

async function updatePassword(id, passwordHash) {
  await query(
    `UPDATE users
     SET password_hash = $1, updated_at = CURRENT_TIMESTAMP
     WHERE id = $2`,
    [passwordHash, id]
  );
}

async function getUsers({
  name = '',
  email = '',
  address = '',
  role = '',
  sortBy = 'name',
  sortOrder = 'ASC',
  page = 1,
  limit = 10,
}) {
  const conditions = [];
  const params = [];

  if (name.trim()) {
    params.push(`%${name.trim()}%`);
    conditions.push(`u.name ILIKE $${params.length}`);
  }
  if (email.trim()) {
    params.push(`%${email.trim()}%`);
    conditions.push(`u.email ILIKE $${params.length}`);
  }
  if (address.trim()) {
    params.push(`%${address.trim()}%`);
    conditions.push(`u.address ILIKE $${params.length}`);
  }
  if (role.trim()) {
    params.push(role.trim());
    conditions.push(`u.role = $${params.length}`);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const orderCol = USER_SORT_COLUMNS[sortBy] || USER_SORT_COLUMNS.name;
  const orderDir = getSortDirection(sortOrder);

  const safeLimit = Math.min(Math.max(Number(limit) || 10, 1), 100);
  const safePage = Math.max(Number(page) || 1, 1);
  const offset = (safePage - 1) * safeLimit;

  const countResult = await query(
    `SELECT COUNT(*)::int AS total FROM users u ${whereClause}`,
    params
  );
  const total = countResult.rows[0].total;

  const dataParams = [...params, safeLimit, offset];
  const dataResult = await query(
    `SELECT
       u.id,
       u.name,
       u.email,
       u.address,
       u.role,
       u.created_at,
       s.id AS store_id,
       s.name AS store_name,
       COALESCE(ROUND(AVG(r.rating), 2), 0)::float AS store_rating,
       COUNT(r.id)::int AS store_total_ratings
     FROM users u
     LEFT JOIN stores s ON s.owner_id = u.id
     LEFT JOIN ratings r ON r.store_id = s.id
     ${whereClause}
     GROUP BY u.id, s.id
     ORDER BY ${orderCol} ${orderDir}, u.id ASC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return {
    users: dataResult.rows,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit) || 1,
    },
  };
}

async function getUserDetailsById(id) {
  const result = await query(
    `SELECT
       u.id,
       u.name,
       u.email,
       u.address,
       u.role,
       u.created_at,
       s.id AS store_id,
       s.name AS store_name,
       s.email AS store_email,
       s.address AS store_address,
       COALESCE(ROUND(AVG(r.rating), 2), 0)::float AS store_rating,
       COUNT(r.id)::int AS store_total_ratings
     FROM users u
     LEFT JOIN stores s ON s.owner_id = u.id
     LEFT JOIN ratings r ON r.store_id = s.id
     WHERE u.id = $1
     GROUP BY u.id, s.id`,
    [id]
  );

  return result.rows[0] || null;
}

async function getStoreOwners() {
  const result = await query(
    `SELECT
       u.id,
       u.name,
       u.email,
       s.id AS assigned_store_id,
       s.name AS assigned_store_name
     FROM users u
     LEFT JOIN stores s ON s.owner_id = u.id
     WHERE u.role = 'STORE_OWNER'
     ORDER BY u.name ASC`
  );
  return result.rows;
}

module.exports = {
  findByEmail,
  findById,
  findByIdWithPassword,
  createUser,
  updatePassword,
  getUsers,
  getUserDetailsById,
  getStoreOwners,
};
