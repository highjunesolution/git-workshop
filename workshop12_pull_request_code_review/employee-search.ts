interface Employee {
  id: number;
  name: string;
}

const employees: Employee[] = [
  {
    id: 1,
    name: "Somchai",
  },
  {
    id: 2,
    name: "Somsak",
  },
  {
    id: 3,
    name: "Anan",
  },
];

function searchEmployee(name: string) {
  if (!name) return [];
  return employees.filter((employee) =>
    employee.name.toLowerCase().includes(name.toLowerCase()),
  );
}

console.log(searchEmployee("som"));
