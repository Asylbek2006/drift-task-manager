const { config } = require('./env');

/**
 * Hand-written OpenAPI 3 document. Kept as a plain object (rather than scanning
 * JSDoc) so the contract is explicit, versioned, and easy to review.
 */
const openapiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Drift Task Manager API',
    version: '2.0.0',
    description:
      'REST API for the Drift task manager. JWT-authenticated CRUD for tasks and categories, ' +
      'with search, filtering, sorting, pagination, and aggregate stats.',
    license: { name: 'MIT' }
  },
  servers: [{ url: '/api', description: 'Current host' }],
  tags: [
    { name: 'Auth', description: 'Registration and login' },
    { name: 'User', description: 'Profile and account settings' },
    { name: 'Tasks', description: 'Task CRUD, search, filter, sort, pagination, stats' },
    { name: 'Categories', description: 'Task categories' }
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' }
    },
    schemas: {
      User: {
        type: 'object',
        properties: {
          _id: { type: 'string', example: '665f1c2e8b3a4c1a2b3c4d5e' },
          name: { type: 'string', example: 'Asyl Beket' },
          email: { type: 'string', example: 'you@example.com' },
          createdAt: { type: 'string', format: 'date-time' }
        }
      },
      Task: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          title: { type: 'string', example: 'Finish API documentation' },
          description: { type: 'string' },
          status: { type: 'string', enum: ['pending', 'in-progress', 'completed'] },
          priority: { type: 'string', enum: ['low', 'medium', 'high'] },
          dueDate: { type: 'string', format: 'date-time', nullable: true },
          completedAt: { type: 'string', format: 'date-time', nullable: true },
          isOverdue: { type: 'boolean' },
          category: { $ref: '#/components/schemas/Category' },
          createdAt: { type: 'string', format: 'date-time' }
        }
      },
      Category: {
        type: 'object',
        properties: {
          _id: { type: 'string' },
          name: { type: 'string', example: 'Work' },
          color: { type: 'string', example: '#2563a8' },
          taskCount: { type: 'integer', example: 4 }
        }
      },
      Error: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string' },
          errors: { type: 'array', items: { type: 'string' } }
        }
      }
    }
  },
  security: [{ bearerAuth: [] }],
  paths: {
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Register a new user',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', example: 'Asyl Beket' },
                  email: { type: 'string', example: 'you@example.com' },
                  password: { type: 'string', example: 'Passw0rd' }
                }
              }
            }
          }
        },
        responses: {
          201: { description: 'Created — returns user and JWT' },
          400: { description: 'Validation failed' },
          409: { description: 'Email already in use' }
        }
      }
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Log in and receive a JWT',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', example: 'demo@drift.app' },
                  password: { type: 'string', example: 'Demo1234' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'OK — returns user and JWT' },
          401: { description: 'Invalid credentials' }
        }
      }
    },
    '/users/profile': {
      get: {
        tags: ['User'],
        summary: 'Get the current user profile and account stats',
        responses: { 200: { description: 'OK' }, 401: { description: 'Unauthorized' } }
      },
      patch: {
        tags: ['User'],
        summary: 'Update display name',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { type: 'object', required: ['name'], properties: { name: { type: 'string' } } }
            }
          }
        },
        responses: { 200: { description: 'Updated' }, 400: { description: 'Validation failed' } }
      }
    },
    '/users/password': {
      patch: {
        tags: ['User'],
        summary: 'Change password',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['currentPassword', 'newPassword'],
                properties: {
                  currentPassword: { type: 'string' },
                  newPassword: { type: 'string' }
                }
              }
            }
          }
        },
        responses: { 200: { description: 'Password changed' }, 400: { description: 'Wrong current password' } }
      }
    },
    '/tasks': {
      get: {
        tags: ['Tasks'],
        summary: 'List tasks with search, filter, sort, and pagination',
        parameters: [
          { name: 'search', in: 'query', schema: { type: 'string' }, description: 'Keyword in title/description' },
          { name: 'status', in: 'query', schema: { type: 'string', enum: ['pending', 'in-progress', 'completed'] } },
          { name: 'priority', in: 'query', schema: { type: 'string', enum: ['low', 'medium', 'high'] } },
          { name: 'category', in: 'query', schema: { type: 'string' }, description: 'Category id' },
          { name: 'overdue', in: 'query', schema: { type: 'boolean' } },
          { name: 'sort', in: 'query', schema: { type: 'string', enum: ['createdAt', 'dueDate', 'priority', 'title'], default: 'createdAt' } },
          { name: 'order', in: 'query', schema: { type: 'string', enum: ['asc', 'desc'], default: 'desc' } },
          { name: 'page', in: 'query', schema: { type: 'integer', default: 1 } },
          { name: 'limit', in: 'query', schema: { type: 'integer', default: 10, maximum: 100 } }
        ],
        responses: { 200: { description: 'OK — tasks + pagination' }, 401: { description: 'Unauthorized' } }
      },
      post: {
        tags: ['Tasks'],
        summary: 'Create a task',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/Task' } } }
        },
        responses: { 201: { description: 'Created' }, 400: { description: 'Validation failed' } }
      }
    },
    '/tasks/stats': {
      get: {
        tags: ['Tasks'],
        summary: 'Aggregate task stats for the current user',
        responses: { 200: { description: 'Counts by status/priority, overdue, completion rate' } }
      }
    },
    '/tasks/{id}': {
      get: { tags: ['Tasks'], summary: 'Get a task by id', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'OK' }, 404: { description: 'Not found' } } },
      put: { tags: ['Tasks'], summary: 'Update a task', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], requestBody: { content: { 'application/json': { schema: { $ref: '#/components/schemas/Task' } } } }, responses: { 200: { description: 'Updated' }, 404: { description: 'Not found' } } },
      delete: { tags: ['Tasks'], summary: 'Delete a task', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Deleted' }, 404: { description: 'Not found' } } }
    },
    '/categories': {
      get: { tags: ['Categories'], summary: 'List categories with task counts', responses: { 200: { description: 'OK' } } },
      post: { tags: ['Categories'], summary: 'Create a category', requestBody: { required: true, content: { 'application/json': { schema: { $ref: '#/components/schemas/Category' } } } }, responses: { 201: { description: 'Created' }, 409: { description: 'Duplicate name' } } }
    },
    '/categories/{id}': {
      put: { tags: ['Categories'], summary: 'Update a category', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Updated' }, 404: { description: 'Not found' } } },
      delete: { tags: ['Categories'], summary: 'Delete a category (detaches it from tasks)', parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }], responses: { 200: { description: 'Deleted' }, 404: { description: 'Not found' } } }
    }
  }
};

if (config.isProd) {
  openapiSpec.info.description += '\n\nLive demo — data may be reset periodically.';
}

module.exports = openapiSpec;
