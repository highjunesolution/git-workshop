type Department = "IT" | "HR" | "Production" | "Accounting";

const departments: Department[] = ["IT", "Accounting", "HR", "Production"];

function seachDepartment(keyword: Department) {
  if (!keyword) {
    return [];
  }
  return departments.filter((department) =>
    department.toLowerCase().includes(keyword.toLowerCase()),
  );
}

console.log(seachDepartment("IT"));
