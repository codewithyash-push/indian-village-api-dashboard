const express = require('express');
const { listVillagesBySubDistrict } = require('../services/location.service');
const { sendSuccess } = require('../services/response');

const router = express.Router();

router.get('/:id/villages', async (req, res, next) => {
  try {
    const result = await listVillagesBySubDistrict(req.params.id, req.query.page, req.query.limit);
    return sendSuccess(req, res, result.villages, {
      meta: {
        pagination: result.pagination
      }
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
