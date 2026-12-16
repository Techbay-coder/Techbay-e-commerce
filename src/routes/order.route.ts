import { Router } from "express";
import { authenticateToken } from "../middleware/authmiddlware";
import { cancelOrder, createOrder, getOrderById, getOrders } from "../controller/order.controller";

const router = Router();
router.use(authenticateToken);
router.post("/", createOrder);
router.get("/", getOrders);
router.get("/:id", getOrderById);
router.post("/:id/cancel", cancelOrder);

export default router;
