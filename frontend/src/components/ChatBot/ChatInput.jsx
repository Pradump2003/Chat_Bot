import React, { useState, useRef, useEffect } from "react";
import { FiSend } from "react-icons/fi";

const ChatInput = ({ onSendMessage, isLoading }) => {
  const [message, setMessage] = useState("");
  const textareaRef = useRef(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        128,
      )}px`;
    }
  }, [message]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (message.trim() && !isLoading) {
      onSendMessage(message.trim());
      setMessage("");
      if (textareaRef.current) {
        textareaRef.current.style.height = "auto";
      }
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="flex-shrink-0 bg-white border-t border-gray-200 px-4 py-3">
      <div className="max-w-4xl mx-auto">
        {/* ✅ Input Container - properly aligned */}
        <div className="flex items-end gap-2 bg-white border-2 border-gray-300 rounded-2xl px-3 py-2 focus-within:border-indigo-500 transition-colors shadow-sm">
          {/* ✅ Textarea - grows with content */}
          <textarea
            ref={textareaRef}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type your message..."
            disabled={isLoading}
            rows={1}
            className="flex-1 resize-none outline-none border-none bg-transparent text-gray-800 placeholder-gray-400 text-sm sm:text-base py-1 max-h-32 disabled:cursor-not-allowed"
          />

          {/* ✅ Send Button - always aligned to bottom */}
          <button
            onClick={handleSubmit}
            disabled={!message.trim() || isLoading}
            className="flex-shrink-0 self-end w-9 h-9 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-xl flex items-center justify-center transition-all duration-200 hover:shadow-lg hover:scale-105 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:shadow-none disabled:hover:scale-100 mb-0.5"
          >
            {isLoading ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <FiSend className="text-sm" />
            )}
          </button>
        </div>

        {/* ✅ Footer hint */}
        <p className="text-xs text-gray-400 text-center mt-2">
          Press{" "}
          <kbd className="px-1 py-0.5 bg-gray-100 rounded text-gray-500 font-mono">
            Enter
          </kbd>{" "}
          to send •{" "}
          <kbd className="px-1 py-0.5 bg-gray-100 rounded text-gray-500 font-mono">
            Shift+Enter
          </kbd>{" "}
          for new line
        </p>
      </div>
    </div>
  );
};

export default ChatInput;
