const express = require('express');
const { getAdminDashboard } = require('../services/dashboard.service');
const { sendSuccess } = require('../services/response');

const router = express.Router();

router.get('/dashboard', async (req, res, next) => {
  try {
    return sendSuccess(req, res, await getAdminDashboard(), { wrapSingle: false });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
