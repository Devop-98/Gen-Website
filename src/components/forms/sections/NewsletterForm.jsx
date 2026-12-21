import React from "react";
import Button from "../../common/Button";

const NewsletterForm = React.memo(
  ({
    onSubmit,
    email = "",
    onEmailChange,
    placeholder = "Enter your email address",
    isSubscribed = false,
    buttonText = "Subscribe",
  }) => {
    return (
      <form onSubmit={onSubmit} className="flex items-center gap-8 mt-12">
        <input
          type="email"
          required
          value={email}
          onChange={onEmailChange}
          placeholder={placeholder}
          aria-label={placeholder}
          className="w-full px-14 py-10 rounded-5 border-ec bg-white text-dark small-text"
        />
        <Button
          type="submit"
          text={isSubscribed ? "Subscribed" : buttonText}
          version="v1"
          bg="primary"
          color="white"
          className="rounded-5"
        />
      </form>
    );
  }
);

NewsletterForm.displayName = "NewsletterForm";
export default NewsletterForm;
