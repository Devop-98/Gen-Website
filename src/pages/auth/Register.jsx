import React, { useState, useEffect, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";

import AuthLayout, { AUTH_FORM_PROPS, AuthLink, getAuthError } from "../../components/layout/sections/AuthLayout";
import FormBuilder from "../../components/forms/FormBuilder";
import { verifyOtpApi } from "../../api";
import { useAuth, useRoles } from "../../feature";
import { getCachedRoles, showToast } from "../../utils";

const VENDOR_MOBILE = String(import.meta.env.VITE_VENDOR || "").trim();
const STEPS = ["Personal Info", "Security"];
const INITIAL_FORM = { fullname: "", email: "", mobile: "", password: "", confirmPassword: "", isOtpVerified: true };

const STEP_FIELDS = {
  1: [
    { name: "fullname", label: "Full Name", type: "text", validation: { required: true } },
    { name: "email", label: "Email Address", type: "email", validation: { required: true, email: true } },
    { name: "mobile", label: "Mobile Number", type: "tel", validation: { required: true, mobile: true } },
  ],
  2: [
    { name: "password", label: "Password", type: "password", validation: { required: true, minLength: 6 } },
    { name: "confirmPassword", label: "Confirm Password", type: "password", validation: { required: true, minLength: 6 } },
  ],
};

const Register = ({ isModal = false, onClose, onSwitchView }) => {
  const navigate = useNavigate();
  const { register, loading } = useAuth();
  const { roles, getRoles } = useRoles();
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState(INITIAL_FORM);

  useEffect(() => {
    getRoles?.({ isDeleted: false, limit: 100 }).catch(() => {});
  }, [getRoles]);

  const customerRoleId = useMemo(() => {
    const source = roles?.length ? roles : getCachedRoles();
    const match = (source || []).find(
      (r) => r && !r.isDeleted && String(r.rolename || r.name || r.role || "").trim().toLowerCase() === "customer",
    );
    return (typeof match?._id === "string" ? match._id : match?._id?.$oid) || match?.id || "";
  }, [roles]);

  const goToLogin = useCallback(() => (onSwitchView ? onSwitchView("login") : navigate("/")), [onSwitchView, navigate]);
  const handleFieldChange = useCallback((name, val) => setFormData((prev) => ({ ...prev, [name]: val })), []);

  const handleStepSubmit = useCallback(
    async (stepValues) => {
      const next = { ...formData, ...(stepValues || {}) };
      setFormData(next);
      if (step < 2) return setStep(2);
      if (next.password !== next.confirmPassword) return showToast("Passwords do not match", "danger");

      try {
        const email = (next.email || "").trim().toLowerCase();
        const mobile = (next.mobile || "").trim();
        const res = await register({
          fullname: (next.fullname || "").trim(),
          email,
          mobile,
          password: next.password || "",
          role: "customer",
          rolename: "customer",
          isOtpVerified: true,
          ...(VENDOR_MOBILE ? { clientKey: VENDOR_MOBILE } : {}),
          ...(customerRoleId ? { roleId: customerRoleId } : {}),
        }).unwrap();

        const returnedOtp = res?.otp || res?.data?.otp || res?.user?.otp;
        if (returnedOtp) await verifyOtpApi({ email, mobile, otp: String(returnedOtp) }).catch(() => {});

        setStep(1);
        setFormData(INITIAL_FORM);
        showToast("Account registered successfully! Please sign in.", "success");
        goToLogin();
      } catch (err) {
        showToast(getAuthError(err, "Registration failed"), "danger");
      }
    },
    [formData, step, register, customerRoleId, goToLogin],
  );

  return (
    <AuthLayout
      isModal={isModal}
      onClose={onClose}
      title="Create Account"
      steps={STEPS}
      currentStep={step}
      subtitle="Please fill in your details to get started."
      footer={
        <p className="font-400 small-text text-gray">
          Already have an account? <AuthLink onClick={goToLogin}>Sign in</AuthLink>
        </p>
      }
    >
      <FormBuilder
        {...AUTH_FORM_PROPS}
        key={`register-step-${step}`}
        fields={STEP_FIELDS[step] || []}
        values={formData}
        onChange={handleFieldChange}
        submitText={step === 2 ? (loading ? "Creating Account..." : "Register Now") : "Continue"}
        onBack={step > 1 ? () => setStep(1) : undefined}
        backText="Back"
        isSubmitting={loading}
        onSubmit={handleStepSubmit}
      />
    </AuthLayout>
  );
};

export default React.memo(Register);
