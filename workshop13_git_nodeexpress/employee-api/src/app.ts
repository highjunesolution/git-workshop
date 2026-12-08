import express, { type Request, type Response } from "express";

type User = {
  id: number;
  name: string;
};

interface AppResponse<T = void> {
  success: boolean;
  message?: string;
  result?: T
}

type CreateEmployeeBody = Pick<User, "name">

const app = express();

app.use(express.json());
const users: User[] = [
  {
    id: 1,
    name: "Tony",
  },
  {
    id: 2,
    name: "James",
  },
];
app.get("/api/employees", (req, res) => {

  res.json(users)
});

app.get("/api/employees/:id", (req, res:Response<AppResponse<User>>)=>{
  const id = Number(req.params.id);

  if(!Number.isInteger(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid employee id"
    })
  }

  const employee = users.find(e=>e.id === id)
  if(!employee) {
    return res.status(404).json({
      success: true,
      message: "Employee not found"
    })
  }

  res.json({
    success: true,
    result: employee
  })
})

app.post("/api/employees", (req:Request<{},{}, CreateEmployeeBody>, res:Response<AppResponse<User>>)=>{
  const { name } = req.body

  if(!name) {
    return res.status(400).json({
      success: false,
      message: "Name is required"
    })
  }

  const employee = {
    id: users.length + 1,
    name,
  }

  users.push(employee);

  return res.status(201).json({
    success: true,
    result: employee
  })
});

app.listen(3000, ()=>{
    console.log(`Server is running on port 3000`)
})