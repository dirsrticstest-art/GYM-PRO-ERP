import swaggerJsdoc from "swagger-jsdoc";

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "GymERP Pro API",
      version: "1.5.0",
      description: "Enterprise Gym ERP + Supplement Store API Documentation\n\nMobile API Platform v1 available at `/api/v1/`\n\n## Authentication\n- Admin/Staff: JWT Bearer token from `/api/auth/login`\n- Customer (Shop): JWT Bearer token from `/api/shop/auth/login`",
      contact: { name: "GymERP Pro Support" },
    },
    servers: [
      { url: "http://localhost:5000/api/v1", description: "Mobile API v1" },
      { url: "http://localhost:5000/api", description: "Internal API" },
    ],
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      },
      schemas: {
        ApiResponse: { type: "object", properties: { success: { type: "boolean" }, data: { type: "object" }, message: { type: "string" }, pagination: { type: "object", properties: { page: { type: "integer" }, limit: { type: "integer" }, total: { type: "integer" }, totalPages: { type: "integer" } } } } },
        Pagination: { type: "object", properties: { page: { type: "integer", example: 1 }, limit: { type: "integer", example: 20 }, total: { type: "integer", example: 100 }, totalPages: { type: "integer", example: 5 } } },
      },
    },
    security: [{ bearerAuth: [] }],
    tags: [
      { name: "Auth", description: "Authentication & User Management" },
      { name: "Dashboard", description: "Dashboard analytics" },
      { name: "Members", description: "Gym member management" },
      { name: "Memberships", description: "Membership plans & subscriptions" },
      { name: "Attendance", description: "Member check-in/out" },
      { name: "Trainers", description: "Trainer management" },
      { name: "Classes", description: "Group classes" },
      { name: "Store", description: "POS & Supplement Store" },
      { name: "Inventory", description: "Warehouse & Inventory" },
      { name: "Procurement", description: "Suppliers & Purchasing" },
      { name: "Accounting", description: "Financial management" },
      { name: "CRM", description: "Customer relationship management" },
      { name: "Shop", description: "Public e-commerce store" },
      { name: "Notifications", description: "Push & in-app notifications" },
      { name: "Uploads", description: "File management" },
    ],
  },
  apis: ["./src/routes/*.ts", "./src/controllers/*.ts"],
};

export const swaggerSpec = swaggerJsdoc(options);
