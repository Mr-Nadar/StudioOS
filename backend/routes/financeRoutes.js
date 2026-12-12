const express = require("express");
const C = require("../controllers/financeController");

const router = express.Router();

router.get("/summary", C.getSummary);

module.exports = router;
