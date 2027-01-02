import { memo, useCallback, useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import { AnimatedTick } from "./animation";

const VERSION_CLASSES = {
  v0: "px-16 py-4 sm-px-12 sm-py-4 mini-text",
  v1: "px-20 py-9 para-text",
  v2: "px-19 py-8 sm-px-10 sm-py-7 mini-text",
  v3: "w-full py-9 sm-py-12 small-text",
  icon: "p-8 inline-flex items-center justify-center",
  none: "",
};

const isColor = (s) => typeof s === "string" && (s.startsWith("#") || s.startsWith("rgb"));
const toCssColor = (c) => (isColor(c) ? c : `var(--${c}, currentColor)`);

const flyToCart = (sourceEl) => {
  if (typeof document === "undefined" || !sourceEl?.getBoundingClientRect) return;
  const target = [...document.querySelectorAll('[aria-label="Cart"]')].find((el) => el.getBoundingClientRect().width > 0);
  if (!target) return;

  const s = sourceEl.getBoundingClientRect();
  const t = target.getBoundingClientRect();
  const dx = t.left + t.width / 2 - (s.left + s.width / 2);
  const dy = t.top + t.height / 2 - (s.top + s.height / 2);

  const flyer = document.createElement("span");
  flyer.className = "cart-flyer";
  flyer.textContent = "+1";
  flyer.style.left = `${s.left + s.width / 2}px`;
  flyer.style.top = `${s.top + s.height / 2}px`;
  document.body.appendChild(flyer);

  if (typeof flyer.animate !== "function") {
    flyer.remove();
    return;
  }

  const anim = flyer.animate(
    [
      { transform: "translate(0, 0) scale(0.9)", opacity: 1 },
      { transform: `translate(${dx * 0.45}px, ${dy * 0.45 - 48}px) scale(1.2)`, opacity: 1 },
      { transform: `translate(${dx}px, ${dy}px) scale(0.35)`, opacity: 0.1 },
    ],
    { duration: 520, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
  );

  const cleanup = () => flyer.remove();
  anim.oncancel = cleanup;
  anim.onfinish = () => {
    cleanup();
    const wrap = target.closest(".relative") || target;
    wrap.animate?.(
      [
        { transform: "scale(1)" },
        { transform: "scale(1.25) rotate(-8deg)" },
        { transform: "scale(0.94) rotate(4deg)" },
        { transform: "scale(1)" },
      ],
      { duration: 360, easing: "cubic-bezier(0.3, 1.6, 0.5, 1)" }
    );
  };
};

const Button = memo(({
  text = "",
  children,
  version = "v1",
  bg = "primary",
  color = "white",
  border = "",
  className = "",
  style = {},
  onClick,
  type = "button",
  disabled = false,
  variant = "filled",
  icon = "",
  iconWidth = "16",
  iconHeight = "16",
  iconStrokeWidth = "2.5",
  iconPosition = "left",
  iconFill,
  iconStroke,
  href,
  tooltip,
  cartAnimation,
  tick,
  tickText,
  ...props
}) => {
  const [added, setAdded] = useState(false);
  const timerRef = useRef(null);
  const labelText = typeof text === "string" && text ? text : typeof children === "string" ? children : "";
  const isCartBtn = cartAnimation ?? /add\s*to\s*cart/i.test(labelText);
  const hasTick = Boolean(isCartBtn || tick);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const handleClick = useCallback(
    (e) => {
      if (disabled) return;
      if (hasTick) {
        if (isCartBtn) flyToCart(e.currentTarget);
        setAdded(true);
        clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setAdded(false), 1200);
      }
      onClick?.(e);
    },
    [disabled, hasTick, isCartBtn, onClick]
  );

  const activeIcon = added ? "Check" : icon;
  const activeStroke = added ? "#ffffff" : iconStroke || (isColor(color) ? color : style.color) || "currentColor";
  const iconEl = added ? (
    <AnimatedTick size={iconWidth} color="#ffffff" strokeWidth={iconStrokeWidth} />
  ) : activeIcon ? (
    <Icon
      name={activeIcon}
      width={iconWidth}
      height={iconHeight}
      strokeWidth={iconStrokeWidth}
      stroke={activeStroke}
      fill={iconFill}
    />
  ) : null;

  if (version === "social3d") {
    const Tag = href ? "a" : "button";
    const external = typeof href === "string" && /^https?:\/\//i.test(href);
    return (
      <Tag
        href={href}
        type={href ? undefined : type}
        target={external ? "_blank" : undefined}
        rel={external ? "noopener noreferrer" : undefined}
        onClick={href ? onClick : handleClick}
        className={`social3d-item ${className}`}
        style={style}
        {...props}
      >
        <span className="key">
          <span className="key-icon" aria-hidden="true">{iconEl}</span>
        </span>
        {tooltip && <span className="tip">{tooltip}</span>}
      </Tag>
    );
  }

  const isOutline = variant === "outline";
  const hasVisibleToken = (t) => t && t !== "none" && t !== "transparent";
  const resolvedColor =
    isOutline && color === "white"
      ? (hasVisibleToken(border) && border !== "0" ? border : hasVisibleToken(bg) ? bg : "")
      : color;

  const borderToken = border || (isOutline ? (hasVisibleToken(bg) ? bg : color !== "white" ? color : "none") : "none");
  const borderClass = borderToken === "none" || borderToken === "0" ? "border-0" : isColor(borderToken) ? "" : `border-${borderToken}`;
  const bgClass = isOutline ? "bg-transparent" : isColor(bg) ? "" : `bg-${bg}`;
  const textClass = isColor(resolvedColor) || !resolvedColor ? "" : `text-${resolvedColor}`;

  const computedStyle = {
    ...style,
    ...(disabled && { cursor: "not-allowed" }),
    ...(!isOutline && isColor(bg) && { backgroundColor: bg }),
    ...(isColor(resolvedColor)
      ? { color: resolvedColor }
      : resolvedColor && resolvedColor !== "white" && resolvedColor !== "transparent" && resolvedColor !== "none"
        ? { color: `var(--${resolvedColor}, currentColor)` }
        : null),
    border:
      borderToken === "none" || borderToken === "0"
        ? "none"
        : borderToken === "transparent"
          ? "1px solid transparent"
          : `1px solid ${toCssColor(borderToken)}`,
  };

  const content = added ? (tickText || (isCartBtn ? "Added" : "Done")) : children || text;
  const versionClass = VERSION_CLASSES[version] ?? "w-full py-7 small-text";

  return (
    <button
      type={type}
      onClick={handleClick}
      disabled={disabled}
      className={`${versionClass} btn-anim rounded-5 ${borderClass} ${bgClass} ${textClass} ${
        disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"
      } ${added ? "btn-cart-added" : ""} ${className}`}
      style={computedStyle}
      {...props}
    >
      {activeIcon ? (
        content ? (
          <span className="btn-cart-inner flex items-center justify-center gap-8 w-full">
            {iconPosition !== "right" && iconEl}
            <span>{content}</span>
            {iconPosition === "right" && iconEl}
          </span>
        ) : (
          iconEl
        )
      ) : (
        <span className={isCartBtn ? "btn-cart-inner" : undefined}>{content}</span>
      )}
    </button>
  );
});

Button.displayName = "Button";
export default Button;
