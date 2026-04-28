const express = require('express');
const { autocompleteLocations } = require('../services/autocomplete.service');
const { sendSuccess } = require('../services/response');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const results = await autocompleteLocations({
      query: req.query.q,
      hierarchyLevel: req.query.hierarchyLevel,
      limit: req.query.limit
    });

    return sendSuccess(req, res, results);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
