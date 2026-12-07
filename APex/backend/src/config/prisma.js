import "dotenv/config";
import { PrismaClient } from "@prisma/client";

// Única instancia de PrismaClient, reutilizada en todo el backend (src y seeds).
const prisma = new PrismaClient();

export { prisma };
