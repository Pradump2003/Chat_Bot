import React from "react";
import { FiPlus, FiTrash2, FiMenu } from "react-icons/fi";
import { BsChatDots } from "react-icons/bs";

const ChatHeader = ({
  onNewChat,
  onDelete,
  onToggleSidebar,
  isLoading,
  currentConversation,
}) => {
  return (
    <div className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg">
      <div className="flex items-center justify-between px-3 py-3">
        {/* ✅ Left Section - Menu + Logo + Title */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {/* Hamburger Menu - Mobile Only */}
          <button
            onClick={onToggleSidebar}
            className="md:hidden flex-shrink-0 p-2 hover:bg-white/20 rounded-lg transition-colors"
            title="Toggle sidebar"
          >
            <FiMenu className="text-xl" />
          </button>

          {/* Logo Icon */}
          <div className="flex-shrink-0 bg-white/20 p-2 rounded-lg backdrop-blur-sm">
            <BsChatDots className="text-xl" />
          </div>

          {/* Title - Fixed overflow */}
          <div className="min-w-0 flex-1">
            <h1 className="text-sm sm:text-base font-bold truncate leading-tight">
              {currentConversation?.title || "New Chat"}
            </h1>
            <p className="text-xs text-white/70 truncate leading-tight">
              Groq • Llama 3.3 • Streaming
            </p>
          </div>
        </div>

        {/* ✅ Right Section - Action Buttons */}
        <div className="flex items-center gap-1 flex-shrink-0 ml-2">
          {/* New Chat Button */}
          <button
            onClick={onNewChat}
            disabled={isLoading}
            className="flex items-center gap-1 px-2 py-2 hover:bg-white/20 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            title="New chat"
          >
            <FiPlus className="text-lg flex-shrink-0" />
            <span className="hidden sm:inline text-sm font-medium">New</span>
          </button>

          {/* Delete Button - Only show if conversation exists */}
          {currentConversation && (
            <button
              onClick={onDelete}
              disabled={isLoading}
              className="p-2 hover:bg-white/20 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              title="Delete conversation"
            >
              <FiTrash2 className="text-lg" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ChatHeader;
