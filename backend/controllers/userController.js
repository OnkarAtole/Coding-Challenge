const storeModel = require('../models/storeModel');
const ratingModel = require('../models/ratingModel');
const AppError = require('../utils/AppError');
const { validateRating, collectErrors } = require('../utils/validators');

async function listStores(req, res, next) {
  try {
    const { name, address, sortBy, sortOrder, page, limit } = req.query;
    const result = await storeModel.getStoresForUser(req.user.id, {
      name,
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

async function submitRating(req, res, next) {
  try {
    const storeId = Number(req.params.storeId);
    if (!Number.isInteger(storeId) || storeId <= 0) {
      return next(new AppError('Invalid store ID.', 400));
    }

    const { rating } = req.body;
    const errors = collectErrors({ rating: validateRating(rating) });
    if (errors) {
      return next(new AppError('Validation failed.', 400, errors));
    }

    const store = await storeModel.findById(storeId);
    if (!store) {
      return next(new AppError('Store not found.', 404));
    }

    const existing = await ratingModel.findRating(req.user.id, storeId);
    if (existing) {
      return next(
        new AppError('You have already rated this store. Please modify your existing rating.', 409)
      );
    }

    const created = await ratingModel.createRating({
      userId: req.user.id,
      storeId,
      rating: Number(rating),
    });

    const summary = await ratingModel.getStoreRatingSummary(storeId);

    res.status(201).json({
      success: true,
      message: 'Rating submitted successfully.',
      rating: created,
      storeSummary: summary,
    });
  } catch (err) {
    next(err);
  }
}

async function updateRating(req, res, next) {
  try {
    const storeId = Number(req.params.storeId);
    if (!Number.isInteger(storeId) || storeId <= 0) {
      return next(new AppError('Invalid store ID.', 400));
    }

    const { rating } = req.body;
    const errors = collectErrors({ rating: validateRating(rating) });
    if (errors) {
      return next(new AppError('Validation failed.', 400, errors));
    }

    const store = await storeModel.findById(storeId);
    if (!store) {
      return next(new AppError('Store not found.', 404));
    }

    const updated = await ratingModel.updateRating({
      userId: req.user.id,
      storeId,
      rating: Number(rating),
    });

    if (!updated) {
      return next(new AppError('No existing rating found for this store.', 404));
    }

    const summary = await ratingModel.getStoreRatingSummary(storeId);

    res.status(200).json({
      success: true,
      message: 'Rating updated successfully.',
      rating: updated,
      storeSummary: summary,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listStores,
  submitRating,
  updateRating,
};
