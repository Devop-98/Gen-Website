import React from "react";
import { Link } from "react-router-dom";
import Icon from "../common/Icon";
import { chatbotData } from "../../utils";

const Chatbot = React.memo(() => {
  const [isOpen, setIsOpen] = React.useState(false);

  return (
    <div className="fixed z-99" style={{ bottom: "24px", right: "24px" }}>
      {isOpen && (
        <div
          className="bg-white rounded-10 border-ec b-shadow mb-12 overflow-hidden"
          style={{ width: "300px", maxWidth: "calc(100vw - 48px)" }}
        >
          <div className="bg-primary text-white px-16 py-12 flex items-center justify-between">
            <span className="small-text font-600">{chatbotData?.title || "Assistant"}</span>
            <button
              type="button"
              aria-label="Close chat"
              onClick={() => setIsOpen(false)}
              className="bg-transparent border-0 text-white cursor-pointer"
            >
              <Icon name="Close" width="16" height="16" stroke="var(--white)" />
            </button>
          </div>
          <div className="p-16">
            <p className="small-text text-dark mb-12">
              {chatbotData?.greeting || "Hello! How can we help you today?"}
            </p>
            <div className="flex flex-wrap gap-8">
              {(chatbotData?.quickReplies || []).map((reply) => (
                <Link
                  key={reply.label}
                  to={reply.href || "/connect"}
                  onClick={() => setIsOpen(false)}
                  className="mini-text px-10 py-6 rounded-20 bg-forth text-primary font-500 border-ec"
                >
                  {reply.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}

      <button
        type="button"
        aria-label="Open Assistant"
        onClick={() => setIsOpen((prev) => !prev)}
        className="rounded-full bg-primary text-white border-0 b-shadow flex items-center justify-center cursor-pointer"
        style={{ width: "48px", height: "48px", marginLeft: "auto" }}
      >
        <Icon name={isOpen ? "Close" : "Bot"} width="20" height="20" stroke="var(--white)" />
      </button>
    </div>
  );
});

Chatbot.displayName = "Chatbot";
export default Chatbot;
