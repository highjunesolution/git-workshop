import { Router } from "express";
import { createEmployeeHandle } from "../controllers/employee.controller.js";

const router:Router = Router();

router.post("/create", createEmployeeHandle)

export default router;