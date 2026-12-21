import React from "react";

export const Avatar = React.memo(({ src, name = "User", size = 36, className = "", style = {} }) => {
  const [imgError, setImgError] = React.useState(false);

  const initials = React.useMemo(() => {
    const parts = String(name || "U").trim().split(/\s+/);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return (parts[0]?.[0] || "U").toUpperCase();
  }, [name]);

  const baseStyle = {
    width: `${size}px`,
    height: `${size}px`,
    minWidth: `${size}px`,
    minHeight: `${size}px`,
    fontSize: `${Math.max(11, Math.round(size * 0.38))}px`,
    ...style,
  };

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt={name}
        width={size}
        height={size}
        onError={() => setImgError(true)}
        className={`rounded-full object-cover ${className}`.trim()}
        style={baseStyle}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`rounded-full bg-primary text-white flex items-center justify-center font-600 select-none ${className}`.trim()}
      style={baseStyle}
    >
      {initials}
    </div>
  );
});

Avatar.displayName = "Avatar";
export default Avatar;
