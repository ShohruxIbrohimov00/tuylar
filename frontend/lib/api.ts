import axios, { AxiosError, AxiosResponse } from "axios";
import { storage } from "./utils";
import { camelizeKeys, snakeizeKeys } from "./case";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

// ─── Request interceptor — attach token ──────
api.interceptors.request.use((config) => {
  const token = storage.get<string>("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  // camelCase → snake_case (query parametrlari va JSON body)
  if (config.params) config.params = snakeizeKeys(config.params);
  if (config.data) config.data = snakeizeKeys(config.data);
  return config;
});

// ─── Response interceptor — handle 401 ───────
api.interceptors.response.use(
  (response: AxiosResponse) => {
    // snake_case → camelCase
    response.data = camelizeKeys(response.data);
    return response;
  },
  async (error: AxiosError) => {
    if (error.response?.status === 401) {
      storage.remove("access_token");
      storage.remove("user");
      // Redirect to login — handled by the calling component
    }
    return Promise.reject(error);
  }
);

// ─── API methods ──────────────────────────────

// Vendors
export const vendorsApi = {
  list: (params?: Record<string, unknown>) =>
    api.get("/vendors", { params }),
  getById: (id: string) =>
    api.get(`/vendors/${id}`),
  getBySlug: (slug: string) =>
    api.get(`/vendors/slug/${slug}`),
  getFeatured: () =>
    api.get("/vendors/featured"),
  getReviews: (vendorId: string, params?: Record<string, unknown>) =>
    api.get(`/vendors/${vendorId}/reviews`, { params }),
  toggleFavorite: (vendorId: string) =>
    api.post(`/vendors/${vendorId}/favorite`),
};

// Venues
export const venuesApi = {
  list: (params?: Record<string, unknown>) =>
    api.get("/venues", { params }),
  getById: (id: string) =>
    api.get(`/venues/${id}`),
  getBySlug: (slug: string) =>
    api.get(`/venues/slug/${slug}`),
  getFeatured: () =>
    api.get("/venues/featured"),
  getByType: (type: string, params?: Record<string, unknown>) =>
    api.get(`/venues/type/${type}`, { params }),
  getReviews: (venueId: string, params?: Record<string, unknown>) =>
    api.get(`/venues/${venueId}/reviews`, { params }),
  toggleFavorite: (venueId: string) =>
    api.post(`/venues/${venueId}/favorite`),
};

// Auth
export const authApi = {
  sendOtp: (phone: string) =>
    api.post("/auth/send-otp", { phone }),
  verifyOtp: (phone: string, code: string) =>
    api.post("/auth/verify-otp", { phone, code }),
  me: () =>
    api.get("/auth/me"),
  updateProfile: (data: FormData) =>
    api.patch("/auth/profile", data, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  logout: () =>
    api.post("/auth/logout"),
};

// Wedding planner
export const plannerApi = {
  getWedding: () =>
    api.get("/planner/wedding"),
  createWedding: (data: Record<string, unknown>) =>
    api.post("/planner/wedding", data),
  updateWedding: (data: Record<string, unknown>) =>
    api.patch("/planner/wedding", data),
  getChecklist: () =>
    api.get("/planner/checklist"),
  toggleChecklistItem: (itemId: string) =>
    api.patch(`/planner/checklist/${itemId}/toggle`),
  addVendor: (data: Record<string, unknown>) =>
    api.post("/planner/vendors", data),
  removeVendor: (vendorId: string) =>
    api.delete(`/planner/vendors/${vendorId}`),
};

// Invitations
export const invitationsApi = {
  getTemplates: () =>
    api.get("/invitations/templates"),
  list: () =>
    api.get("/invitations"),
  getById: (id: string) =>
    api.get(`/invitations/${id}`),
  create: (data: Record<string, unknown>) =>
    api.post("/invitations", data),
  update: (id: string, data: Record<string, unknown>) =>
    api.patch(`/invitations/${id}`, data),
  delete: (id: string) =>
    api.delete(`/invitations/${id}`),
};

// Upload
export const uploadApi = {
  image: (formData: FormData) =>
    api.post("/upload/image", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  video: (formData: FormData) =>
    api.post("/upload/video", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
};
