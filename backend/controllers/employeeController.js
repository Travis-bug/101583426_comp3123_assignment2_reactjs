const employeeService = require('../services/employeeService');

async function getEmployees(req, res, next) {
  try {
    const employees = await employeeService.listEmployees(req.user.id, req.query);
    return res.status(200).json(employees);
  } catch (err) {
    return next(err);
  }
}

async function searchEmployees(req, res, next) {
  try {
    const employees = await employeeService.listEmployees(req.user.id, req.query);
    return res.status(200).json(employees);
  } catch (err) {
    return next(err);
  }
}

async function createEmployee(req, res, next) {
  try {
    const employee = await employeeService.createEmployee(req.user.id, req.body, req.file);
    return res.status(201).json({
      message: 'Employee created successfully.',
      employee_id: employee._id,
      employee,
    });
  } catch (err) {
    return next(err);
  }
}

async function getEmployeeById(req, res, next) {
  try {
    const employee = await employeeService.getEmployeeById(req.params.eid, req.user.id);
    return res.status(200).json(employee);
  } catch (err) {
    return next(err);
  }
}

async function updateEmployee(req, res, next) {
  try {
    const employee = await employeeService.updateEmployee(
      req.params.eid,
      req.user.id,
      req.body,
      req.file
    );
    return res.status(200).json({
      message: 'Employee details updated successfully.',
      employee,
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteEmployee(req, res, next) {
  try {
    await employeeService.deleteEmployee(req.query.eid, req.user.id);
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getEmployees,
  searchEmployees,
  createEmployee,
  getEmployeeById,
  updateEmployee,
  deleteEmployee,
};
