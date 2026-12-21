import React from "react";
import { Link } from "react-router-dom";
import Button from "../../common/Button";

export const Heading = React.memo(
  ({ version = "v2", tag, title, subtitle, actionText, actionLink, className = "" }) => {
    if (!title && !tag) return null;

    return (
      <div className={`flex items-end justify-between gap-12 ${className}`.trim()}>
        <div>
          {tag && (
            <p className="mini-text font-600 uppercase text-primary mb-4">
              {tag}
            </p>
          )}
          {title && (
            <h2 className={`${version === "v1" ? "title-text" : "head-text"} font-600 text-dark`}>
              {title}
            </h2>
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
