import React, { useState, useEffect, useRef } from "react";
import ChatHeader from "./ChatHeader";
import ChatMessage from "./ChatMessage";
import ChatInput from "./ChatInput";
import chatAPI from "../../services/api";
import toast from "react-hot-toast";
import { FiMessageSquare, FiX, FiLogOut, FiUser } from "react-icons/fi";
import { BsRobot } from "react-icons/bs";
import { useAuth } from "../../context/AuthContext";
import { useNavigate } from "react-router-dom";

const ChatBot = () => {
  const [messages, setMessages] = useState([]);
  const [conversations, setConversations] = useState([]);
  const [currentConversationId, setCurrentConversationId] = useState(null);
  const [currentConversation, setCurrentConversation] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [error, setError] = useState(null);
  const messagesEndRef = useRef(null);
  const streamingRef = useRef("");
  const userMenuRef = useRef(null);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    loadConversations();
  }, []);

  useEffect(() => {
    if (currentConversationId) loadConversation(currentConversationId);
  }, [currentConversationId]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // ✅ Close user menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const loadConversations = async () => {
    try {
      const data = await chatAPI.getConversations();
      setConversations(data.conversations || []);
    } catch (err) {
      console.error("Load conversations error:", err);
    }
  };

  const loadConversation = async (id) => {
    try {
      const conv = await chatAPI.getConversation(id);
      setCurrentConversation(conv);
      setMessages(conv.messages || []);
    } catch (err) {
      toast.error("Failed to load conversation");
    }
  };

  const handleSendMessage = async (messageText) => {
    if (!messageText.trim() || isLoading) return;

    setIsLoading(true);
    setError(null);
    streamingRef.current = "";

    const userMsg = {
      role: "user",
      content: messageText.trim(),
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);

    const streamId = `stream_${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      {
        role: "assistant",
        content: "",
        timestamp: new Date(),
        streamId,
        isStreaming: true,
      },
    ]);

    try {
      const result = await chatAPI.sendMessage(
        messageText.trim(),
        currentConversationId,
        (chunk) => {
          streamingRef.current += chunk;
          const currentText = streamingRef.current;
          setMessages((prev) =>
            prev.map((msg) =>
              msg.streamId === streamId
                ? { ...msg, content: currentText }
                : msg,
            ),
          );
        },
      );

      setMessages((prev) =>
        prev.map((msg) =>
          msg.streamId === streamId
            ? { ...msg, isStreaming: false, streamId: undefined }
            : msg,
        ),
      );

      if (result?.conversationId && !currentConversationId) {
        setCurrentConversationId(result.conversationId);
        await loadConversations();
      }
    } catch (err) {
      setError(err.message || "Failed to send message");
      toast.error(err.message || "Failed to send message");
      setMessages((prev) => prev.filter((msg) => msg.streamId !== streamId));
    } finally {
      setIsLoading(false);
      streamingRef.current = "";
    }
  };

  const handleNewChat = () => {
    setCurrentConversationId(null);
    setCurrentConversation(null);
    setMessages([]);
    setError(null);
    setShowSidebar(false);
  };

  const handleDeleteConversation = async () => {
    if (!currentConversationId) return;
    if (!window.confirm("Delete this conversation?")) return;
    try {
      await chatAPI.deleteConversation(currentConversationId);
      toast.success("Conversation deleted");
      handleNewChat();
      await loadConversations();
    } catch {
      toast.error("Failed to delete");
    }
  };

  const handleSelectConversation = (id) => {
    setCurrentConversationId(id);
    setShowSidebar(false);
    setError(null);
  };

  // ✅ Handle Logout
  const handleLogout = () => {
    logout();
    navigate("/login");
    toast.success("Logged out successfully");
  };

  const suggestions = [
    { icon: "💻", text: "Write a Python web scraper" },
    { icon: "✍️", text: "Help me write a cover letter" },
    { icon: "🧮", text: "Explain machine learning simply" },
    { icon: "🌍", text: "Plan a 7-day trip to Japan" },
  ];

  return (
    <div className="flex h-screen bg-gray-100 overflow-hidden">
      {/* ✅ SIDEBAR */}
      <div
        className={`
          fixed md:relative inset-y-0 left-0 z-30
          w-64 sm:w-72 bg-white shadow-xl
          flex flex-col
          transition-transform duration-300 ease-in-out
          ${showSidebar ? "translate-x-0" : "-translate-x-full md:translate-x-0"}
        `}
      >
        {/* Sidebar Top Header */}
        <div className="p-4 bg-gradient-to-r from-indigo-600 to-purple-600 text-white flex-shrink-0">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2 min-w-0">
              <BsRobot className="text-xl flex-shrink-0" />
              <div className="min-w-0">
                <h2 className="font-bold text-base leading-none truncate">
                  AI Chatbot
                </h2>
                <p className="text-xs text-white/70 mt-0.5">Groq • Llama 3.3</p>
              </div>
            </div>
            <button
              onClick={() => setShowSidebar(false)}
              className="md:hidden flex-shrink-0 ml-2 p-1.5 hover:bg-white/20 rounded-lg transition-colors"
            >
              <FiX className="text-lg" />
            </button>
          </div>

          {/* New Chat Button */}
          <button
            onClick={handleNewChat}
            className="w-full bg-white/20 hover:bg-white/30 text-white py-2.5 px-4 rounded-lg text-sm font-medium transition-colors flex items-center justify-center gap-2"
          >
            <span className="text-lg font-bold leading-none">+</span>
            <span>New Conversation</span>
          </button>
        </div>

        {/* ✅ User Profile Section with Dropdown */}
        <div className="flex-shrink-0 border-b border-gray-100">
          <div ref={userMenuRef} className="relative">
            {/* User Button */}
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="w-full px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors flex items-center gap-3"
            >
              {/* Avatar */}
              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                {user?.name?.charAt(0).toUpperCase()}
              </div>
              {/* User Info */}
              <div className="min-w-0 flex-1 text-left">
                <p className="text-sm font-semibold text-gray-800 truncate">
                  {user?.name}
                </p>
                <p className="text-xs text-gray-500 truncate">{user?.email}</p>
              </div>
              {/* Arrow indicator */}
              <div
                className={`flex-shrink-0 transition-transform duration-200 ${showUserMenu ? "rotate-180" : ""}`}
              >
                <svg
                  className="w-4 h-4 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </div>
            </button>

            {/* ✅ Dropdown Menu */}
            {showUserMenu && (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden z-50">
                {/* Profile Info */}
                <div className="px-4 py-3 bg-gradient-to-r from-indigo-50 to-purple-50 border-b border-gray-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold">
                      {user?.name?.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-800 truncate text-sm">
                        {user?.name}
                      </p>
                      <p className="text-xs text-gray-500 truncate">
                        {user?.email}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Menu Items */}
                <div className="p-1">
                  <div className="border-t border-gray-100 my-1"></div>

                  {/* ✅ Logout Button */}
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-3 py-2.5 text-sm text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <FiLogOut className="flex-shrink-0" />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Conversations List */}
        <div className="flex-1 overflow-y-auto p-3">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-2 mb-2">
            Recent Chats
          </p>
          {conversations.length === 0 ? (
            <div className="text-center py-8">
              <FiMessageSquare className="text-4xl text-gray-300 mx-auto mb-2" />
              <p className="text-sm text-gray-400">No conversations yet</p>
              <p className="text-xs text-gray-400 mt-1">Start chatting!</p>
            </div>
          ) : (
            <div className="space-y-1">
              {conversations.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => handleSelectConversation(conv.id)}
                  className={`
                    w-full text-left p-3 rounded-xl transition-all duration-200
                    ${
                      currentConversationId === conv.id
                        ? "bg-indigo-50 border border-indigo-200"
                        : "hover:bg-gray-50 border border-transparent"
                    }
                  `}
                >
                  <div className="flex items-start gap-2">
                    <FiMessageSquare
                      className={`text-sm mt-0.5 flex-shrink-0 ${
                        currentConversationId === conv.id
                          ? "text-indigo-500"
                          : "text-gray-400"
                      }`}
                    />
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-medium truncate ${
                          currentConversationId === conv.id
                            ? "text-indigo-700"
                            : "text-gray-700"
                        }`}
                      >
                        {conv.title}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5">
                        {conv.messageCount} messages
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar Footer */}
        <div className="p-3 border-t border-gray-200 bg-gray-50 flex-shrink-0">
          <div className="flex items-center gap-2 text-xs text-gray-500">
            <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse flex-shrink-0"></div>
            <span className="truncate">Groq Streaming Active ✅</span>
          </div>
        </div>
      </div>

      {/* Mobile Overlay */}
      {showSidebar && (
        <div
          className="md:hidden fixed inset-0 bg-black/50 z-20 backdrop-blur-sm"
          onClick={() => setShowSidebar(false)}
        />
      )}

      {/* ✅ MAIN CHAT AREA */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Chat Header */}
        <ChatHeader
          onNewChat={handleNewChat}
          onDelete={handleDeleteConversation}
          onToggleSidebar={() => setShowSidebar(!showSidebar)}
          isLoading={isLoading}
          currentConversation={currentConversation}
        />

        {/* Messages */}
        <div className="flex-1 overflow-y-auto">
          {messages.length === 0 ? (
            <div className="flex flex-col items-center justify-center min-h-full p-6">
              <div className="text-center max-w-lg w-full">
                <div className="w-20 h-20 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-3xl flex items-center justify-center mx-auto mb-6 shadow-lg">
                  <BsRobot className="text-4xl text-white" />
                </div>
                <h2 className="text-2xl sm:text-3xl font-bold text-gray-800 mb-2">
                  Hello, {user?.name?.split(" ")[0]}! 👋
                </h2>
                <p className="text-gray-500 mb-8 text-base sm:text-lg">
                  AI assistant powered by{" "}
                  <span className="text-indigo-600 font-semibold">Groq</span> &{" "}
                  <span className="text-purple-600 font-semibold">
                    Llama 3.3
                  </span>{" "}
                  with real-time streaming
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {suggestions.map((s, i) => (
                    <button
                      key={i}
                      onClick={() => handleSendMessage(s.text)}
                      className="p-4 bg-white border-2 border-gray-200 rounded-xl hover:border-indigo-300 hover:shadow-md transition-all text-left text-sm text-gray-700 font-medium"
                    >
                      <span className="text-base mr-2">{s.icon}</span>
                      {s.text}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto w-full pb-4">
              {messages.map((message, index) => (
                <ChatMessage
                  key={message.streamId || message._id || index}
                  message={message}
                  isStreaming={message.isStreaming || false}
                />
              ))}
              {error && (
                <div className="mx-4 my-3 p-4 bg-red-50 border border-red-200 rounded-xl">
                  <p className="text-red-600 text-sm">⚠️ {error}</p>
                  <button
                    onClick={() => setError(null)}
                    className="text-xs text-red-400 mt-1 hover:text-red-600"
                  >
                    Dismiss
                  </button>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* ✅ Fixed Chat Input */}
        <ChatInput onSendMessage={handleSendMessage} isLoading={isLoading} />
      </div>
    </div>
  );
};

export default ChatBot;
