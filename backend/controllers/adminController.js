const bcrypt = require('bcryptjs');
const { getClient } = require('../config/db');
const statsModel = require('../models/statsModel');
const userModel = require('../models/userModel');
const storeModel = require('../models/storeModel');
const AppError = require('../utils/AppError');
const {
  validateName,
  validateEmail,
  validateAddress,
  validatePassword,
  validateRole,
  collectErrors,
} = require('../utils/validators');

async function getDashboardStats(req, res, next) {
  try {
    const stats = await statsModel.getDashboardStats();
    res.status(200).json({
      success: true,
      stats: {
        totalUsers: stats.total_users,
        totalStores: stats.total_stores,
        totalRatings: stats.total_ratings,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listUsers(req, res, next) {
  try {
    const { name, email, address, role, sortBy, sortOrder, page, limit } = req.query;
    const result = await userModel.getUsers({
      name,
      email,
      address,
      role,
      sortBy,
      sortOrder,
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      users: result.users,
      pagination: result.pagination,
    });
  } catch (err) {
    next(err);
  }
}

async function getUserDetails(req, res, next) {
  try {
    const userId = Number(req.params.id);
    if (!Number.isInteger(userId) || userId <= 0) {
      return next(new AppError('Invalid user ID.', 400));
    }

    const user = await userModel.getUserDetailsById(userId);
    if (!user) {
      return next(new AppError('User not found.', 404));
    }

    const responseUser = {
      id: user.id,
      name: user.name,
      email: user.email,
      address: user.address,
      role: user.role,
      created_at: user.created_at,
    };

    if (user.role === 'STORE_OWNER') {
      responseUser.store = user.store_id
        ? {
            id: user.store_id,
            name: user.store_name,
            email: user.store_email,
            address: user.store_address,
            rating: user.store_rating,
            totalRatings: user.store_total_ratings,
          }
        : null;
    }

    res.status(200).json({
      success: true,
      user: responseUser,
    });
  } catch (err) {
    next(err);
  }
}

async function createUser(req, res, next) {
  try {
    const { name, email, password, address, role = 'USER' } = req.body;

    const errors = collectErrors({
      name: validateName(name),
      email: validateEmail(email),
      password: validatePassword(password),
      address: validateAddress(address),
      role: validateRole(role),
    });

    if (errors) {
      return next(new AppError('Validation failed. Please check your input.', 400, errors));
    }

    const existing = await userModel.findByEmail(email.trim());
    if (existing) {
      return next(new AppError('An account with this email already exists.', 409));
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const createdUser = await userModel.createUser({
      name,
      email,
      passwordHash,
      address,
      role,
    });

    res.status(201).json({
      success: true,
      message: 'User created successfully.',
      user: createdUser,
    });
  } catch (err) {
    next(err);
  }
}

async function listStores(req, res, next) {
  try {
    const { name, email, address, sortBy, sortOrder, page, limit } = req.query;
    const result = await storeModel.getStoresForAdmin({
      name,
      email,
      address,
      sortBy,
      sortOrder,
      page,
      limit,
    });

    res.status(200).json({
      success: true,
      stores: result.stores,
      pagination: result.pagination,
    });
  } catch (err) {
    next(err);
  }
}

async function listStoreOwners(req, res, next) {
  try {
    const owners = await userModel.getStoreOwners();
    res.status(200).json({
      success: true,
      owners,
    });
  } catch (err) {
    next(err);
  }
}

async function createStore(req, res, next) {
  const client = await getClient();
  try {
    const { name, email, address, ownerId, newOwner } = req.body;

    const validationChecks = {
      name: validateName(name, 'Store name'),
      email: validateEmail(email, 'Store email'),
      address: validateAddress(address, 'Store address'),
    };

    if (newOwner) {
      validationChecks.ownerName = validateName(newOwner.name, 'Owner name');
      validationChecks.ownerEmail = validateEmail(newOwner.email, 'Owner email');
      validationChecks.ownerAddress = validateAddress(newOwner.address, 'Owner address');
      validationChecks.ownerPassword = validatePassword(newOwner.password, 'Owner password');
    }

    const errors = collectErrors(validationChecks);
    if (errors) {
      return next(new AppError('Validation failed. Please check your input.', 400, errors));
    }

    await client.query('BEGIN');

    let resolvedOwnerId = null;

    if (newOwner) {
      const existingOwner = await userModel.findByEmail(newOwner.email.trim());
      if (existingOwner) {
        await client.query('ROLLBACK');
        return next(new AppError('A user with this store owner email already exists.', 409));
      }
      const ownerPasswordHash = await bcrypt.hash(newOwner.password, 10);
      const createdOwner = await userModel.createUser(
        {
          name: newOwner.name,
          email: newOwner.email,
          passwordHash: ownerPasswordHash,
          address: newOwner.address,
          role: 'STORE_OWNER',
        },
        client
      );
      resolvedOwnerId = createdOwner.id;
    } else if (ownerId !== undefined && ownerId !== null && ownerId !== '') {
      const parsedOwnerId = Number(ownerId);
      if (!Number.isInteger(parsedOwnerId) || parsedOwnerId <= 0) {
        await client.query('ROLLBACK');
        return next(new AppError('Invalid store owner ID.', 400));
      }

      const ownerUser = await userModel.findById(parsedOwnerId);
      if (!ownerUser) {
        await client.query('ROLLBACK');
        return next(new AppError('Selected store owner does not exist.', 404));
      }
      if (ownerUser.role !== 'STORE_OWNER') {
        await client.query('ROLLBACK');
        return next(new AppError('Selected user does not have the Store Owner role.', 400));
      }

      const existingOwnedStore = await storeModel.findByOwnerId(parsedOwnerId);
      if (existingOwnedStore) {
        await client.query('ROLLBACK');
        return next(new AppError('Selected store owner is already assigned to a store.', 409));
      }
      resolvedOwnerId = parsedOwnerId;
    }

    const store = await storeModel.createStore(
      {
        name,
        email,
        address,
        ownerId: resolvedOwnerId,
      },
      client
    );

    await client.query('COMMIT');

    res.status(201).json({
      success: true,
      message: 'Store created successfully.',
      store,
    });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    next(err);
  } finally {
    client.release();
  }
}

module.exports = {
  getDashboardStats,
  listUsers,
  getUserDetails,
  createUser,
  listStores,
  listStoreOwners,
  createStore,
};
