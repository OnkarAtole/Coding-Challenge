const storeModel = require('../models/storeModel');
const ratingModel = require('../models/ratingModel');

async function getDashboard(req, res, next) {
  try {
    const { sortBy, sortOrder, page, limit } = req.query;
    const store = await storeModel.findByOwnerId(req.user.id);

    if (!store) {
      return res.status(200).json({
        success: true,
        store: null,
        averageRating: 0,
        totalRatings: 0,
        ratings: [],
        pagination: {
          total: 0,
          page: 1,
          limit: 10,
          totalPages: 1,
        },
      });
    }

    const [summary, ratingsData] = await Promise.all([
      ratingModel.getStoreRatingSummary(store.id),
      ratingModel.getRatingsByStoreId(store.id, { sortBy, sortOrder, page, limit }),
    ]);

    res.status(200).json({
      success: true,
      store,
      averageRating: summary.average_rating,
      totalRatings: summary.total_ratings,
      ratings: ratingsData.ratings,
      pagination: ratingsData.pagination,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getDashboard,
};
