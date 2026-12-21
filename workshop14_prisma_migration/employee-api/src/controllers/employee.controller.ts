import type { RequestHandler } from "express";
import type { Employee } from "../generated/prisma/client.js";
import * as employeeService from "../services/employeeService.js";

export const createEmployeeHandle: RequestHandler<
  {},
  {},
  Omit<Employee, "id">
> = async (req, res, next) => {
  try {
    const { email, empCode, name } = req.body;
    if (email) {
      await employeeService.createEmployee(empCode, name, email);
    }

    await employeeService.createEmployee(empCode, name);

    return res.status(200).json({
      success: true,
      message: "New employee created",
    });
  } catch (error) {
    if (error instanceof Error) {
      return res.status(500).json({
        message: error.message,
      });
    }

    console.log(error);
  }
};
