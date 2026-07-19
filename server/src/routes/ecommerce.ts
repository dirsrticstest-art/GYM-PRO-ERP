import { Router } from "express";
import { EcommerceController } from "../controllers/ecommerceController";
import { validate } from "../utils/validate";
import jwt from "jsonwebtoken";
import { config } from "../config";
import {
  storeProductQuerySchema, customerRegisterSchema, customerLoginSchema,
  placeOrderSchema, createReviewSchema, updateProfileSchema,
  changePasswordSchema, shippingAddressSchema,
} from "../validators/ecommerceValidator";

const router = Router();
const c = new EcommerceController();

function authCustomer(req: any, _res: any, next: any) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) return _res.status(401).json({ success: false, message: "Authentication required" });
  const token = authHeader.split(" ")[1];
  try {
    const decoded = jwt.verify(token, config.jwt.secret) as any;
    req.customerId = decoded.customerId;
    next();
  } catch { return _res.status(401).json({ success: false, message: "Invalid token" }); }
}

router.get("/products", validate(storeProductQuerySchema, "query"), c.listProducts);
router.get("/products/categories", c.listCategories);
router.get("/products/brands", c.listBrands);
router.get("/products/:id", c.getProduct);

router.post("/auth/register", validate(customerRegisterSchema), c.register);
router.post("/auth/login", validate(customerLoginSchema), c.login);

router.get("/profile", authCustomer, c.getProfile);
router.put("/profile", authCustomer, validate(updateProfileSchema), c.updateProfile);
router.put("/profile/password", authCustomer, validate(changePasswordSchema), c.changePassword);

router.post("/checkout", authCustomer, validate(placeOrderSchema), c.placeOrder);
router.get("/orders", authCustomer, c.listOrders);
router.get("/orders/:id", authCustomer, c.getOrder);

router.post("/reviews", authCustomer, validate(createReviewSchema), c.createReview);

router.get("/wishlist", authCustomer, c.getWishlist);
router.post("/wishlist", authCustomer, c.addToWishlist);
router.delete("/wishlist/:productId", authCustomer, c.removeFromWishlist);

router.get("/addresses", authCustomer, c.listAddresses);
router.post("/addresses", authCustomer, validate(shippingAddressSchema), c.createAddress);
router.put("/addresses/:id", authCustomer, validate(shippingAddressSchema), c.updateAddress);
router.delete("/addresses/:id", authCustomer, c.deleteAddress);

export { router as ecommerceRouter };
