const express = require("express");
const C = require("../controllers/taskController");

const router = express.Router();

router.get("/stats", C.getStats);
router.get("/", C.getAll);
router.get("/:id", C.getById);
router.post("/", C.create);
router.put("/:id", C.update);
router.patch("/:id/status", C.updateStatus);
router.delete("/:id", C.remove);

module.exports = router;
