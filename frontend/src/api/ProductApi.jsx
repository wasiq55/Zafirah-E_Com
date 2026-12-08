import { axiosInstance } from "../config/axiosInstance";

export const fetchProductDetail = async (id) => {
  try {
    let response = await axiosInstance.get(`/products/product-detail/${id}`);

    if (response) {
      return response.data.product;
    }
  } catch (error) {
    console.log("Error in product details", error);
  }
};

export const createProduct = async (data) => {
  try {
    console.log("Creating product with data:", data);
    const res = await axiosInstance.post("/products/create-product", data, {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    });
    console.log("Product creation response:", res);
    return res;
  } catch (error) {
    console.error("Error in creating products: ", error);
  }
};

export const fetchAllProducts = async (
  search = "",
  page = 1,
  limit = 20,
  category = ""
) => {
  try {
    const params = new URLSearchParams();
    if (search) params.append("search", search);
    if (category && category !== "All Products") {
      params.append("category", category);
    }
    params.append("page", page.toString());
    params.append("limit", limit.toString());

    const response = await axiosInstance.get(
      `/products/all-products?${params}`
    );
    return response.data;
  } catch (error) {
    console.error("Error fetching products:", error);
    throw error;
  }
};

export const fetchSellerProducts = async () => {
  try {
    const res = await axiosInstance.get("/products/seller-products");
    if (res) {
      return res.data.products;
    }
  } catch (error) {
    console.log("Error while seller products fetching: ", error);
  }
};

export const updateProduct = async (id, data) => {
  const res = await axiosInstance.put(`/products/update-product/${id}`, data);
  return res.data;
};

export const updateProductStock = async (id, stock) => {
  const res = await axiosInstance.patch(`/products/update-stock/${id}`, {
    stock,
  });
  return res.data;
};

export const deleteProduct = async (id) => {
  const res = await axiosInstance.delete(`/products/delete-product/${id}`);
  return res.data;
};

export const addProductReview = async (id, review) => {
  const res = await axiosInstance.post(`/products/${id}/reviews`, review);
  return res.data;
};

export const fetchStudioStorefront = async (sellerId) => {
  const res = await axiosInstance.get(`/products/studio/${sellerId}`);
  return res.data;
};

export const askProductQuestion = async (id, question) => {
  const res = await axiosInstance.post(`/products/${id}/questions`, { question });
  return res.data;
};

export const answerProductQuestion = async (productId, questionId, answer) => {
  const res = await axiosInstance.patch(
    `/products/${productId}/questions/${questionId}/answer`,
    { answer }
  );
  return res.data;
};

export const fetchSellerQuestions = async () => {
  const res = await axiosInstance.get("/products/seller-questions");
  return res.data;
};

export const subscribeStockAlert = async (id, email) => {
  const res = await axiosInstance.post(`/products/${id}/stock-alert`, { email });
  return res.data;
};
