import swaggerJsdoc from "swagger-jsdoc";
import swaggerUi from "swagger-ui-express";

const port = process.env.PORT || 3000;

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Admin CRUD Operations API",
      version: "1.0.0",
      description: "API documentation for Admin & User CRUD Operations",
    },
    servers: [
      {
        url: `http://localhost:${port}`,
        description: "Local server",
      },
    ],
  },
  apis: ["./Routes/*.js"],
};

const spec = swaggerJsdoc(options);
const setupSwagger = (app) => {
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(spec));
};

export default setupSwagger;
