import { apiBaseUrl } from '../apiBaseUrl'

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export type UserRole = 'user' | 'buyer' | 'seller' | 'expediter' | 'admin'
export type OrderStatus = 'pending' | 'paid' | 'shipped' | 'completed' | 'cancelled'

export interface User {
  _id: string
  name: string
  email: string
  role: UserRole
  createdAt?: string
  updatedAt?: string
}

export interface RegistrationInput {
  name: string
  email: string
  password: string
}

export interface LoginResponse {
  message: string
  token: string
  user: User
}

export type UserUpdate = Partial<Pick<RegistrationInput, 'name' | 'email' | 'password'>>

export interface Product {
  _id: string
  name: string
  description: string
  category: string
  price: number
  stock: number
  images?: string[]
  specs?: { name: string; value: string }[]
  createdAt?: string
  updatedAt?: string
}

export type ProductInput = Omit<Product, '_id' | 'createdAt' | 'updatedAt'>
export type ProductUpdate = Partial<ProductInput>

export interface ProductPage {
  products: Product[]
  total: number
  page: number
  limit: number
}

export interface CartProduct {
  _id: string
  name: string
  price: number
  category: string
  stock: number
}

export interface CartItem {
  productId: string
  product: CartProduct | null
  quantity: number
  subtotal: number | null
}

export interface Cart {
  items: CartItem[]
  totalAmount: number
}

export interface OrderItem {
  product: string
  quantity: number
  name: string
  unitPriceKobo: number
  lineTotalKobo: number
}

export interface Order {
  _id: string
  user: string
  items: OrderItem[]
  totalAmountKobo: number
  status: OrderStatus
  reservationExpiresAt?: string
  createdAt: string
  updatedAt: string
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  token?: string
  body?: unknown
  signal?: AbortSignal
  headers?: Record<string, string>
}

async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers = new Headers(options.headers)
  if (options.body !== undefined) headers.set('Content-Type', 'application/json')
  if (options.token) headers.set('Authorization', `Bearer ${options.token}`)

  const timeout = AbortSignal.timeout(15_000)
  const signal = options.signal ? AbortSignal.any([options.signal, timeout]) : timeout
  let response: Response

  try {
    response = await fetch(`${apiBaseUrl}${path}`, {
      method: options.method ?? 'GET',
      headers,
      ...(options.body !== undefined && { body: JSON.stringify(options.body) }),
      signal,
    })
  } catch (error) {
    if (options.signal?.aborted) throw error
    if (error instanceof DOMException && error.name === 'TimeoutError') {
      throw new ApiError('The request timed out. Please try again.', 0)
    }
    throw new ApiError('Could not reach the Techbay API. Check your connection and try again.', 0)
  }

  if (response.status === 204) return undefined as T

  const contentType = response.headers.get('content-type') ?? ''
  const data: unknown = contentType.includes('application/json')
    ? await response.json().catch(() => undefined)
    : await response.text()

  if (!response.ok) {
    const message = data && typeof data === 'object' && 'message' in data && typeof data.message === 'string'
      ? data.message
      : `The API request failed (${response.status}).`
    throw new ApiError(message, response.status)
  }

  return data as T
}

function withQuery(path: string, query: URLSearchParams): string {
  const search = query.toString()
  return search ? `${path}?${search}` : path
}

// Health
export function getHealth(): Promise<string> {
  return apiRequest('/')
}

// Accounts
export function registerUser(input: RegistrationInput): Promise<User> {
  return apiRequest('/api/users', { method: 'POST', body: input })
}

export function loginUser(email: string, password: string): Promise<LoginResponse> {
  return apiRequest('/api/users/login', { method: 'POST', body: { email, password } })
}

export function getUsers(token: string): Promise<User[]> {
  return apiRequest('/api/users', { token })
}

export function getUserById(token: string, id: string): Promise<User> {
  return apiRequest(`/api/users/${encodeURIComponent(id)}`, { token })
}

export function updateUser(token: string, id: string, input: UserUpdate): Promise<User> {
  return apiRequest(`/api/users/${encodeURIComponent(id)}`, { method: 'PUT', token, body: input })
}

export function deleteUser(token: string, id: string): Promise<void> {
  return apiRequest(`/api/users/${encodeURIComponent(id)}`, { method: 'DELETE', token })
}

// Products
export function getProducts(query = new URLSearchParams(), signal?: AbortSignal): Promise<ProductPage> {
  return apiRequest(withQuery('/api/products', query), { signal })
}

export function getProductById(id: string): Promise<Product> {
  return apiRequest(`/api/products/${encodeURIComponent(id)}`)
}

export function createProduct(token: string, input: ProductInput): Promise<Product> {
  return apiRequest('/api/products', { method: 'POST', token, body: input })
}

export function updateProduct(token: string, id: string, input: ProductUpdate): Promise<Product> {
  return apiRequest(`/api/products/${encodeURIComponent(id)}`, { method: 'PUT', token, body: input })
}

export function deleteProduct(token: string, id: string): Promise<void> {
  return apiRequest(`/api/products/${encodeURIComponent(id)}`, { method: 'DELETE', token })
}

// Cart
export function getCart(token: string): Promise<Cart> {
  return apiRequest('/api/cart', { token })
}

export function addCartItem(token: string, productId: string, quantity: number): Promise<Cart> {
  return apiRequest('/api/cart/items', { method: 'POST', token, body: { productId, quantity } })
}

export function updateCartItem(token: string, productId: string, quantity: number): Promise<Cart> {
  return apiRequest(`/api/cart/items/${encodeURIComponent(productId)}`, {
    method: 'PATCH', token, body: { quantity },
  })
}

export function removeCartItem(token: string, productId: string): Promise<Cart> {
  return apiRequest(`/api/cart/items/${encodeURIComponent(productId)}`, { method: 'DELETE', token })
}

// Orders
export function createOrder(token: string, idempotencyKey: string): Promise<Order> {
  return apiRequest('/api/orders', {
    method: 'POST', token, headers: { 'Idempotency-Key': idempotencyKey },
  })
}

export function getOrders(token: string): Promise<Order[]> {
  return apiRequest('/api/orders', { token })
}

export function getOrderById(token: string, id: string): Promise<Order> {
  return apiRequest(`/api/orders/${encodeURIComponent(id)}`, { token })
}

export function cancelOrder(token: string, id: string): Promise<Order> {
  return apiRequest(`/api/orders/${encodeURIComponent(id)}/cancel`, { method: 'POST', token })
}
