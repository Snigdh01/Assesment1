export const openApiDocument = {
  openapi: "3.0.3",
  info: {
    title: "WorkSphere Core API",
    version: "1.0.0",
    description:
      "Versioned multi-tenant REST API for WorkSphere (Assessments 02, 03, 04, 07, 08, 13).",
  },
  servers: [
    { url: "/api/v1", description: "Version 1 REST API" },
  ],
  components: {
    securitySchemes: {
      BearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
    schemas: {
      ApiError: {
        type: "object",
        properties: {
          error: {
            type: "object",
            properties: {
              code: { type: "string", example: "VALIDATION_ERROR" },
              message: { type: "string", example: "Request validation failed." },
              requestId: { type: "string" },
              fieldErrors: {
                type: "object",
                additionalProperties: { type: "array", items: { type: "string" } },
              },
            },
          },
        },
      },
      LoginRequest: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: { type: "string", format: "email", example: "manager@acme.dev" },
          password: { type: "string", example: "WorkSphere!Manager1" },
        },
      },
      ProjectCreate: {
        type: "object",
        required: ["name", "key", "description", "dueDate"],
        properties: {
          name: { type: "string", example: "Billing Webhook Resilience" },
          key: { type: "string", example: "BILL" },
          description: { type: "string", example: "Idempotent signed webhooks." },
          dueDate: { type: "string", example: "2026-12-30" },
        },
      },
    },
  },
  paths: {
    "/auth/login": {
      post: {
        summary: "Authenticate and issue short-lived JWT + rotating refresh token",
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/LoginRequest" } },
          },
        },
        responses: {
          "200": { description: "Authenticated token pair" },
          "400": { description: "Validation error", content: { "application/json": { schema: { $ref: "#/components/schemas/ApiError" } } } },
          "401": { description: "Invalid credentials" },
          "429": { description: "Rate limit exceeded (X-RateLimit-Limit / X-RateLimit-Remaining)" },
        },
      },
    },
    "/auth/refresh": {
      post: {
        summary: "Rotate refresh token with reuse detection",
        responses: {
          "200": { description: "Fresh token pair" },
          "401": { description: "Invalid, expired, or reused refresh token" },
        },
      },
    },
    "/projects": {
      get: {
        summary: "List paginated tenant-scoped projects",
        security: [{ BearerAuth: [] }],
        parameters: [
          { name: "page", in: "query", schema: { type: "integer", default: 1 } },
          { name: "limit", in: "query", schema: { type: "integer", default: 20 } },
          { name: "status", in: "query", schema: { type: "string" } },
        ],
        responses: { "200": { description: "Paginated project list" } },
      },
      post: {
        summary: "Create a project (project_manager or org_owner)",
        security: [{ BearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": { schema: { $ref: "#/components/schemas/ProjectCreate" } },
          },
        },
        responses: { "201": { description: "Created project" }, "403": { description: "Forbidden role" } },
      },
    },
    "/tasks/{taskId}": {
      patch: {
        summary: "Update task with optimistic concurrency expectedVersion",
        security: [{ BearerAuth: [] }],
        responses: {
          "200": { description: "Updated task" },
          "409": { description: "VERSION_CONFLICT on stale edit" },
        },
      },
    },
    "/webhooks/{provider}": {
      post: {
        summary: "Ingest HMAC-SHA256 verified webhook with duplicate deduplication",
        parameters: [
          { name: "x-worksphere-signature", in: "header", required: true, schema: { type: "string" } },
        ],
        responses: {
          "200": { description: "Webhook processed or duplicate_ignored" },
          "401": { description: "Invalid HMAC signature" },
        },
      },
    },
  },
};
