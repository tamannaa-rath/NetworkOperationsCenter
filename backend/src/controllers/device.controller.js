const deviceService = require ("../services/device.service");
const auditService = require("../services/audit.service");

async function getDevices(req, res) {
    const devices = await deviceService.getAllDevices();
    res.json(devices);
}

async function getDevice(req, res) {
    const id = Number(req.params.id);
    const device = await deviceService.getDeviceById(id);
    res.json(device);
}

async function postDevices(req, res){
    const device = req.body;
    const newDevice = await deviceService.createNewDevice(device);
    await auditService.logAction(req, "CREATE", "DEVICE", newDevice.id, `Created device ${newDevice.hostname}`);
    res.json(newDevice);
}

async function updateDevice(req, res){
    const id = Number(req.params.id);
    const update = req.body;
    const updatedDevice = await deviceService.updateDevice(id, update);
    if (updatedDevice) {
        await auditService.logAction(req, "UPDATE", "DEVICE", id, `Updated device ${updatedDevice.hostname}`);
    }
    res.json(updatedDevice);
}

async function deleteDevice(req, res){
    const id = Number(req.params.id);
    const result = await deviceService.deleteDevice(id);
    if (result) {
    await auditService.logAction(req, "DELETE", "DEVICE", id, `Deleted device ${id}`);
    res.json({
      message: "Device deleted",
    });
  } else {
    res.status(404).json({
      message: "Device not found",
    });
  }
}

module.exports = {
    getDevices,
    getDevice,
    postDevices,
    updateDevice,
    deleteDevice,
};