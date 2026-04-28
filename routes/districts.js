const express = require('express');
const { listSubDistrictsByDistrict } = require('../services/location.service');
const { sendSuccess } = require('../services/response');

const router = express.Router();

router.get('/:id/subdistricts', async (req, res, next) => {
  try {
    const subDistricts = await listSubDistrictsByDistrict(req.params.id);
    return sendSuccess(req, res, subDistricts);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
