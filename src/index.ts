import express from 'express';
import cors from 'cors';
import userRouter from './routes/user.route';
import connectDB from './config/db';
import dotenv from 'dotenv';
import productRouter from "./routes/product.route";
import cartRouter from "./routes/cart.route"
import orderRouter from "./routes/order.route"
import { expireReservations } from "./controller/order.controller";
import { Cart, Order } from "./models/user-model";
import { Product } from "./models/product-model";
import swagger from "./docs/swagger";

//import { User } from './models/user-model';

dotenv.config({ quiet: true });

const app = express();

const PORT = process.env.PORT || 5000;
const frontendOrigins = (process.env.FRONTEND_ORIGINS ??
  (process.env.NODE_ENV === "production" ? "" : "http://localhost:5173,http://127.0.0.1:5173"))
  .split(",").map(origin => origin.trim()).filter(Boolean);

app.use(cors({ origin: frontendOrigins }));
app.use(express.json());
if (process.env.SWAGGER_ENABLED === 'true' ||
    (process.env.SWAGGER_ENABLED !== 'false' && process.env.NODE_ENV !== 'production')) {
  app.use(swagger);
}
app.use('/api', userRouter);
app.use("/api/products", productRouter);
app.use("/api/cart",  cartRouter)
app.use('/api/orders', orderRouter);

   app.get('/', (req, res) => {
    res.send('API is running...');
  });

async function start(): Promise<void> {
  await connectDB();
  await Promise.all([Cart.createIndexes(), Order.createIndexes(), Product.createIndexes()]);
  let sweeping = false;
  const sweep = async () => {
    if (sweeping) return;
    sweeping = true;
    try { await expireReservations(); }
    catch { console.error("Order reservation sweep failed"); }
    finally { sweeping = false; }
  };
  void sweep();
  setInterval(() => void sweep(), 30_000).unref();
  app.listen(PORT, () => console.log("Techbay API is listening"));
}

void start().catch(() => {
  console.error("Techbay API startup failed");
  process.exit(1);
});
