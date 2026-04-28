const express = require('express');
const statesRouter = require('./states');
const districtsRouter = require('./districts');
const subDistrictsRouter = require('./subdistricts');
const autocompleteRouter = require('./autocomplete');

const router = express.Router();

router.use('/states', statesRouter);
router.use('/districts', districtsRouter);
router.use('/subdistricts', subDistrictsRouter);
router.use('/autocomplete', autocompleteRouter);

module.exports = router;
