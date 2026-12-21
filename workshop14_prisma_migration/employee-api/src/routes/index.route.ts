import { Router } from "express"
import employeeRoute from "../routes/employee.route.js"

const router:Router = Router();

router.use("/employee", employeeRoute)

export default router;