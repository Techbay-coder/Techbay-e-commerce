import { Request, Response } from "express";
import { FilterQuery } from "mongoose";
import { IProduct, Product } from "../models/product-model";

type ProductInput = Omit<IProduct, "createdAt" | "updatedAt">;

function parseProduct(body: unknown, partial = false): Partial<ProductInput> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new Error("Provide a JSON product object");
  }
  const source = body as Record<string, unknown>;
  const allowed = ["name", "description", "price", "category", "stock", "images", "specs"];
  if (Object.keys(source).some(key => !allowed.includes(key))) {
    throw new Error("Unknown product field");
  }
  const result: Partial<ProductInput> = {};
  for (const [key, max] of [["name", 120], ["description", 5000], ["category", 80]] as const) {
    const value = source[key];
    if (partial && value === undefined) continue;
    if (typeof value !== "string" || !value.trim() || value.trim().length > max) {
      throw new Error(`${key} must be text between 1 and ${max} characters`);
    }
    result[key] = value.trim();
  }
  for (const key of ["price", "stock"] as const) {
    const value = source[key];
    if (partial && value === undefined) continue;
    if (typeof value !== "number" || !Number.isFinite(value) || value < 0 ||
        (key === "stock" && !Number.isSafeInteger(value))) {
      throw new Error(`${key} must be a non-negative ${key === "stock" ? "whole number" : "number"}`);
    }
    result[key] = value;
  }
  if (source.images !== undefined) {
    if (!Array.isArray(source.images) || source.images.length > 8) {
      throw new Error("images must be an array of up to 8 HTTPS URLs");
    }
    result.images = source.images.map((image: unknown) => {
      if (typeof image !== "string" || image.length > 2048) throw new Error("Invalid image URL");
      const url = URL.canParse(image) ? new URL(image) : undefined;
      if (!url || url.protocol !== "https:" || url.username || url.password) {
        throw new Error("Images must use HTTPS URLs without credentials");
      }
      return url.href;
    });
  }
  if (source.specs !== undefined) {
    if (!Array.isArray(source.specs) || source.specs.length > 30) {
      throw new Error("specs must be an array of up to 30 entries");
    }
    const names = new Set<string>();
    result.specs = source.specs.map((entry: unknown) => {
      if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
        throw new Error("Each spec requires a name and value");
      }
      const { name, value } = entry as Record<string, unknown>;
      if (typeof name !== "string" || typeof value !== "string" ||
          !name.trim() || name.trim().length > 60 || !value.trim() || value.trim().length > 200) {
        throw new Error("Each spec requires a name (1–60 characters) and value (1–200 characters)");
      }
      const key = name.trim().toLowerCase();
      if (names.has(key)) throw new Error("Spec names must be unique");
      names.add(key);
      return { name: name.trim(), value: value.trim() };
    });
  }
  if (!Object.keys(result).length) throw new Error("Provide at least one product field");
  return result;
}

function readBody(req: Request, res: Response, partial = false) {
  try { return parseProduct(req.body, partial); }
  catch (error) {
    res.status(400).json({ message: (error as Error).message });
    return undefined;
  }
}

function validId(req: Request, res: Response): boolean {
  if (typeof req.params.id !== "string" || !/^[a-f\d]{24}$/i.test(req.params.id)) {
    res.status(400).json({ message: "Invalid product ID" });
    return false;
  }
  return true;
}

function serverError(res: Response, error: unknown): void {
  console.error("Product operation failed:", error);
  res.status(500).json({ message: "Internal server error" });
}

export const createProduct = async (req: Request, res: Response): Promise<void> => {
  const data = readBody(req, res);
  if (!data) return;
  try { res.status(201).json(await Product.create(data)); }
  catch (error) { serverError(res, error); }
};

export const getProducts = async (req: Request, res: Response): Promise<void> => {
  const page = req.query.page ?? "1";
  const limit = req.query.limit ?? "20";
  const { q, category, inStock } = req.query;
  if (typeof page !== "string" || typeof limit !== "string" ||
      !/^[1-9]\d*$/.test(page) || !/^[1-9]\d*$/.test(limit) ||
      !Number.isSafeInteger(Number(page)) || Number(page) > 10000 || Number(limit) > 100) {
    res.status(400).json({ message: "page must be 1–10000 and limit must be 1–100" });
    return;
  }
  if ((q !== undefined && (typeof q !== "string" || !q.trim() || q.length > 100)) ||
      (category !== undefined && (typeof category !== "string" || !category.trim() || category.length > 80)) ||
      (inStock !== undefined && inStock !== "true" && inStock !== "false")) {
    res.status(400).json({ message: "Provide a valid q, category, or inStock filter" });
    return;
  }
  const filter: FilterQuery<IProduct> = {};
  if (typeof q === "string") filter.$text = { $search: q.trim() };
  if (typeof category === "string") filter.category = category.trim();
  if (inStock !== undefined) filter.stock = inStock === "true" ? { $gt: 0 } : 0;
  try {
    const [products, total] = await Promise.all([
      Product.find(filter).sort({ createdAt: -1, _id: -1 }).skip((Number(page) - 1) * Number(limit)).limit(Number(limit)),
      Product.countDocuments(filter),
    ]);
    res.json({ products, total, page: Number(page), limit: Number(limit) });
  } catch (error) { serverError(res, error); }
};

export const getProductById = async (req: Request, res: Response): Promise<void> => {
  if (!validId(req, res)) return;
  try {
    const product = await Product.findById(req.params.id);
    if (!product) { res.status(404).json({ message: "Product not found" }); return; }
    res.json(product);
  } catch (error) { serverError(res, error); }
};

export const updateProduct = async (req: Request, res: Response): Promise<void> => {
  if (!validId(req, res)) return;
  const data = readBody(req, res, true);
  if (!data) return;
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, { $set: data }, { new: true, runValidators: true });
    if (!product) { res.status(404).json({ message: "Product not found" }); return; }
    res.json(product);
  } catch (error) { serverError(res, error); }
};

export const deleteProduct = async (req: Request, res: Response): Promise<void> => {
  if (!validId(req, res)) return;
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) { res.status(404).json({ message: "Product not found" }); return; }
    res.status(204).send();
  } catch (error) { serverError(res, error); }
};
