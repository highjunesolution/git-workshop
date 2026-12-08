import express from "express";

type User = {
  id: number;
  name: string;
};

const app = express();

app.use(express.json());
app.get("/api/employees", (req, res) => {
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

  res.json(users)
});

app.listen(3000, ()=>{
    console.log(`Server is running on port 3000`)
})