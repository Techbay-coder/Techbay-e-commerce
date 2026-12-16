
import { Schema, Types, model, Document } from "mongoose";


export interface IUser extends Document {
  name: string;
  email: string;
  password: string;
  role: "user" | "admin" | "seller" | "buyer" | "expediter";
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 8, select: false },
    role: {
      type: String,
      enum: ["user", "admin", "seller", "buyer", "expediter"],
      default: "user",
    },
  },
  { timestamps: true }
);

export const User = model<IUser>("User", userSchema);


export { Product as Products } from "./product-model";
export type { IProduct } from "./product-model";

export interface ICartItem {
  product: Types.ObjectId;
  quantity: number;
}

export interface ICart extends Document {
  user: Types.ObjectId;
  items: ICartItem[];
  updatedAt: Date;
}
const cartSchema = new Schema<ICart>({
  user: { type: Schema.Types.ObjectId, ref: "User", required: true },
  items: [
    {
      product: { type: Schema.Types.ObjectId, ref: "Product", required: true },
      quantity: { type: Number, required: true, min: 1, validate: Number.isSafeInteger },
    },
  ],
  updatedAt: { type: Date, default: Date.now },
}, { optimisticConcurrency: true });
cartSchema.index({ user: 1 }, { unique: true });

export const Cart = model<ICart>("Cart", cartSchema);

 export interface IOrderItem  {
  product: Types.ObjectId;
  quantity: number;
  name: string;
  unitPriceKobo:number;
  lineTotalKobo:number

}

export interface IOrder {
  user: Types.ObjectId;
  items: IOrderItem[];
  totalAmountKobo: number;
  status: "pending" | "paid" | "shipped" | "completed" | "cancelled";
  idempotencyKey?: string;
  reservationExpiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}
const orderItemSchema = new Schema<IOrderItem>(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPriceKobo: { type: Number, required: true, min: 0 },
    lineTotalKobo: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);


export const orderSchema = new Schema<IOrder>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
    },
    totalAmountKobo: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ["pending", "paid", "shipped", "completed", "cancelled"],
      default: "pending",
    },
    idempotencyKey: { type: String, select: false },
    reservationExpiresAt: Date,
  },
  { timestamps: true }
);
orderSchema.index(
  { user: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: "string" } } }
);
orderSchema.index({ status: 1, reservationExpiresAt: 1 });
export const Order = model<IOrder>("Order", orderSchema);





