const userService = require("../services/user.service");
const auditService = require("../services/audit.service");

async function getUsers(req, res) {
    const users = await userService.getAllUsers();
    res.json(users);
}

async function getUser(req, res) {
    const id = Number(req.params.id);
    const user = await userService.getUserById(id);
    if (!user) 
        return res.status(404).send("User not found");
    res.json(user);
}

async function getAssignableUsers(req, res) {
    const users = await userService.getAssignableUsers();
    res.json(users);
}

async function createUser(req, res) {
    const user = req.body;
    const newUser = await userService.createNewUser(user);
    await auditService.logAction(req, "CREATE", "USER", newUser.id, `Created user ${newUser.email} (${newUser.role})`);
    res.json(newUser);
}

async function updateUser(req, res) {
    const id = Number(req.params.id);
    const update = req.body;
    const updatedUser = await userService.updateUser(id, update);
    if(!updatedUser) 
        return res.status(404).send("User not found");
    await auditService.logAction(req, "UPDATE", "USER", id, `Updated user ${updatedUser.email}`);
    res.json(updatedUser);
}

async function deleteUser(req, res) {
    const id = Number(req.params.id);
    const result = await userService.deleteUser(id);
    if (!result) 
        return res.status(404).send("User not found");
    await auditService.logAction(req, "DELETE", "USER", id, `Deleted user ${id}`);
    res.send("User deleted");
}

module.exports = {
    getUsers,
    getUser,
    getAssignableUsers,
    createUser,
    updateUser,
    deleteUser,
};