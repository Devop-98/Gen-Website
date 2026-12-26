import React, { useState, useCallback, useMemo } from "react";
import { useNavigate } from "react-router-dom";

import AuthLayout, { AUTH_FORM_PROPS, AuthLink, getAuthError } from "../../components/layout/sections/AuthLayout";
import FormBuilder from "../../components/forms/FormBuilder";
import OtpStep from "./OtpStep";
import { useAuth } from "../../feature";
import { maskContact, showToast } from "../../utils";

const STEPS = ["Mobile", "Verify OTP", "New Password"];

const STEP_FIELDS = {
  1: [{ name: "mobile", label: "Registered Mobile Number", type: "tel", validation: { required: true, mobile: true } }],
  3: [
    { name: "newPassword", label: "New Password", type: "password", validation: { required: true, minLength: 6 } },
    { name: "confirmPassword", label: "Confirm Password", type: "password", validation: { required: true, minLength: 6 } },
  ],
};

const STEP_TITLES = { 1: "Forgot Password?", 2: "Verify OTP", 3: "Reset Password" };

const ForgotPassword = ({ isModal = false, onSwitchView }) => {
  const navigate = useNavigate();
  const { forgotPassword, verifyForgotOtp, resetPassword } = useAuth();
  const [step, setStep] = useState(1);
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const goToLogin = useCallback(() => (onSwitchView ? onSwitchView("login") : navigate("/")), [onSwitchView, navigate]);

  const runAction = useCallback(async (fn, fallback) => {
    setSubmitting(true);
    try {
      await fn();
    } catch (err) {
      showToast(getAuthError(err, fallback), "danger");
    } finally {
      setSubmitting(false);
    }
  }, []);

  const sendOtp = useCallback(
    (target = mobile) => {
      const cleanMobile = (target || "").trim();
      return runAction(async () => {
        await forgotPassword({ mobile: cleanMobile }).unwrap();
        setMobile(cleanMobile);
        setStep(2);
        showToast("Verification OTP sent to your mobile number.", "success");
      }, "Failed to send OTP");
    },
    [forgotPassword, mobile, runAction],
  );

  const handleVerifyOtp = useCallback(
    (e) => {
      e?.preventDefault?.();
      if (otp.trim().length < 4) return showToast("Please enter the 4-digit OTP", "warning");
      return runAction(async () => {
        await verifyForgotOtp({ mobile, otp: otp.trim() }).unwrap();
        setStep(3);
        showToast("OTP verified. Set your new password.", "success");
      }, "Invalid OTP code");
    },
    [verifyForgotOtp, mobile, otp, runAction],
  );

  const handleResetPassword = useCallback(
    ({ newPassword, confirmPassword }) => {
      if (newPassword !== confirmPassword) return showToast("Passwords do not match", "danger");
      return runAction(async () => {
        await resetPassword({ mobile, otp: otp.trim(), password: newPassword, newPassword }).unwrap();
        showToast("Password reset successfully! Please log in.", "success");
        setStep(1);
        setMobile("");
        setOtp("");
        goToLogin();
      }, "Failed to reset password");
    },
    [resetPassword, mobile, otp, goToLogin, runAction],
  );

  const subtitle = useMemo(() => {
    if (step === 1) return "Enter your registered mobile number to receive a 4-digit OTP.";
    if (step === 2) {
      return (
        <>
          Enter the 4-digit code sent to <span className="text-dark font-600">{maskContact(mobile)}</span>
        </>
      );
    }
    return "Choose a strong new password.";
  }, [step, mobile]);

  return (
    <AuthLayout
      isModal={isModal}
      heroTitle="Reset Access!"
      title={STEP_TITLES[step]}
      subtitle={subtitle}
      steps={STEPS}
      currentStep={step}
      footer={
        <AuthLink className="text-primary font-500 small-text" onClick={goToLogin}>
          Back to sign in
        </AuthLink>
      }
    >
      {step === 2 ? (
        <OtpStep
          otp={otp}
          onChange={setOtp}
          onSubmit={handleVerifyOtp}
          onBack={() => setStep(1)}
          onResend={() => sendOtp(mobile)}
          loading={submitting}
        />
      ) : (
        <FormBuilder
          {...AUTH_FORM_PROPS}
          key={`forgot-step-${step}`}
          fields={STEP_FIELDS[step]}
          submitText={
            step === 1
              ? submitting ? "Sending OTP..." : "Send OTP"
              : submitting ? "Updating..." : "Reset Password"
          }
          isSubmitting={submitting}
          onSubmit={step === 1 ? (d) => sendOtp(d.mobile) : handleResetPassword}
        />
      )}
    </AuthLayout>
  );
};

export default React.memo(ForgotPassword);
