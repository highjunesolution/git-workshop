import { prisma } from "../utils/config.util.js";

export async function createEmployee(
  empCode: string,
  name: string,
  email?: string,
) {
  return prisma.employee.create({
    data: {
      empCode,
      name,
      ...(email && { email }),
    },
  });
}
