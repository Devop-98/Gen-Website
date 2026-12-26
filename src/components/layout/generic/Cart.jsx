import React from "react";
import { useNavigate } from "react-router-dom";

import Modal from "../../common/Modal";
import Badge from "../../common/Badge";
import Button from "../../common/Button";
import Icon from "../../common/Icon";
import Image from "../../common/Image";
import Fields from "../../forms/Fields";
import EnquiryModal from "./Enquiy";
import { useCart } from "../../../feature";
import { resolveImagePath } from "../../../utils";

export const CartButton = React.memo(({ isMobile = false, isStickyConfig = true, isHeaderWhite = false }) => {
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

const Cart = React.memo(() => {
    const navigate = useNavigate();
    const [isEnquiryOpen, setIsEnquiryOpen] = React.useState(false);
    const {
        cartItems,
        cartQty,
        subtotal,
        removeFromCart,
        updateQuantity,
        setExactQuantity = updateQuantity,
        isCartOpen,
        setIsCartOpen,
    } = useCart();

    const closeCart = React.useCallback(() => setIsCartOpen(false), [setIsCartOpen]);
    const handleSetQty = React.useCallback(
        (id, value) => {
            const setQty = setExactQuantity || updateQuantity;
            if (typeof setQty === "function") setQty(id, value);
        },
        [setExactQuantity, updateQuantity]
    );

    return (
        <>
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
                <div className="grid-cols-1 items-start gap-12 pb-20 mb-100 h-500 overflow-auto">
                    {cartItems.length > 0 ? (
                        <div className="grid-cols-1 gap-12 mt-10">
                            {cartItems.map((item) => (
                                <div key={item.id} className="flex gap-12 items-center relative pb-20 bordb">
                                    <div className="w-35 h-100px rounded-5 overflow-hidden">
                                        <Image src={resolveImagePath(item.image)} alt={item.name} className="flex w-full h-full object-cover" />
                                    </div>
                                    <div className="w-65">
                                        <p className="mini-text text-gray font-400">{item.category}</p>
                                        <h4 className="headmini-text text-dark font-600 line-clamp1">{item.name}</h4>
                                        <div className="flex items-end justify-between mt-5">
                                            <Fields type="quantity" value={item.quantity} onChange={(val) => handleSetQty(item.id, val)} />
                                            <p className="small-text font-600 text-danger">₹{((Number(item.price) || 0) * item.quantity).toFixed(2)}</p>
                                        </div>
                                    </div>
                                    <div onClick={() => removeFromCart(item.id)} className="absolute top-0 right-0 cursor-pointer">
                                        <Icon name="Close" width="16" height="16" stroke="var(--danger)" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-40 bg-forth">
                            <Icon name="Bag" width="48" height="48" stroke="var(--primary)" className="mx-auto mb-10" />
                            <p className="small-text font-500 capitalize text-gray">Your cart is empty</p>
                        </div>
                    )}
                </div>

                <div className="fixed bottom-0 left-0 w-full bg-forth">
                    <div className="p-15">
                        <div className="flex items-end w-full">
                            <div className="w-80">
                                <h4 className="mid-text text-dark font-600">Estimated total</h4>
                                <p className="mini-text text-gray">Taxes and shipping at checkout</p>
                            </div>
                            <p className="small-text text-dark font-600 w-20 text-right">${subtotal.toFixed(2)}</p>
                        </div>
                        <div className="grid-cols-2 gap-12 mt-12">
                            <Button
                                text="Explore More"
                                onClick={() => { closeCart(); navigate("/product"); }}
                                version="v3"
                                bg="tertiary"
                                color="dark"
                                className="rounded-30 font-500"
                            />
                            <Button
                                text="Send Enquiry"
                                onClick={() => { closeCart(); setIsEnquiryOpen(true); }}
                                version="v3"
                                bg="dark"
                                color="white"
                                className="rounded-30 font-500"
                            />
                        </div>
                    </div>
                </div>
            </Modal>

            <EnquiryModal
                isOpen={isEnquiryOpen}
                onClose={() => setIsEnquiryOpen(false)}
                cartItems={cartItems}
                onSetQuantity={handleSetQty}
                onRemove={removeFromCart}
            />
        </>
    );
});
Cart.displayName = "Cart";

export default Cart;
