const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const array = (items: object) => ({ type: 'array', items });
const fields = (properties: Record<string, object>, required?: string[]) => ({
  type: 'object', properties, ...(required && { required }),
});
const json = (schema: object) => ({ 'application/json': { schema } });
const body = (name: string) => ({ required: true, content: json(ref(name)) });
const response = (description: string, schema?: object) => ({
  description, ...(schema && { content: json(schema) }),
});
const text = { type: 'string' };
const date = { ...text, format: 'date-time' };
const id = { ...text, pattern: '^[0-9a-fA-F]{24}$' };
const ngn = { type: 'number', minimum: 0, description: 'Amount in NGN' };
const kobo = { type: 'integer', minimum: 0, description: 'Amount in kobo' };
const stock = { type: 'integer', minimum: 0 };
const quantity = { type: 'integer', minimum: 1 };
const password = { ...text, format: 'password', minLength: 8 };
const email = { ...text, format: 'email' };
const auth = { security: [{ bearerAuth: [] }] };
const errors = {
  400: response('Invalid request', ref('Error')),
  401: response('Missing or invalid credentials', ref('Error')),
  403: response('Insufficient permissions', ref('Error')),
  404: response('Resource not found', ref('Error')),
  409: response('Conflict with current data or state', ref('Error')),
  500: response('Internal server error', ref('Error')),
};

function operation(tag: string, summary: string, status: number, result?: object, ...codes: (keyof typeof errors)[]) {
  return {
    tags: [tag], summary,
    responses: {
      [status]: response(status === 201 ? 'Created' : status === 204 ? 'Deleted' : 'Success', result),
      ...Object.fromEntries(codes.map(code => [code, errors[code]])),
    },
  };
}

const pathId = (name = 'id') => ({ name, in: 'path', required: true, schema: id });
const query = (name: string, schema: object, description?: string) => ({ name, in: 'query', schema, description });
const checkout = operation('Orders', 'Check out your cart and reserve stock', 201, ref('Order'), 400, 401, 409, 500);
const productFields = {
  name: { ...text, minLength: 1, maxLength: 120 },
  description: { ...text, minLength: 1, maxLength: 5000 },
  price: ngn,
  category: { ...text, minLength: 1, maxLength: 80 },
  stock,
  images: { ...array({ ...text, format: 'uri', pattern: '^https://' }), maxItems: 8 },
  specs: { ...array(fields({ name: { ...text, maxLength: 60 }, value: { ...text, maxLength: 200 } }, ['name', 'value'])), maxItems: 30 },
};
const requiredProduct = ['name', 'description', 'price', 'category', 'stock'];

