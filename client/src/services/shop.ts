import axios from "axios";

const shopApi = axios.create({ baseURL: "/api/shop", headers: { "Content-Type": "application/json" } });

shopApi.interceptors.request.use((config) => {
  const token = localStorage.getItem("shopToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

shopApi.interceptors.response.use(
  (r) => r,
  async (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("shopToken");
      localStorage.removeItem("shopCustomer");
      window.location.href = "/shop/login";
    }
    return Promise.reject(error);
  }
);

export { shopApi };

export const shopService = {
  listProducts(params?: any) { return shopApi.get("/products", { params }).then((r) => r.data) as Promise<any>; },
  getProduct(id: string) { return shopApi.get(`/products/${id}`).then((r) => r.data) as Promise<any>; },
  listCategories() { return shopApi.get("/products/categories").then((r) => r.data) as Promise<any>; },
  listBrands() { return shopApi.get("/products/brands").then((r) => r.data) as Promise<any>; },

  register(input: { firstName: string; lastName: string; email: string; password: string; phone?: string }) { return shopApi.post("/auth/register", input).then((r) => r.data) as Promise<any>; },
  login(email: string, password: string) { return shopApi.post("/auth/login", { email, password }).then((r) => r.data) as Promise<any>; },

  getProfile() { return shopApi.get("/profile").then((r) => r.data) as Promise<any>; },
  updateProfile(input: any) { return shopApi.put("/profile", input).then((r) => r.data) as Promise<any>; },
  changePassword(currentPassword: string, newPassword: string) { return shopApi.put("/profile/password", { currentPassword, newPassword }).then((r) => r.data) as Promise<any>; },

  placeOrder(input: any) { return shopApi.post("/checkout", input).then((r) => r.data) as Promise<any>; },
  listOrders(params?: any) { return shopApi.get("/orders", { params }).then((r) => r.data) as Promise<any>; },
  getOrder(id: string) { return shopApi.get(`/orders/${id}`).then((r) => r.data) as Promise<any>; },

  createReview(input: any) { return shopApi.post("/reviews", input).then((r) => r.data) as Promise<any>; },

  getWishlist() { return shopApi.get("/wishlist").then((r) => r.data) as Promise<any>; },
  addToWishlist(productId: string) { return shopApi.post("/wishlist", { productId }).then((r) => r.data) as Promise<any>; },
  removeFromWishlist(productId: string) { return shopApi.delete(`/wishlist/${productId}`).then((r) => r.data) as Promise<any>; },

  listAddresses() { return shopApi.get("/addresses").then((r) => r.data) as Promise<any>; },
  createAddress(input: any) { return shopApi.post("/addresses", input).then((r) => r.data) as Promise<any>; },
  updateAddress(id: string, input: any) { return shopApi.put(`/addresses/${id}`, input).then((r) => r.data) as Promise<any>; },
  deleteAddress(id: string) { return shopApi.delete(`/addresses/${id}`).then((r) => r.data) as Promise<any>; },
};
