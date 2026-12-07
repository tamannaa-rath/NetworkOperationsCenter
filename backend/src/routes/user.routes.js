const express = require("express");
const router = express.Router();
const userController = require("../controllers/user.controller");
const validate = require("../middleware/validate.middleware");
const roles = require("../middleware/role.middleware");
const { PERMISSIONS } = require("../config/permissions");
const userSchema = require("../schemas/user.schema");

router.get("/", roles.requireRole(...PERMISSIONS.users.read), userController.getUsers);
// Must stay above "/:id", or Express would treat "assignable" as an id.
// Anyone who can assign incidents may see who they can be assigned to.
router.get("/assignable", roles.requireRole(...PERMISSIONS.incidents.manage), userController.getAssignableUsers);
router.get("/:id", roles.requireRole(...PERMISSIONS.users.read), userController.getUser);

router.post("/", roles.requireRole(...PERMISSIONS.users.manage), validate(userSchema), userController.createUser);

router.put("/:id", roles.requireRole(...PERMISSIONS.users.manage), validate(userSchema), userController.updateUser);

router.delete("/:id", roles.requireRole(...PERMISSIONS.users.manage), userController.deleteUser);

module.exports = router;