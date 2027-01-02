import React from "react";
import { Link } from "react-router-dom";
import Button from "../../common/Button";
import { ShrinkingHeadline } from "../../common/animation";

export const Heading = React.memo(
  ({ version = "v2", tag, title, subtitle, actionText, actionLink, className = "" }) => {
    if (!title && !tag) return null;

    return (
      <div className={`flex items-center justify-between gap-12 ${className}`.trim()}>
        <div>
          {tag && (
            <p className="small-text font-500 uppercase text-primary mb-4">
              {tag}
            </p>
          )}
          {title && (
            <ShrinkingHeadline as="h2" minScale={0.92} className={`${version === "v1" ? "head-text" : "head-text"} font-500 text-dark`}>
              {title}
            </ShrinkingHeadline>
          )}
          {subtitle && (
            <p className="small-text text-gray mt-4">{subtitle}</p>
          )}
        </div>
        {actionText && actionLink && (
          <Link to={actionLink}>
            <Button text={actionText} version="v2" variant="outline" bg="primary" color="primary" className="rounded-20" />
          </Link>
        )}
      </div>
    );
  }
);

Heading.displayName = "Heading";
export default Heading;
