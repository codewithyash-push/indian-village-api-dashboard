const express = require('express');
const { getClientDashboard } = require('../services/dashboard.service');
const { sendSuccess } = require('../services/response');

const router = express.Router();

router.get('/dashboard', async (req, res, next) => {
  try {
    const dashboard = await getClientDashboard(req.apiClient);
    return sendSuccess(req, res, dashboard, { wrapSingle: false });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
