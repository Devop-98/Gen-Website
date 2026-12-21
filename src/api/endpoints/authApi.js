import axios from "axios";

const getApiBase = () => (import.meta.env.VITE_API_URL || "").replace(/\/+$/, "");

export const forgotPasswordApi = async (data) => {
  const base = getApiBase();
  if (!base) {
    return { data: { message: "OTP sent to your contact." } };
  }
  return axios.post(`${base}/api/auth/forgot-password`, data);
};

export const verifyForgotOtpApi = async (data) => {
  const base = getApiBase();
  if (!base) {
    return { data: { message: "OTP verified." } };
  }
  return axios.post(`${base}/api/auth/verify-forgot-otp`, data);
};

export const resetPasswordApi = async (data) => {
  const base = getApiBase();
  if (!base) {
    return { data: { message: "Password reset successfully." } };
  }
  return axios.post(`${base}/api/auth/reset-password`, data);
};
