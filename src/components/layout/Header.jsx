import React from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";

import Container from "../common/Container";
import Image from "../common/Image";
import Icon from "../common/Icon";
import Button from "../common/Button";
import Modal from "../common/Modal";
import Dropdown from "../common/Dropdown";
import Badge from "../common/Badge";
import Fields from "../forms/Fields";
import {
  apiSlice,
  getUsersApi,
  useClearAllNotificationsMutation,
  useGetNotificationsQuery,
  useMarkNotificationReadMutation,
  useRespondNotificationActionMutation,
} from "../../api";
import {
  useUsers,
  normalizeUser,
  useAuth,
  setAuthUser,
  useCart,
  useProducts,
  useProductCategories,
  useVendorConfig,
} from "../../feature";
import {
  header,
  resolveImagePath,
  ALL_LANGUAGES,
  changeWebsiteLanguage,
  getSavedLanguage,
  formatRelativeTime,
  getAccountId,
  getSavedAccounts,
  getInitials,
  findVendorByMobile,
  pickUrl,
  unwrapUserList,
  matchesVendorRef,
  formatVendorAddress,
  buildProfileSummary,
  buildAccountSwitcherList,
  buildDynamicMegaMenu,
  isAdminOrDevAdmin,
  showToast,
  signOutAllAccounts,
  signOutCurrentAccount,
  switchAccountSession,
  upsertSavedAccount,
} from "../../utils";
import Login from "../../pages/auth/Login";
import Register from "../../pages/auth/Register";
import ForgotPassword from "../../pages/auth/ForgotPassword";

const VENDOR_MOBILE = String(import.meta.env.VITE_VENDOR || "").trim();

const LogoClass = "w-15 sm-w-85";
const NavigationClass = "w-55";
const ActionClass = "w-35 sm-w-15";
const CategoryClass = "";

const getNavColor = (isStickyConfig, isHeaderWhite, isActive = false) => {
  if (isActive) return "var(--primary)";
  return !isStickyConfig || isHeaderWhite ? "var(--dark)" : "var(--white)";
};

const getIconColor = (isStickyConfig, isHeaderWhite) =>
  !isStickyConfig || isHeaderWhite ? "#161616" : "#FFFFFF";

const HeaderTopBar = React.memo(({ show, vendorUser }) => {
  if (!show) return null;
  const loc = formatVendorAddress(vendorUser?.address) || header.topBar?.location || "Mumbai";
  const email = vendorUser?.email || header.topBar?.email || "jubliant@gmail.com";
  const timing = header.topBar?.timing || "Mon–Fri 09:00 AM – 06:00 PM";

  return (
    <Container style={{ background: "var(--primary)" }} className="sm-hidden md-hidden">
      <div className="py-4 w-full flex items-center justify-between mini-text text-white">
        <div className="flex items-center gap-12">
          <div className="flex items-center gap-6">
            <Icon name="MapPin" width="14" height="14" stroke="var(--white)" />
            <p>{loc}</p>
          </div>
          <span>|</span>
          <div className="flex items-center gap-6">
            <Icon name="Mail" width="14" height="14" stroke="var(--white)" />
            <a href={`mailto:${email}`} className="text-white">
              {email}
            </a>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <Icon name="Clock" width="14" height="14" stroke="var(--white)" />
          <p>{timing}</p>
        </div>
      </div>
    </Container>
  );
});
HeaderTopBar.displayName = "HeaderTopBar";

const HeaderLogo = React.memo(({ logoSrc, logoAlt, isStickyConfig, isHeaderWhite, onCloseMobile }) => (
  <NavLink to="/home" className={LogoClass} onClick={onCloseMobile}>
    {logoSrc ? (
      <Image
        src={logoSrc}
        alt={logoAlt || "Jubilant Metal And Alloys"}
        className="object-contain w-full sm-w-50"
        style={{ height: "60px" }}
      />
    ) : (
      <span
        className="font-600 mid-text"
        style={{ color: getNavColor(isStickyConfig, isHeaderWhite) }}
      >
        {logoAlt || "Jubilant Metal And Alloys"}
      </span>
    )}
  </NavLink>
));
HeaderLogo.displayName = "HeaderLogo";

