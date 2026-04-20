// frontend/src/components/ChatBot/ChatMessage.jsx
import React, { useState } from "react";
import ReactMarkdown from "react-markdown";
import { FiCopy, FiCheck, FiUser } from "react-icons/fi";
import { BsRobot } from "react-icons/bs";
import { formatTimestamp, copyToClipboard } from "../../utils/formatters";

const ChatMessage = ({ message, isStreaming }) => {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";

  const handleCopy = async () => {
    const success = await copyToClipboard(message.content);
    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className={`flex gap-3 p-5 ${
        isUser ? "bg-gray-50" : "bg-white"
      } border-b border-gray-100 fade-in`}
    >
      {/* Avatar */}
      <div className="flex-shrink-0">
        <div
          className={`w-9 h-9 rounded-full flex items-center justify-center text-white shadow-md ${
            isUser
              ? "bg-gradient-to-br from-indigo-500 to-purple-600"
              : "bg-gradient-to-br from-green-400 to-teal-500"
          }`}
        >
          {isUser ? <FiUser size={16} /> : <BsRobot size={16} />}
        </div>
      </div>

      {/* Message Content */}
      <div className="flex-1 space-y-2 overflow-hidden min-w-0">
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-gray-800">
              {isUser ? "You" : "AI Assistant"}
            </span>
            {!isUser && (
              <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium">
                Groq • Llama 3.3
              </span>
            )}
          </div>
          {message.timestamp && (
            <span className="text-xs text-gray-400 flex-shrink-0">
              {formatTimestamp(message.timestamp)}
            </span>
          )}
        </div>

        {/* Message Text */}
        <div className="prose prose-sm max-w-none">
          {isUser ? (
            <p className="text-gray-800 whitespace-pre-wrap leading-relaxed m-0">
              {message.content}
            </p>
          ) : (
            <div className="markdown-content text-gray-800">
              <ReactMarkdown>{message.content}</ReactMarkdown>
            </div>
          )}
        </div>

        {/* Streaming Indicator */}
        {isStreaming && !isUser && (
          <div className="flex items-center space-x-2 text-gray-400">
            <div className="flex space-x-1">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-bounce"></div>
              <div
                className="w-2 h-2 bg-green-500 rounded-full animate-bounce"
                style={{ animationDelay: "0.1s" }}
              ></div>
              <div
                className="w-2 h-2 bg-green-500 rounded-full animate-bounce"
                style={{ animationDelay: "0.2s" }}
              ></div>
            </div>
            <span className="text-xs">Generating response...</span>
          </div>
        )}

        {/* Copy Button */}
        {!isUser && !isStreaming && message.content && (
          <button
            onClick={handleCopy}
            className="flex items-center space-x-1 text-xs text-gray-400 hover:text-gray-600 transition-colors mt-1"
          >
            {copied ? (
              <>
                <FiCheck className="text-green-500" size={12} />
                <span className="text-green-500">Copied!</span>
              </>
            ) : (
              <>
                <FiCopy size={12} />
                <span>Copy response</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
};

export default ChatMessage;
