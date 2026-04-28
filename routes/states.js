const express = require('express');
const { listDistrictsByState, listStates } = require('../services/location.service');
const { sendSuccess } = require('../services/response');

const router = express.Router();

router.get('/', async (req, res, next) => {
  try {
    const states = await listStates();
    return sendSuccess(req, res, states);
  } catch (error) {
    return next(error);
  }
});

router.get('/:id/districts', async (req, res, next) => {
  try {
    const districts = await listDistrictsByState(req.params.id);
    return sendSuccess(req, res, districts);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