const LanguageDropdown = React.memo(({ isStickyConfig, isHeaderWhite, align = "right", className = "", showFlagOnMobile = true }) => {
  const [isOpen, setIsOpen] = React.useState(false);
  const [currentCode, setCurrentCode] = React.useState("en");
  const triggerRef = React.useRef(null);

  React.useEffect(() => {
    const sync = () => setCurrentCode(getSavedLanguage());
    sync();
    window.addEventListener("language-changed", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("language-changed", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const currentLang = ALL_LANGUAGES.find((l) => l.code === currentCode) || ALL_LANGUAGES[0];
  const color = isOpen ? "var(--primary)" : getNavColor(isStickyConfig, isHeaderWhite, false);

  return (
    <div className={`relative flex items-center notranslate ${className}`} translate="no">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="font-500 para-text px-10 sm-px-4 cursor-pointer flex items-center gap-6 select-none bg-transparent border-0"
        style={{ color }}
        aria-label="Select Language"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <Icon name="Globe" width="16" height="16" stroke={color} />
        <span className={showFlagOnMobile ? "sm-hidden" : undefined}>{currentLang.nativeName}</span>
        {showFlagOnMobile && (
          <span className="hidden sm-inline mini-text font-600 uppercase px-4 py-2 rounded-3 bg-forth text-gray">{currentLang.flag}</span>
        )}
        <Icon
          name="ChevronDown"
          width="13"
          height="13"
          stroke={color}
          style={{ transition: "transform 0.2s ease", transform: isOpen ? "rotate(180deg)" : "rotate(0deg)" }}
        />
      </button>

      <Dropdown
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        triggerRef={triggerRef}
        align={align}
        minWidth="180px"
        style={{ maxHeight: "300px", overflowY: "auto" }}
        className="rounded-5 b-shadow border-ec py-4"
      >
        <div role="listbox" aria-label="Languages" className="grid-cols-1">
          {ALL_LANGUAGES.map((lang) => {
            const isSelected = currentLang.code === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  changeWebsiteLanguage(lang.code);
                  setIsOpen(false);
                }}
                className={`w-full px-14 py-8 cursor-pointer flex items-center justify-between transition-colors border-0 text-left ${isSelected ? "bg-forth text-primary font-600" : "bg-transparent text-dark hover:bg-forth"}`}
              >
                <span className="flex items-center gap-8">
                  <span className="mini-text font-600 px-4 py-2 rounded-3 bg-forth text-gray">{lang.flag}</span>
                  <span className="small-text">{lang.nativeName}</span>
                </span>
                {isSelected && <Icon name="Check" width="14" height="14" stroke="var(--primary)" />}
              </button>
            );
          })}
        </div>
      </Dropdown>
    </div>
  );
});
LanguageDropdown.displayName = "LanguageDropdown";

const NavItem = React.memo(
  ({
    item,
    pathname,
    hoveredNav,
    activeMegaMenu,
    isStickyConfig,
    isHeaderWhite,
    onMouseEnter,
    onMouseLeave,
    textClass = "para-text px-16",
    iconSize = "18",
    isBottom = false,
  }) => {
    const isActive = pathname === item.href;
    const isHovered = hoveredNav === (item.label || item.href);
    const isItemMegaActive = Boolean(activeMegaMenu) && item.megaMenuKey && item.megaMenuKey === activeMegaMenu;
    const linkColor = isBottom
      ? getNavColor(isStickyConfig, isHeaderWhite, isActive || isHovered || isItemMegaActive)
      : isHovered || isItemMegaActive
        ? "var(--primary)"
        : !isStickyConfig || isHeaderWhite
          ? "var(--dark)"
          : "var(--white)";

    return (
      <div
        onMouseEnter={() => onMouseEnter(item)}
        onMouseLeave={onMouseLeave}
        className="relative flex items-center h-full"
        style={isBottom ? { minWidth: "max-content" } : undefined}
      >
        <NavLink
          to={item.href || "/product"}
          className={`font-500 cursor-pointer flex items-center gap-6 ${textClass}`}
          style={{
            color: linkColor,
            ...(!isBottom && {
              borderBottom: isActive ? "2px solid var(--primary)" : "2px solid transparent",
              paddingBottom: "3px",
            }),
          }}
        >
          <span>{item.label}</span>
          {item.badge && <Badge text={item.badge} color={item.badgeColor || item.badgeTheme} size="xs" shape="pill" />}
          {item.hasMegaMenu && (
            <Icon
              name="ChevronDown"
              width={iconSize}
              height={iconSize}
              stroke={linkColor}
              style={{
                transition: "transform 0.2s ease",
                transform: isItemMegaActive ? "rotate(180deg)" : "rotate(0deg)",
              }}
            />
          )}
        </NavLink>
      </div>
    );
  }
);
NavItem.displayName = "NavItem";

const HeaderNavigation = React.memo(
  ({ pathname, hoveredNav, activeMegaMenu, isStickyConfig, isHeaderWhite, onNavMouseEnter, onNavMouseLeave }) => (
    <div className={`${NavigationClass} sm-hidden md-hidden flex items-center h-full gap-4`}>
      {header.navLinks?.map((item) => (
        <NavItem
          key={item.href}
          item={item}
          pathname={pathname}
          hoveredNav={hoveredNav}
          activeMegaMenu={activeMegaMenu}
          isStickyConfig={isStickyConfig}
          isHeaderWhite={isHeaderWhite}
          onMouseEnter={onNavMouseEnter}
          onMouseLeave={onNavMouseLeave}
        />
      ))}
    </div>
  )
);
HeaderNavigation.displayName = "HeaderNavigation";

const HeaderBottomBar = React.memo(
  ({ show, categoryMenuItems = [], pathname, hoveredNav, activeMegaMenu, isStickyConfig, isHeaderWhite, onNavMouseEnter, onNavMouseLeave }) => {
    if (!show || !categoryMenuItems.length) return null;

    return (
      <div className="sm-hidden md-hidden w-full" style={{ borderTop: "1px solid rgba(255, 255, 255, 0.1)" }}>
        <Container>
          <div className={`${CategoryClass} flex items-center w-full py-16 overflow-auto`} style={{ gap: "26px" }}>
            {categoryMenuItems.map((item, idx) => (
              <NavItem
                key={item.label || idx}
                item={item}
                pathname={pathname}
                hoveredNav={hoveredNav}
                activeMegaMenu={activeMegaMenu}
                isStickyConfig={isStickyConfig}
                isHeaderWhite={isHeaderWhite}
                onMouseEnter={onNavMouseEnter}
                onMouseLeave={onNavMouseLeave}
                textClass="small-text capitalize"
                iconSize="20"
                isBottom
              />
            ))}
          </div>
        </Container>
      </div>
    );
  }
);
HeaderBottomBar.displayName = "HeaderBottomBar";

const CartButton = React.memo(({ isMobile = false, isStickyConfig = true, isHeaderWhite = false }) => {
  const { cartQty, setIsCartOpen } = useCart();
  const isDarkText = !isStickyConfig || isHeaderWhite;
  const stroke = isMobile ? (isDarkText ? "#161616" : "#ffffff") : isDarkText ? "var(--primary)" : "#ffffff";

  return (
    <div className={`relative inline-flex ${isMobile ? "items-center justify-center" : ""}`}>
      <Button
        aria-label="Cart"
        onClick={() => setIsCartOpen(true)}
        icon="Bag"
        iconWidth={isMobile ? "22" : "17"}
        iconHeight={isMobile ? "22" : "17"}
        iconStrokeWidth={isMobile ? "1.5" : "1.8"}
        variant={isMobile ? "filled" : "outline"}
        border={isMobile ? "none" : isDarkText ? "primary" : "#ffffff73"}
        color={isDarkText ? "primary" : "#ffffff"}
        iconStroke={stroke}
        version="icon"
        bg="transparent"
      />
      {cartQty > 0 && (
        <span
          className="absolute bg-primary text-white rounded-full flex items-center justify-center pointer-events-none font-600"
          style={
            isMobile
              ? { top: "-2px", right: "-2px", width: "17px", height: "17px", fontSize: "10px" }
              : { top: "-5px", right: "-5px", width: "18px", height: "18px", fontSize: "10px" }
          }
        >
          {cartQty}
        </span>
      )}
    </div>
  );
});
CartButton.displayName = "CartButton";

const CartDrawer = React.memo(({ isPrice, onNavigate }) => {
  const {
    cartItems,
    cartQty,
    subtotal,
    removeFromCart,
    updateQuantity,
    isCartOpen,
    setIsCartOpen,
  } = useCart();

  const closeCart = React.useCallback(() => setIsCartOpen(false), [setIsCartOpen]);

  return (
    <Modal
      type="sidebar"
      placement="right"
      size="sm"
      title={
        <div className="flex items-center gap-8">
          <span>Your cart</span>
          <Badge text={cartQty} color={cartQty > 0 ? "primary" : "secondary"} size="sm" shape="pill" />
        </div>
      }
      footer={null}
      isOpen={isCartOpen}
      onClose={closeCart}
    >
      <div className="grid-cols-1 items-start gap-12 pb-20 h-500 overflow-auto">
        {cartItems.length > 0 ? (
          <div className="grid-cols-1 gap-12">
            {cartItems.map((item) => (
              <div key={item.id} className="flex gap-12 items-center relative bg-forth p-10 rounded-5">
                <div className="w-35 h-100px rounded-5 overflow-hidden bg-forth">
                  <Image src={resolveImagePath(item.image)} alt={item.name} className="flex w-full h-full object-cover" />
                </div>
                <div className="w-65">
                  <p className="mini-text text-gray font-400">{item.category}</p>
                  <h4 className="headmini-text text-dark font-600 line-clamp1 pr-20">{item.name}</h4>
                  {item.color && item.color !== "Default" && (
                    <p className="mini-text text-gray">Color: {item.color}</p>
                  )}
                  <div className="flex items-end justify-between mt-8">
                    <Fields type="quantity" value={item.quantity} onChange={(val) => updateQuantity(item.id, val)} />
                    {isPrice && <p className="small-text font-600 text-dark">₹{((Number(item.price) || 0) * item.quantity).toFixed(2)}</p>}
                  </div>
                </div>
                <Button
                  icon="Trash"
                  version='none'
                  bg='transparent'
                  color='gray'
                  aria-label="Remove item"
                  onClick={() => removeFromCart(item.id)}
                  className="absolute top-0 right-0 my-8 mx-3"
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-40 bg-forth rounded-10">
            <Icon name="Bag" width="48" height="48" stroke="var(--primary)" className="mx-auto mb-10" />
            <p className="small-text font-500 capitalize text-gray">Your cart is empty</p>
          </div>
        )}
      </div>

      <div className="fixed bottom-0 left-0 w-full bg-forth">
        <div className="p-15">
          {isPrice && (
            <div className="flex items-end w-full">
              <div className="w-80">
                <h4 className="mid-text text-dark font-600">Estimated total</h4>
                <p className="mini-text text-gray">Taxes and shipping at checkout</p>
              </div>
              <p className="small-text text-dark font-600 w-20 text-right">₹{subtotal.toFixed(2)}</p>
            </div>
          )}
          <div className="grid-cols-2 gap-12 mt-12">
            <Button
              text="Explore More"
              onClick={() => { closeCart(); onNavigate("/product"); }}
              version="v3"
              bg="tertiary"
              color="dark"
              className="rounded-30 font-500"
            />
            <Button
              text="Continue Shopping"
              onClick={() => { closeCart(); onNavigate("/cart"); }}
              version="v3"
              bg="dark"
              color="white"
              className="rounded-30 font-500"
            />
          </div>
        </div>
      </div>
    </Modal>
  );
});
CartDrawer.displayName = "CartDrawer";

const AvatarBox = React.memo(({ image, alt, initials, size = 36, radius = 7, bg = "var(--primary)", color = "#ffffff", fontSize = 13 }) => {
  const [failedSrc, setFailedSrc] = React.useState(null);
  const showImg = Boolean(image) && failedSrc !== image;
  return (
    <div
      className="flex items-center justify-center font-600 overflow-hidden"
      style={{ width: size, height: size, borderRadius: radius, backgroundColor: bg, color, fontSize, flexShrink: 0 }}
    >
      {showImg ? (
        <Image src={image} alt={alt || "User"} className="w-full h-full object-cover" onError={() => setFailedSrc(image)} />
      ) : (
        initials
      )}
    </div>
  );
});
AvatarBox.displayName = "AvatarBox";

const AVATAR_TONES = [
  ["#dbeafe", "#1d4ed8"],
  ["#f3e8ff", "#7e22ce"],
  ["#fef3c7", "#b45309"],
  ["#dcfce7", "#15803d"],
  ["#e2e8f0", "#334155"],
];

const AUTH_TITLES = {
  login: "Customer Sign In",
  register: "Customer Registration",
  forgot: "Forgot Password",
};

const getNotifId = (n) => n?.id || n?._id;
const onRowEnter = (e) => { e.currentTarget.style.backgroundColor = "#f8fafc"; };
const onRowLeave = (e) => { e.currentTarget.style.backgroundColor = "transparent"; };

const MenuActionRow = ({ icon, label, onClick, className = "" }) => (
  <div
    onClick={onClick}
    className={`flex items-center gap-10 px-10 py-9 rounded-5 cursor-pointer ${className}`}
    onMouseEnter={onRowEnter}
    onMouseLeave={onRowLeave}
  >
    <Icon name={icon} width="16" height="16" stroke="#334155" />
    <span className="small-text font-500 text-dark">{label}</span>
  </div>
);

const NotificationItem = React.memo(({ item, index, isLast, isAdmin, busyId, onRead, onAction, onOpenTarget }) => {
  const [bg, fg] = AVATAR_TONES[index % AVATAR_TONES.length];
  const avatarSrc = resolveImagePath(item.actorAvatar || "");
  const id = getNotifId(item);
  const showPendingActions = isAdmin && item.requiresAction && item.actionStatus === "pending";
  const resolvedBadge = item.actionStatus === "accepted" || item.actionStatus === "declined";
  const statusLabel = item.entityType === "Lead" && item.actionStatus === "accepted" ? "Confirmed" : item.actionStatus;

  return (
    <div
      onClick={() => {
        if (item.unread) onRead(id);
        onOpenTarget?.(item);
      }}
      style={{ borderBottom: isLast ? "none" : "1px solid #f1f5f9", transition: "background-color 0.15s ease" }}
      className="flex items-start gap-12 cursor-pointer p-10"
      onMouseEnter={onRowEnter}
      onMouseLeave={onRowLeave}
    >
      <AvatarBox image={avatarSrc} alt={item.actorName} initials={getInitials(item.actorName)} size={40} radius={5} bg={bg} color={fg} />
      <div className="w-80">
        <h6 className="headmini-text line-clamp1 text-dark font-500">
          {item.actorName || "System"} {item.actionText} {item.targetName}
        </h6>
        <p className="mini-text text-gray font-400">
          {formatRelativeTime(item.createdAt)}
          {item.context ? ` \u2022 ${item.context}` : ""}
        </p>
        {showPendingActions && (
          <div className="flex items-center gap-8 mt-6" onClick={(e) => e.stopPropagation()}>
            <Button text="Accept" version="v0" bg="success" color="white" className="px-10 py-4 mini-text" disabled={busyId === id} onClick={() => onAction(id, "accept")} />
            <Button text="Decline" version="v0" bg="danger" variant="outline" border="danger" color="danger" className="px-10 py-4 mini-text" disabled={busyId === id} onClick={() => onAction(id, "decline")} />
          </div>
        )}
        {!showPendingActions && resolvedBadge && (
          <span className="inline-block mt-4 mini-text font-600 capitalize" style={{ color: item.actionStatus === "accepted" ? "#15803d" : "#b91c1c" }}>
            {statusLabel}
          </span>
        )}
      </div>
      <span className="dot rounded-full mt-3" style={{ backgroundColor: item.unread ? "var(--success)" : "transparent" }} />
    </div>
  );
});
NotificationItem.displayName = "NotificationItem";

const HeaderActions = React.memo(
  ({
    isStickyConfig,
    isHeaderWhite,
    isMobileOpen,
    setIsMobileOpen,
    onNavigate,
    hasToken,
    profile,
    openMenu,
    toggleMenu,
    closeMenu,
    notifTriggerRef,
    profileTriggerRef,
    unreadCount,
    hasNotifications,
    notifications,
    isAdmin,
    busyId,
    markRead,
    clearAll,
    handleNotifAction,
    accountSwitcherList,
    handleSelectAccount,
    handleLogout,
    handleSignOutAll,
    onOpenAuth,
  }) => {
    const isDarkText = !isStickyConfig || isHeaderWhite;
    const bellStroke = isDarkText ? "#334155" : "#ffffff";

    return (
      <div className={`${ActionClass} flex justify-end`} style={{ flexShrink: 0 }}>
        <div className="sm-hidden md-hidden flex items-center gap-12">
          <LanguageDropdown isStickyConfig={isStickyConfig} isHeaderWhite={isHeaderWhite} align="right" />

          <CartButton isStickyConfig={isStickyConfig} isHeaderWhite={isHeaderWhite} />

          {hasToken ? (
            <>
              <div className="relative">
                <span ref={notifTriggerRef} className="relative">
                  <Button
                    icon="Bell"
                    iconWidth="17"
                    iconHeight="17"
                    iconStrokeWidth="1.8"
                    version="icon"
                    variant="outline"
                    bg="transparent"
                    border={isDarkText ? "#cbd5e1" : "#ffffff66"}
                    color={bellStroke}
                    iconStroke={bellStroke}
                    onClick={() => toggleMenu("notifications")}
                    aria-label="Notifications"
                  />
                  {unreadCount > 0 && (
                    <p
                      className="flex items-center justify-center bg-primary rounded-full absolute text-white font-500"
                      style={{ top: "-15px", right: "-5px", width: "18px", height: "18px", fontSize: "10px" }}
                    >
                      {unreadCount}
                    </p>
                  )}
                </span>

                <Dropdown
                  isOpen={openMenu === "notifications"}
                  onClose={closeMenu}
                  triggerRef={notifTriggerRef}
                  align="right"
                  minWidth="360px"
                  style={{ maxWidth: "calc(100vw - 24px)", borderRadius: "10px" }}
                >
                  <div className="flex items-center justify-between p-10 bordb">
                    <h5 className="mid-text text-dark font-500">Notifications</h5>
                    <p
                      onClick={hasNotifications ? clearAll : undefined}
                      style={{ color: hasNotifications ? "var(--info)" : "var(--gray)", cursor: hasNotifications ? "pointer" : "default" }}
                      className="mini-text font-400 capitalize"
                    >
                      Clear all
                    </p>
                  </div>
                  <div style={{ maxHeight: "360px", overflowY: "auto" }}>
                    {hasNotifications ? (
                      notifications.map((n, index) => (
                        <NotificationItem
                          key={getNotifId(n) || index}
                          item={n}
                          index={index}
                          isLast={index === notifications.length - 1}
                          isAdmin={isAdmin}
                          busyId={busyId}
                          onRead={markRead}
                          onAction={handleNotifAction}
                          onOpenTarget={(item) => {
                            if (item?.entityType === "Lead" || item?.servicePath?.startsWith("/profile")) {
                              closeMenu();
                              onNavigate(item?.servicePath?.startsWith("/profile") ? item.servicePath : "/profile?tab=orders");
                            }
                          }}
                        />
                      ))
                    ) : (
                      <p className="mini-text text-gray text-center p-20">No notifications yet</p>
                    )}
                  </div>
                </Dropdown>
              </div>

              <div className="relative">
                <div
                  ref={profileTriggerRef}
                  onClick={() => toggleMenu("profile")}
                >
                  <AvatarBox image={profile.image} alt={profile.name} initials={profile.initials} size={38} />
                </div>

                <Dropdown
                  isOpen={openMenu === "profile"}
                  onClose={closeMenu}
                  triggerRef={profileTriggerRef}
                  align="right"
                  minWidth="260px"
                  padding="0"
                  style={{ borderRadius: "5px", border: "1px solid #f1f5f9", maxWidth: "calc(100vw - 24px)" }}
                >
                  <div className="flex items-center gap-8 bordb p-10">
                    <AvatarBox image={profile.image} alt={profile.name} initials={profile.initials} size={40} radius={8} fontSize={14} />
                    <div className="w-90">
                      <h5 className="headmini-text font-600 text-dark line-clamp1">{profile.name}</h5>
                      <p className="mini-text text-gray font-400 line-clamp1">{profile.email || profile.subtext}</p>
                    </div>
                  </div>

                  <div className="bordb p-8">
                    <MenuActionRow icon="Users" label="My Profile" onClick={() => { closeMenu(); onNavigate("/profile"); }} />
                    {accountSwitcherList.length > 1 && (
                      <MenuActionRow icon="Logout" label="Sign Out" onClick={handleLogout} />
                    )}
                  </div>

                  <div className="bordb px-15 py-10">
                    <p className="uppercase font-600 text-gray mini-text">Switch Account</p>
                    <div className="grid-cols-1 gap-4 mt-6">
                      {accountSwitcherList.map((acc, idx) => (
                        <div
                          key={acc.id || acc.subtext || idx}
                          onClick={() => { handleSelectAccount(acc); closeMenu(); }}
                          className="flex items-center justify-between gap-10 px-10 py-8 rounded-5 cursor-pointer"
                          style={{ backgroundColor: acc.active ? "rgba(218, 37, 49, 0.08)" : "transparent" }}
                          onMouseEnter={(e) => { if (!acc.active) onRowEnter(e); }}
                          onMouseLeave={(e) => { if (!acc.active) onRowLeave(e); }}
                        >
                          <div className="flex items-center gap-10" style={{ minWidth: 0, flex: 1 }}>
                            <AvatarBox image={acc.image} alt={acc.name} initials={acc.initials} size={36} radius="50%" bg="#e2e8f0" color="#475569" fontSize={12} />
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <p className="small-text font-600 text-dark line-clamp1">{acc.name}</p>
                              <p className="mini-text text-gray font-400 line-clamp1">{acc.subtext}</p>
                            </div>
                          </div>
                          <span
                            className="flex items-center justify-center rounded-full"
                            style={{
                              width: "18px",
                              height: "18px",
                              flexShrink: 0,
                              backgroundColor: acc.active ? "var(--primary)" : "#ffffff",
                              border: acc.active ? "none" : "1.5px solid #cbd5e1",
                            }}
                          >
                            {acc.active && <span className="rounded-full" style={{ width: "6px", height: "6px", backgroundColor: "#ffffff" }} />}
                          </span>
                        </div>
                      ))}
                    </div>
                    {accountSwitcherList.length < 3 && (
                      <MenuActionRow icon="Plus" label="Add account" className="mt-4" onClick={() => { closeMenu(); onOpenAuth("login"); }} />
                    )}
                  </div>

                  <div className="p-10">
                    <div
                      onClick={handleSignOutAll}
                      className="flex items-center justify-center gap-8 px-12 py-10 cursor-pointer rounded-5"
                      style={{ backgroundColor: "#fef2f2" }}
                    >
                      <Icon name="Logout" width="16" height="16" stroke="var(--primary)" />
                      <span className="small-text font-600" style={{ color: "var(--primary)" }}>Sign out of all accounts</span>
                    </div>
                  </div>
                </Dropdown>
              </div>
            </>
          ) : (
            <Button
              text="Sign In"
              onClick={() => onOpenAuth("login")}
              version="none"
              variant='outline'
              bg={isDarkText ? "primary" : "white"}
              color={isDarkText ? "white" : "white"}
              border={isDarkText ? "primary" : "white"}
              className='py-9 px-16 mini-text'
            />
          )}
        </div>

        <div className="hidden md-flex sm-flex items-center gap-4">
          <CartButton isMobile isStickyConfig={isStickyConfig} isHeaderWhite={isHeaderWhite} />

          <Button
            aria-label={hasToken ? "Notifications" : "Customer Login"}
            onClick={() => (hasToken ? toggleMenu("notifications") : onOpenAuth("login"))}
            icon={hasToken ? "Bell" : "Users"}
            iconWidth="22"
            iconHeight="22"
            iconStrokeWidth="1.5"
            iconStroke={getIconColor(isStickyConfig, isHeaderWhite)}
            version="icon"
            bg="transparent"
          />

          <Button
            onClick={() => setIsMobileOpen((prev) => !prev)}
            aria-label="Toggle Navigation Menu"
            icon={isMobileOpen ? "Close" : "Menu"}
            iconWidth="30"
            iconHeight="30"
            iconStrokeWidth="1.5"
            iconStroke={getIconColor(isStickyConfig, isHeaderWhite)}
            version="icon"
            bg="transparent"
          />
        </div>
      </div>
    );
  }
);
HeaderActions.displayName = "HeaderActions";

const MegaMenu = React.memo(
  ({ dynamicMegaMenu, activeMegaMenu, isPrice = true, onClose, onMouseEnter, onMouseLeave }) => {
    const items = React.useMemo(() => {
      const cats = (activeMegaMenu && dynamicMegaMenu?.[activeMegaMenu]?.categories) || [];
      const unique = new Map();
      cats.forEach((cat) => {
        (cat.items || []).forEach((item) => {
          const key = item.href || item.title;
          if (key && !unique.has(key)) unique.set(key, item);
        });
      });
      return Array.from(unique.values()).slice(0, 4);
    }, [dynamicMegaMenu, activeMegaMenu]);

    if (!activeMegaMenu || !items.length) return null;

    return (
      <Dropdown
        isOpen={Boolean(activeMegaMenu)}
        onClose={onClose}
        align="full"
        onMouseEnter={onMouseEnter}
        onMouseLeave={onMouseLeave}
        className="w-full bg-white bordh"
        style={{ marginTop: "-10px" }}
      >
        <Container>
          <div className="grid-cols-5 sm-grid-cols-2 gap-12 py-20 w-full">
            {items.map((item, idx) => (
              <NavLink
                key={`${activeMegaMenu}-${item.href || item.title || idx}`}
                to={item.href || "/products"}
                onClick={onClose}
              >
                <div className="w-full rounded-5 overflow-hidden relative">
                  <Image
                    src={resolveImagePath(item.image)}
                    alt={item.title}
                    className="w-full h-150 object-cover flex hover:scale-105 transition-transform"
                  />
                  {item.badge && (
                    <div className="absolute top-8 left-8 z-2">
                      <Badge text={item.badge} color={item.badgeColor || item.badgeTheme} size="xs" shape="pill" />
                    </div>
                  )}
                </div>
                <p className="small-text line-clamp1 font-500 text-dark mt-6">{item.title}</p>
                {isPrice && item.price && <p className="mini-text text-danger font-600 mt-1">{item.price}</p>}
              </NavLink>
            ))}
          </div>
        </Container>
      </Dropdown>
    );
  }
);
MegaMenu.displayName = "MegaMenu";

const MobileMenu = React.memo(({ categoryMenuItems = [], dynamicMegaMenu = {}, isPrice = true, pathname, onClose, onNavigate }) => {
  const [menuView, setMenuView] = React.useState({ level: 0 });

  const renderMobileNavItem = (item, isNavCategory = false) => {
    const isActive = pathname === item.href;
    const hasSubMenu =
      item.hasMegaMenu &&
      item.megaMenuKey &&
      dynamicMegaMenu?.[item.megaMenuKey]?.categories?.length > 0;

    const content = (
      <>
        <p
          className={`small-text font-500 uppercase ${isNavCategory ? "text-dark flex items-center gap-8" : ""}`}
          style={!isNavCategory ? { color: isActive ? "var(--primary)" : "var(--dark)" } : undefined}
        >
          {item.label}
        </p>
        <Icon
          name="ChevronRight"
          width="18"
          height="18"
          stroke={isNavCategory ? "var(--gray)" : isActive ? "var(--primary)" : "var(--dark)"}
        />
      </>
    );

    return (
      <div key={item.label || item.href} className={isNavCategory ? "py-16 px-14 bg-white mb-5 rounded-5" : "py-13 bordb"}>
        {hasSubMenu ? (
          <div
            onClick={() =>
              setMenuView({
                level: 1,
                title: item.label,
                megaKey: item.megaMenuKey,
                categories: dynamicMegaMenu[item.megaMenuKey]?.categories || [],
              })
            }
            className="flex items-center justify-between cursor-pointer"
          >
            {content}
          </div>
        ) : (
          <NavLink to={item.href || "/product"} onClick={onClose} className="flex items-center justify-between">
            {content}
          </NavLink>
        )}
      </div>
    );
  };

  return (
    <div className="relative top-0 left-0 w-full bg-white h-400 bordb bordh pb-20 overflow-y-auto z-50 hidden sm-grid-cols-1">
      {menuView.level === 0 && (
        <div>
          <div className="px-14 py-10 bordb flex items-center justify-between bg-forth">
            <span className="small-text font-500 text-dark">Language:</span>
            <LanguageDropdown isHeaderWhite={true} align="right" showFlagOnMobile={false} />
          </div>
          <div className="grid-cols-1 px-14">
            {header.navLinks?.map((item) => renderMobileNavItem(item, false))}
          </div>

          {categoryMenuItems.length > 0 && (
            <div className="py-15 bg-forth px-14">
              {categoryMenuItems.map((item) => renderMobileNavItem(item, true))}
            </div>
          )}

          <div className="px-14 mt-15">
            <Button
              onClick={() => {
                onClose();
                onNavigate("/connect");
              }}
              icon="ArrowRight"
              iconPosition="right"
              iconWidth="18"
              iconHeight="18"
              iconStroke="var(--white)"
              version="v3"
              className="w-full justify-center"
            >
              Get In Touch
            </Button>
          </div>
        </div>
      )}

      {menuView.level === 1 && (
        <div className="w-full">
          <div
            onClick={() => setMenuView({ level: 0 })}
            className="w-full flex items-center gap-4 p-16 bordb bg-forth cursor-pointer"
          >
            <Icon name="ChevronLeft" width="18" height="18" stroke="var(--dark)" />
            <p className="small-text font-500 text-dark">BACK</p>
          </div>

          <div className="px-18">
            {menuView.categories?.map((cat) => (
              <div
                key={cat.id || cat.name}
                onClick={() => {
                  if (cat.items && cat.items.length > 0) {
                    setMenuView({
                      level: 2,
                      title: cat.name,
                      items: cat.items,
                      parentCategories: menuView.categories,
                      megaKey: menuView.megaKey,
                    });
                  } else {
                    onClose();
                    onNavigate(cat.href || `/products?type=${cat.id}`);
                  }
                }}
                className="py-18 bordb flex items-center justify-between cursor-pointer"
              >
                <div className="flex items-center gap-8">
                  <p className="small-text font-500 text-dark">{cat.name}</p>
                  {cat.badge && <Badge color="success" shape="pill" text={cat.badge} size="xs" />}
                </div>
                <Icon name="ChevronRight" width="18" height="18" stroke="var(--gray)" />
              </div>
            ))}
          </div>
        </div>
      )}

      {menuView.level === 2 && (
        <div className="w-full">
          <div
            onClick={() =>
              setMenuView({
                level: 1,
                title: menuView.title,
                megaKey: menuView.megaKey,
                categories: menuView.parentCategories,
              })
            }
            className="w-full flex items-center gap-4 p-16 bordb bg-forth cursor-pointer"
          >
            <Icon name="ChevronLeft" width="18" height="18" stroke="var(--dark)" />
            <p className="small-text font-500 text-dark">BACK</p>
          </div>

          <div className="px-18">
            {menuView.items?.map((item, idx) => (
              <div
                key={item.title || item.href || idx}
                onClick={() => {
                  onClose();
                  onNavigate(item.href || `/products?type=${item.title?.toLowerCase().replace(/\s+/g, "-")}`);
                }}
                className="py-18 bordb flex items-center gap-12 cursor-pointer"
              >
                {item.image && (
                  <Image
                    src={resolveImagePath(item.image)}
                    alt={item.title}
                    height="45px"
                    className="w-15 object-cover flex rounded-5"
                  />
                )}
                <div className="w-85">
                  <p className="small-text font-500 text-dark line-clamp2 capitalize">{item.title}</p>
                  {isPrice && item.price && <p className="mini-text text-danger font-600 mt-1">{item.price}</p>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});
MobileMenu.displayName = "MobileMenu";

const subscribeNoop = () => () => { };
const getTrue = () => true;
const getFalse = () => false;

const Header = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const isClient = React.useSyncExternalStore(subscribeNoop, getTrue, getFalse);

  const [navMenu, setNavMenu] = React.useState({ path: "", hovered: null, active: null, mobile: false });
  const [isScrolled, setIsScrolled] = React.useState(false);
  const [authModalMode, setAuthModalMode] = React.useState(null);
  const [openMenu, setOpenMenu] = React.useState(null);
  const [busyId, setBusyId] = React.useState(null);
  const [savedTick, setSavedTick] = React.useState(0);

  const samePath = navMenu.path === location.pathname;
  const isMobileOpen = samePath && navMenu.mobile;
  const hoveredNav = samePath ? navMenu.hovered : null;
  const activeMegaMenu = samePath ? navMenu.active : null;

  const updateNavMenu = React.useCallback(
    (patch) =>
      setNavMenu((prev) => {
        const base = prev.path === location.pathname ? prev : { path: location.pathname, hovered: null, active: null, mobile: false };
        return { ...base, ...(typeof patch === "function" ? patch(base) : patch) };
      }),
    [location.pathname]
  );

  const setIsMobileOpen = React.useCallback(
    (val) => updateNavMenu((prev) => ({ mobile: typeof val === "function" ? val(prev.mobile) : Boolean(val) })),
    [updateNavMenu]
  );

  const notifTriggerRef = React.useRef(null);
  const profileTriggerRef = React.useRef(null);
  const megaMenuTimerRef = React.useRef(null);
  const fetchedRef = React.useRef(false);
  const [apiVendorUser, setApiVendorUser] = React.useState(null);
  const { users } = useUsers();
  const { user: authUser, dispatch } = useAuth();
  const { products, lastFetchedAt: productsLastFetchedAt, getProducts } = useProducts();
  const { productCategories, lastFetchedAt: categoriesLastFetchedAt, getProductCategories } = useProductCategories();

  const hasToken = isClient && Boolean(authUser && typeof localStorage !== "undefined" && localStorage.getItem("token"));
  const userKey = String(getAccountId(authUser));
  const isAdmin = isAdminOrDevAdmin(authUser);
  const [dismissedState, setDismissedState] = React.useState({ userKey: "", ids: [] });
  const dismissedIds = React.useMemo(
    () => (dismissedState.userKey === userKey ? dismissedState.ids : []),
    [dismissedState, userKey],
  );

  const { data: notifRes, refetch: refetchNotifications } = useGetNotificationsQuery(
    { limit: 20, unreadOnly: true },
    { skip: !hasToken, pollingInterval: 60000, refetchOnFocus: true, refetchOnReconnect: true, refetchOnMountOrArgChange: true },
  );
  const [markNotificationRead] = useMarkNotificationReadMutation();
  const [clearAllNotifications] = useClearAllNotificationsMutation();
  const [respondNotificationAction] = useRespondNotificationActionMutation();

  const notifData = notifRes?.data || notifRes || {};
  const rawNotifs = React.useMemo(
    () => (Array.isArray(notifData.notifications) ? notifData.notifications : []),
    [notifData.notifications],
  );
  const unreadNotifs = React.useMemo(
    () => rawNotifs.filter((n) => n.unread !== false && !dismissedIds.includes(getNotifId(n))),
    [rawNotifs, dismissedIds],
  );
  const notifications = React.useMemo(() => unreadNotifs.slice(0, 5), [unreadNotifs]);
  const pendingDismissCount = React.useMemo(
    () => rawNotifs.filter((n) => n.unread !== false && dismissedIds.includes(getNotifId(n))).length,
    [rawNotifs, dismissedIds],
  );
  const unreadCount = Math.max(0, Number(notifData.unreadCount ?? unreadNotifs.length) - pendingDismissCount);
  const hasNotifications = notifications.length > 0;

  React.useEffect(() => {
    if (!hasToken) return undefined;
    refetchNotifications();
    let timer = null;
    const onMutated = () => {
      refetchNotifications();
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => refetchNotifications(), 750);
    };
    const onRealtime = (e) => {
      if (["Notification", "Lead"].includes(e?.detail?.entityType) || e?.detail?.data?.hasNotification) {
        refetchNotifications();
      }
    };
    window.addEventListener("api-mutation-completed", onMutated);
    window.addEventListener("realtime-entity-updated", onRealtime);
    return () => {
      if (timer) window.clearTimeout(timer);
      window.removeEventListener("api-mutation-completed", onMutated);
      window.removeEventListener("realtime-entity-updated", onRealtime);
    };
  }, [hasToken, authUser?._id, authUser?.id, refetchNotifications]);

  React.useEffect(() => {
    if (hasToken && openMenu === "notifications") refetchNotifications();
  }, [hasToken, openMenu, refetchNotifications]);

  React.useEffect(() => {
    if (hasToken && authUser) upsertSavedAccount(authUser);
    const onSync = () => setSavedTick((t) => t + 1);
    const onOpenAuthEvent = (e) => setAuthModalMode(e?.detail || "login");
    window.addEventListener("auth-user-changed", onSync);
    window.addEventListener("storage", onSync);
    window.addEventListener("open-auth-modal", onOpenAuthEvent);
    return () => {
      window.removeEventListener("auth-user-changed", onSync);
      window.removeEventListener("storage", onSync);
      window.removeEventListener("open-auth-modal", onOpenAuthEvent);
    };
  }, [hasToken, authUser]);

  const profile = React.useMemo(() => buildProfileSummary(authUser, resolveImagePath), [authUser]);

  const closeMenu = React.useCallback(() => setOpenMenu(null), []);
  const toggleMenu = React.useCallback((menu) => setOpenMenu((prev) => (prev === menu ? null : menu)), []);
  const handleCloseAuthModal = React.useCallback(() => setAuthModalMode(null), []);

  const addDismissedIds = React.useCallback(
    (nextIds) => {
      const list = (Array.isArray(nextIds) ? nextIds : [nextIds]).filter(Boolean);
      if (!list.length) return;
      setDismissedState((prev) => ({
        userKey,
        ids: Array.from(new Set([...(prev.userKey === userKey ? prev.ids : []), ...list])),
      }));
    },
    [userKey],
  );

  const removeDismissedIds = React.useCallback(
    (dropIds) => {
      const dropSet = new Set(Array.isArray(dropIds) ? dropIds : [dropIds]);
      setDismissedState((prev) => ({
        userKey,
        ids: (prev.userKey === userKey ? prev.ids : []).filter((x) => !dropSet.has(x)),
      }));
    },
    [userKey],
  );

  const markRead = React.useCallback(
    (id) => {
      if (!id) return;
      addDismissedIds(id);
      markNotificationRead(id).catch(() => removeDismissedIds(id));
    },
    [addDismissedIds, removeDismissedIds, markNotificationRead],
  );

  const clearAll = React.useCallback(() => {
    const ids = rawNotifs.map(getNotifId).filter(Boolean);
    addDismissedIds(ids);
    clearAllNotifications().catch(() => removeDismissedIds(ids));
  }, [addDismissedIds, removeDismissedIds, clearAllNotifications, rawNotifs]);

  const handleNotifAction = React.useCallback(
    async (id, action) => {
      setBusyId(id);
      try {
        await respondNotificationAction({ id, action }).unwrap();
        addDismissedIds(id);
        window.dispatchEvent(new CustomEvent("notification-action-completed"));
        showToast(`Request ${action === "accept" ? "accepted" : "declined"}`, "success");
      } catch (err) {
        showToast(err?.data?.message || "Action failed", "error");
      } finally {
        setBusyId(null);
      }
    },
    [addDismissedIds, respondNotificationAction],
  );

  const applyAccountSwitch = React.useCallback(
    (nextUser, msg, type = "info") => {
      dispatch(apiSlice.util.resetApiState());
      dispatch(setAuthUser(nextUser));
      setSavedTick((t) => t + 1);
      closeMenu();
      showToast(msg, type);
    },
    [dispatch, closeMenu],
  );

  const handleLogout = React.useCallback(() => {
    const { switchedTo } = signOutCurrentAccount();
    applyAccountSwitch(
      switchedTo,
      switchedTo ? `Signed out. Switched to ${switchedTo.fullname || switchedTo.name || "next account"}.` : "You have been logged out.",
    );
  }, [applyAccountSwitch]);

  const handleSignOutAll = React.useCallback(() => {
    signOutAllAccounts();
    applyAccountSwitch(null, "Signed out of all accounts.");
  }, [applyAccountSwitch]);

  const handleSelectAccount = React.useCallback(
    (account) => {
      if (!account || account.active) return;
      const nextUser = switchAccountSession(account.id);
      if (!nextUser) {
        showToast("Please sign in again to switch to this account.", "info");
        closeMenu();
        setAuthModalMode("login");
        return;
      }
      applyAccountSwitch(nextUser, `Switched to ${account.name}`, "success");
    },
    [applyAccountSwitch, closeMenu],
  );

  const accountSwitcherList = React.useMemo(() => {
    void savedTick;
    return buildAccountSwitcherList(isClient ? getSavedAccounts() : [], authUser, userKey, profile, resolveImagePath);
  }, [savedTick, isClient, authUser, userKey, profile]);

  const syncHeaderCatalog = React.useCallback((force = false) => {
    const baseParams = { limit: 100, isDeleted: false, isActive: true, website: true };
    if (force || !products?.length || !productsLastFetchedAt) getProducts({ ...baseParams, ...(VENDOR_MOBILE && { vendorMobile: VENDOR_MOBILE }) }).catch(() => { });
    if (force || !productCategories?.length || !categoriesLastFetchedAt) getProductCategories({ ...baseParams, ...(VENDOR_MOBILE && { vendorMobile: VENDOR_MOBILE }) }).catch(() => { });
    if (VENDOR_MOBILE && (force || !users?.length)) {
      getUsersApi({ ...baseParams, mobile: VENDOR_MOBILE })
        .then((res) => {
          const found = findVendorByMobile(unwrapUserList(res).map(normalizeUser), VENDOR_MOBILE);
          if (found) setApiVendorUser(found);
        })
        .catch(() => { });
    }
  }, [getProducts, getProductCategories, products?.length, productsLastFetchedAt, productCategories?.length, categoriesLastFetchedAt, users?.length]);

  React.useEffect(() => {
    if (fetchedRef.current) return;
    fetchedRef.current = true;
    syncHeaderCatalog(false);
  }, [syncHeaderCatalog]);

  React.useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const onRealtime = (e) => {
      const entityType = e?.detail?.entityType;
      if (!entityType || ["Product", "ProductCategory", "User"].includes(entityType)) {
        syncHeaderCatalog(true);
      }
    };
    window.addEventListener("realtime-entity-updated", onRealtime);
    return () => window.removeEventListener("realtime-entity-updated", onRealtime);
  }, [syncHeaderCatalog]);

  const vendorUser = React.useMemo(() => {
    if (!VENDOR_MOBILE) return null;
    const refs = (arr) => (Array.isArray(arr) ? arr.flatMap((x) => [x?.vendorBy, x?.VendorBy, x?.createdBy, x?.createdby]).filter((v) => v && typeof v === "object") : []);
    const candidates = [
      ...(apiVendorUser ? [apiVendorUser] : []),
      ...(Array.isArray(users) ? users : []),
      ...(authUser ? [authUser] : []),
      ...refs(products),
      ...refs(productCategories),
    ];
    return findVendorByMobile(candidates, VENDOR_MOBILE);
  }, [apiVendorUser, users, authUser, products, productCategories]);

  const vendorProducts = React.useMemo(
    () => (Array.isArray(products) ? products.filter((p) => !p?.isDeleted && p?.isActive !== false && matchesVendorRef(p, vendorUser, VENDOR_MOBILE)) : []),
    [products, vendorUser]
  );

  const vendorCategories = React.useMemo(
    () => (Array.isArray(productCategories) ? productCategories.filter((c) => !c?.isDeleted && c?.isActive !== false && matchesVendorRef(c, vendorUser, VENDOR_MOBILE)) : []),
    [productCategories, vendorUser]
  );

  const dynamicMegaMenu = React.useMemo(
    () => buildDynamicMegaMenu(vendorCategories, vendorProducts, resolveImagePath),
    [vendorCategories, vendorProducts]
  );

  const categoryMenuItems = React.useMemo(() => {
    const items = vendorCategories.slice(0, 5).map((cat) => {
      const label = cat.categoryName || cat.name || cat.title || "";
      const id = String(cat.id || cat._id || "");
      return {
        label,
        href: `/product?category=${encodeURIComponent(label)}`,
        hasMegaMenu: true,
        megaMenuKey: cat.megaMenuKey || cat.slug || id || label.toLowerCase().replace(/[^a-z0-9]/g, "-"),
        badge: cat.badge || null,
      };
    });
    if (items.length > 0) {
      items.push({ label: "View All", href: "/category", hasMegaMenu: false });
    }
    return [
      ...items,
      ...(header.bottomBar?.menu || []).filter((item) => item && !item.isDeleted && item.isActive !== false),
    ];
  }, [vendorCategories]);

  const { flags } = useVendorConfig();
  const isStickyConfig = flags.HEAD_STICKY;
  const showTopBar = flags.HEAD_TOP;
  const showBottomBar = flags.HEAD_BOTTOM;
  const isPrice = flags.PRICE;

  React.useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  React.useEffect(() => {
    return () => {
      if (megaMenuTimerRef.current) clearTimeout(megaMenuTimerRef.current);
    };
  }, []);

  const handleNavMouseEnter = React.useCallback((item) => {
    if (megaMenuTimerRef.current) clearTimeout(megaMenuTimerRef.current);
    const active =
      item.hasMegaMenu && item.megaMenuKey && dynamicMegaMenu?.[item.megaMenuKey]
        ? item.megaMenuKey
        : null;
    updateNavMenu({ hovered: item.label || item.href, active });
  }, [dynamicMegaMenu, updateNavMenu]);

  const handleNavMouseLeave = React.useCallback(() => {
    megaMenuTimerRef.current = setTimeout(() => {
      updateNavMenu({ hovered: null, active: null });
    }, 180);
  }, [updateNavMenu]);

  const handleMegaMenuMouseEnter = React.useCallback(() => {
    if (megaMenuTimerRef.current) clearTimeout(megaMenuTimerRef.current);
  }, []);

  const handleMegaMenuMouseLeave = React.useCallback(() => {
    megaMenuTimerRef.current = setTimeout(() => {
      updateNavMenu({ hovered: null, active: null });
    }, 180);
  }, [updateNavMenu]);

  const isMegaOpen = Boolean(activeMegaMenu);
  const isHeaderWhite = isScrolled || isMobileOpen || isMegaOpen || ["/profile", "/profie"].includes(location.pathname);
  const headerBg = isHeaderWhite ? "var(--white)" : "transparent";
  const headerBorder = isHeaderWhite ? "1px solid var(--white)" : "1px solid rgba(255, 255, 255, 0.1)";

  const primaryLogo = pickUrl(vendorUser?.image);
  const alternateLogo = pickUrl(vendorUser?.alternatelogo);
  const activeLogo = !isStickyConfig || isHeaderWhite ? (primaryLogo || alternateLogo) : (alternateLogo || primaryLogo);
  const logoSrc = activeLogo ? resolveImagePath(activeLogo) : "";
  const logoAlt = vendorUser?.fullname || vendorUser?.name || "Jubilant Metal And Alloys";

  const handleCloseMobile = React.useCallback(() => setIsMobileOpen(false), [setIsMobileOpen]);
  const handleCloseMegaMenu = React.useCallback(() => updateNavMenu({ active: null }), [updateNavMenu]);

  return (
    <Container
      as="header"
      version="v0"
      style={{
        position: isStickyConfig ? "fixed" : "relative",
        top: 0,
        left: 0,
        zIndex: 1000,
        width: "100%",
        backgroundColor: isStickyConfig ? headerBg : "transparent",
        borderBottom: isStickyConfig ? headerBorder : "transparent",
        transition: "background-color 0.35s ease",
      }}
    >
      <div className="w-full relative">
        <HeaderTopBar show={showTopBar} vendorUser={vendorUser} />

        <Container>
          <div className="flex items-center w-full" style={{ height: "64px" }}>
            <HeaderLogo
              logoSrc={logoSrc}
              logoAlt={logoAlt}
              isStickyConfig={isStickyConfig}
              isHeaderWhite={isHeaderWhite}
              onCloseMobile={handleCloseMobile}
            />

            <HeaderNavigation
              pathname={location.pathname}
              hoveredNav={hoveredNav}
              activeMegaMenu={activeMegaMenu}
              isStickyConfig={isStickyConfig}
              isHeaderWhite={isHeaderWhite}
              onNavMouseEnter={handleNavMouseEnter}
              onNavMouseLeave={handleNavMouseLeave}
            />

            <HeaderActions
              isStickyConfig={isStickyConfig}
              isHeaderWhite={isHeaderWhite}
              isMobileOpen={isMobileOpen}
              setIsMobileOpen={setIsMobileOpen}
              onNavigate={navigate}
              hasToken={hasToken}
              profile={profile}
              openMenu={openMenu}
              toggleMenu={toggleMenu}
              closeMenu={closeMenu}
              notifTriggerRef={notifTriggerRef}
              profileTriggerRef={profileTriggerRef}
              unreadCount={unreadCount}
              hasNotifications={hasNotifications}
              notifications={notifications}
              isAdmin={isAdmin}
              busyId={busyId}
              markRead={markRead}
              clearAll={clearAll}
              handleNotifAction={handleNotifAction}
              accountSwitcherList={accountSwitcherList}
              handleSelectAccount={handleSelectAccount}
              handleLogout={handleLogout}
              handleSignOutAll={handleSignOutAll}
              onOpenAuth={setAuthModalMode}
            />
          </div>
        </Container>

        <HeaderBottomBar
          show={showBottomBar}
          categoryMenuItems={categoryMenuItems}
          pathname={location.pathname}
          hoveredNav={hoveredNav}
          activeMegaMenu={activeMegaMenu}
          isStickyConfig={isStickyConfig}
          isHeaderWhite={isHeaderWhite}
          onNavMouseEnter={handleNavMouseEnter}
          onNavMouseLeave={handleNavMouseLeave}
        />

        <MegaMenu
          dynamicMegaMenu={dynamicMegaMenu}
          activeMegaMenu={activeMegaMenu}
          isPrice={isPrice}
          onClose={handleCloseMegaMenu}
          onMouseEnter={handleMegaMenuMouseEnter}
          onMouseLeave={handleMegaMenuMouseLeave}
        />

        {isMobileOpen && (
          <MobileMenu
            categoryMenuItems={categoryMenuItems}
            dynamicMegaMenu={dynamicMegaMenu}
            isPrice={isPrice}
            pathname={location.pathname}
            onClose={handleCloseMobile}
            onNavigate={navigate}
          />
        )}

        <CartDrawer isPrice={isPrice} onNavigate={navigate} />

        <Modal
          isOpen={Boolean(authModalMode)}
          onClose={handleCloseAuthModal}
          title={AUTH_TITLES[authModalMode] || "Account"}
          size="xl"
          hideHeader
          bodyPadding={false}
          footer={null}
        >
          {authModalMode === "login" && (
            <Login
              isModal
              onClose={handleCloseAuthModal}
              onSwitchView={setAuthModalMode}
              onSuccess={handleCloseAuthModal}
            />
          )}
          {authModalMode === "register" && (
            <Register
              isModal
              onClose={handleCloseAuthModal}
              onSwitchView={setAuthModalMode}
            />
          )}
          {authModalMode === "forgot" && (
            <ForgotPassword
              isModal
              onClose={handleCloseAuthModal}
              onSwitchView={setAuthModalMode}
            />
          )}
        </Modal>
      </div>
    </Container>
  );
};

export default React.memo(Header);