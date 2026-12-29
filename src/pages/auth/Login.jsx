import React, { useCallback } from "react";
import { useNavigate } from "react-router-dom";

import AuthLayout, { AUTH_FORM_PROPS, AuthLink, getAuthError } from "../../components/layout/sections/AuthLayout";
import FormBuilder from "../../components/forms/FormBuilder";
import { useAuth } from "../../feature";
import { showToast, upsertSavedAccount } from "../../utils";

const LOGIN_FIELDS = [
  { name: "mobile", label: "Mobile Number", type: "tel", validation: { required: true, mobile: true } },
  { name: "password", label: "Password", type: "password", validation: { required: true, minLength: 6 } },
];

const isCustomerUser = (u) =>
  String(u?.role || u?.rolename || u?.roleId?.rolename || u?.roleId?.name || "").trim().toLowerCase() === "customer";

const Login = ({ isModal = false, onClose, onSwitchView, onSuccess }) => {
  const navigate = useNavigate();
  const { login, logout, loading } = useAuth();
  const switchTo = useCallback((view) => (onSwitchView ? onSwitchView(view) : navigate("/")), [onSwitchView, navigate]);

  const handleSubmit = useCallback(
    async ({ mobile, password }) => {
      try {
        const res = await login({ mobile: (mobile || "").trim(), password: password || "" }).unwrap();
        if (!isCustomerUser(res?.user)) {
          await logout();
          return showToast("Only customer accounts can sign in here.", "danger");
        }
        upsertSavedAccount(res.user, res.token);
        showToast("Logged in successfully!", "success");
        if (onSuccess) onSuccess(res.user);
        else if (onClose) onClose();
        else navigate("/");
      } catch (err) {
        showToast(getAuthError(err, "Invalid credentials"), "danger");
      }
    },
    [login, logout, onSuccess, onClose, navigate],
  );

  return (
    <AuthLayout
      isModal={isModal}
      onClose={onClose}
      title="Welcome back"
      subtitle="Please enter your details."
      footer={
        <div className="grid-cols-1 gap-8">
          <p className="font-400 mini-text text-gray">
            Forgot password? <AuthLink onClick={() => switchTo("forgot")}>Click here</AuthLink>
          </p>
          <p className="font-400 small-text text-gray">
            Don&apos;t have an account?{" "}
            <AuthLink onClick={() => switchTo("register")}>Sign up</AuthLink>
          </p>
        </div>
      }
    >
      <FormBuilder
        {...AUTH_FORM_PROPS}
        fields={LOGIN_FIELDS}
        submitText={loading ? "Signing in..." : "Login Now"}
        isSubmitting={loading}
        onSubmit={handleSubmit}
      />
    </AuthLayout>
  );
};

export default React.memo(Login);