export const openapi = {
  openapi: '3.0.3',
  info: { title: 'Techbay API', version: '1.0.0' },
  servers: [{ url: '/' }],
  paths: {
    '/': { get: { tags: ['Health'], summary: 'Check API liveness', responses: {
      200: { description: 'API is running', content: { 'text/plain': { schema: text } } },
    } } },
    '/api/users': {
      post: { ...operation('Users', 'Register an account', 201, ref('User'), 400, 409, 500), requestBody: body('Registration') },
      get: { ...operation('Users', 'List users (admin)', 200, array(ref('User')), 401, 403, 500), ...auth },
    },
    '/api/users/login': {
      post: { ...operation('Users', 'Sign in and get a bearer token', 200, ref('LoginResult'), 400, 401, 500), requestBody: body('Login') },
    },
    '/api/users/{id}': {
      parameters: [pathId()],
      get: { ...operation('Users', 'Read an account (owner or admin)', 200, ref('User'), 401, 403, 404, 500), ...auth },
      put: { ...operation('Users', 'Update an account (owner or admin)', 200, ref('User'), 400, 401, 403, 404, 500), ...auth, requestBody: body('UserUpdate') },
      delete: { ...operation('Users', 'Delete an account (owner or admin)', 204, undefined, 401, 403, 404, 500), ...auth },
    },
    '/api/products': {
      get: {
        ...operation('Products', 'Browse and search products', 200, ref('CatalogPage'), 400, 500),
        parameters: [
          query('q', { ...text, maxLength: 100 }, 'Search product names and descriptions.'),
          query('category', { ...text, maxLength: 80 }, 'Exact, case-sensitive category.'),
          query('inStock', { type: 'boolean' }, 'True shows available items. False shows zero-stock items.'),
          query('page', { ...quantity, maximum: 10000, default: 1 }),
          query('limit', { ...quantity, maximum: 100, default: 20 }),
        ],
      },
      post: { ...operation('Products', 'Create a product (admin)', 201, ref('Product'), 400, 401, 403, 500), ...auth, requestBody: body('ProductCreate') },
    },
    '/api/products/{id}': {
      parameters: [pathId()],
      get: operation('Products', 'Read a product', 200, ref('Product'), 400, 404, 500),
      put: { ...operation('Products', 'Update product fields (admin)', 200, ref('Product'), 400, 401, 403, 404, 500), ...auth, requestBody: body('ProductUpdate') },
      delete: { ...operation('Products', 'Delete a product (admin)', 204, undefined, 400, 401, 403, 404, 500), ...auth },
    },
    '/api/cart': {
      get: { ...operation('Cart', 'Read your cart', 200, ref('Cart'), 401, 500), ...auth },
    },
    '/api/cart/items': {
      post: { ...operation('Cart', 'Add quantity to a cart item', 200, ref('Cart'), 400, 401, 404, 409, 500), ...auth, requestBody: body('CartAdd') },
    },
    '/api/cart/items/{productId}': {
      parameters: [pathId('productId')],
      patch: { ...operation('Cart', 'Set a cart item quantity', 200, ref('Cart'), 400, 401, 404, 409, 500), ...auth, requestBody: body('CartUpdate') },
      delete: { ...operation('Cart', 'Remove a cart item', 200, ref('Cart'), 400, 401, 404, 409, 500), ...auth },
    },
    '/api/orders': {
      get: { ...operation('Orders', 'List your latest 50 orders', 200, array(ref('Order')), 401, 500), ...auth },
      post: {
        ...checkout,
        ...auth,
        description: 'Send no request body. Use a new key for a new checkout and reuse it when retrying the same checkout.',
        parameters: [{ name: 'Idempotency-Key', in: 'header', required: true, schema: { ...text, pattern: '^[A-Za-z0-9_-]{1,128}$' } }],
        responses: {
          ...checkout.responses,
          200: response('Replay of an existing order', ref('Order')),
        },
      },
    },
    '/api/orders/{id}': {
      parameters: [pathId()],
      get: { ...operation('Orders', 'Read your order', 200, ref('Order'), 400, 401, 404, 500), ...auth },
    },
    '/api/orders/{id}/cancel': {
      parameters: [pathId()],
      post: { ...operation('Orders', 'Cancel your pending order and release stock', 200, ref('Order'), 400, 401, 404, 409, 500), ...auth },
    },
  },
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Error: fields({ message: text }, ['message']),
      Registration: fields({ name: text, email, password }, ['name', 'email', 'password']),
      Login: fields({ email, password: { ...text, format: 'password' } }, ['email', 'password']),
      UserUpdate: { ...fields({ name: text, email, password }), minProperties: 1 },
      User: fields({ _id: id, name: text, email, role: { ...text, enum: ['user', 'buyer', 'seller', 'expediter', 'admin'] }, createdAt: date, updatedAt: date }),
      LoginResult: fields({ message: text, token: text, user: ref('User') }, ['token', 'user']),
      ProductCreate: { ...fields(productFields, requiredProduct), additionalProperties: false },
      ProductUpdate: { ...fields(productFields), minProperties: 1, additionalProperties: false },
      Product: fields({ _id: id, ...productFields, createdAt: date, updatedAt: date }, ['_id', ...requiredProduct]),
      CatalogPage: fields({ products: array(ref('Product')), total: stock, page: quantity, limit: quantity }, ['products', 'total', 'page', 'limit']),
      CartAdd: { ...fields({ productId: id, quantity }, ['productId', 'quantity']), additionalProperties: false },
      CartUpdate: { ...fields({ quantity }, ['quantity']), additionalProperties: false },
      Cart: fields({
        items: array(fields({
          productId: id,
          product: { ...fields({ _id: id, name: text, price: ngn, category: text, stock }), nullable: true },
          quantity,
          subtotal: { ...ngn, nullable: true },
        }, ['productId', 'product', 'quantity', 'subtotal'])),
        totalAmount: ngn,
      }, ['items', 'totalAmount']),
      Order: fields({
        _id: id, user: id,
        items: array(fields({ product: id, name: text, quantity, unitPriceKobo: kobo, lineTotalKobo: kobo })),
        totalAmountKobo: kobo,
        status: { ...text, enum: ['pending', 'paid', 'shipped', 'completed', 'cancelled'] },
        reservationExpiresAt: date, createdAt: date, updatedAt: date,
      }),
    },
  },
};
