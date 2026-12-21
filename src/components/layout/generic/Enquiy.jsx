import React from "react";
import Modal from "../../common/Modal";
import Button from "../../common/Button";
import Icon from "../../common/Icon";
import { showToast } from "../../common/Toast";
import { sendEmail } from "../../../utils";

const EnquiryModal = React.memo(({ isOpen, onClose, cartItems = [], onSetQuantity, onRemove }) => {
  const [form, setForm] = React.useState({ name: "", email: "", phone: "", message: "" });
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const itemsSummary = cartItems
        .map((i) => `${i.name} (Qty: ${i.quantity || 1})`)
        .join(", ");
      await sendEmail(
        {
          ...form,
          items: itemsSummary,
        },
        "Product Enquiry",
        `${form.message}${itemsSummary ? `\n\nItems: ${itemsSummary}` : ""}`
      );
      showToast("Enquiry submitted successfully! Our team will contact you shortly.", "success");
      setForm({ name: "", email: "", phone: "", message: "" });
      onClose?.();
    } catch {
      showToast("Could not send enquiry right now. Please try again.", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Send Product Enquiry" size="md" footer={null}>
      <div className="py-12">
        {cartItems.length > 0 && (
          <div className="mb-16 p-12 rounded-5 bg-forth">
            <p className="small-text font-600 text-dark mb-8">Selected Items ({cartItems.length})</p>
            <div className="grid-cols-1 gap-8">
              {cartItems.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-8 small-text">
                  <span className="text-dark truncate">{item.name}</span>
                  <div className="flex items-center gap-8">
                    <button
                      type="button"
                      className="px-6 py-2 border-ec rounded-3 bg-white cursor-pointer"
                      onClick={() => onSetQuantity?.(item.id, (item.quantity || 1) - 1)}
                    >
                      -
                    </button>
                    <span>{item.quantity || 1}</span>
                    <button
                      type="button"
                      className="px-6 py-2 border-ec rounded-3 bg-white cursor-pointer"
                      onClick={() => onSetQuantity?.(item.id, (item.quantity || 1) + 1)}
                    >
                      +
                    </button>
                    <button
                      type="button"
                      aria-label="Remove item"
                      className="bg-transparent border-0 cursor-pointer"
                      onClick={() => onRemove?.(item.id)}
                    >
                      <Icon name="Close" width="14" height="14" stroke="var(--danger)" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid-cols-1 gap-12">
          <input
            type="text"
            required
            placeholder="Your Name"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            className="w-full px-12 py-10 rounded-5 border-ec small-text"
          />
          <input
            type="email"
            required
            placeholder="Email Address"
            value={form.email}
            onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
            className="w-full px-12 py-10 rounded-5 border-ec small-text"
          />
          <input
            type="tel"
            required
            placeholder="Phone / Mobile Number"
            value={form.phone}
            onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
            className="w-full px-12 py-10 rounded-5 border-ec small-text"
          />
          <textarea
            rows={3}
            placeholder="Door dimensions, quantity, or requirement details..."
            value={form.message}
            onChange={(e) => setForm((p) => ({ ...p, message: e.target.value }))}
            className="w-full px-12 py-10 rounded-5 border-ec small-text"
          />
          <Button
            type="submit"
            disabled={submitting}
            text={submitting ? "Sending..." : "Submit Enquiry"}
            version="v3"
            bg="primary"
            color="white"
            className="rounded-30"
          />
        </form>
      </div>
    </Modal>
  );
});

EnquiryModal.displayName = "EnquiryModal";
export default EnquiryModal;
