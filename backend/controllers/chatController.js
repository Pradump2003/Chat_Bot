import Groq from "groq-sdk";
import Conversation from "../models/Conversation.js";

const MODEL_NAME = "llama-3.3-70b-versatile";

const getGroqClient = () => {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error("GROQ_API_KEY not found");
  return new Groq({ apiKey });
};

const getErrorMessage = (error) => {
  const msg = error.message || "";
  if (msg.includes("429") || msg.includes("rate_limit")) {
    return "Rate limit reached. Please wait a moment.";
  }
  if (msg.includes("401")) return "Invalid API key.";
  return "Something went wrong. Please try again.";
};

// ✅ STREAMING CHAT
export const streamChat = async (req, res) => {
  try {
    const { message, conversationId } = req.body;
    const userId = req.user.id;

    if (!message?.trim()) {
      return res.status(400).json({
        success: false,
        error: "Message cannot be empty",
      });
    }

    // ✅ CRITICAL: These headers enable streaming
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.flushHeaders(); // ✅ IMPORTANT: Flush headers immediately

    // ✅ Helper: Send SSE chunk
    const sendChunk = (data) => {
      res.write(`data: ${JSON.stringify(data)}\n\n`);
      // Force flush after each chunk
      if (res.flush) res.flush();
    };

    // Find or create conversation
    let conversation;
    if (conversationId) {
      conversation = await Conversation.findOne({
        _id: conversationId,
        userId,
      });
      if (!conversation) {
        sendChunk({ error: "Conversation not found", done: true });
        return res.end();
      }
    } else {
      conversation = await Conversation.create({ userId, messages: [] });
    }

    // Save user message
    conversation.messages.push({
      role: "user",
      content: message.trim(),
    });

    // Build history
    const recentMessages = conversation.messages.slice(-20);
    const messageHistory = recentMessages.map((msg) => ({
      role: msg.role === "assistant" ? "assistant" : "user",
      content: msg.content,
    }));

    // System prompt
    const systemPrompt = {
      role: "system",
      content: `You are a helpful, intelligent AI assistant powered by Llama 3.3 via Groq.
Provide clear, accurate, and well-structured responses.
Use markdown formatting when appropriate (code blocks, lists, headers).
Be friendly, concise, and professional.
Current date: ${new Date().toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      })}`,
    };

    // ✅ Send initial signal to frontend
    sendChunk({
      chunk: "",
      done: false,
      started: true,
      conversationId: conversation._id,
    });

    // Initialize Groq
    const groq = getGroqClient();

    // ✅ Create STREAMING request to Groq
    let streamResponse;
    try {
      streamResponse = await groq.chat.completions.create({
        model: MODEL_NAME,
        messages: [systemPrompt, ...messageHistory],
        temperature: 0.9,
        max_tokens: 2048,
        top_p: 0.95,
        stream: true, // ✅ This enables streaming in Groq
      });
    } catch (apiError) {
      console.error("❌ Groq API Error:", apiError.message);
      sendChunk({ error: getErrorMessage(apiError), done: true });
      return res.end();
    }

    // ✅ Process each streaming chunk
    let fullResponse = "";
    let chunkCount = 0;

    for await (const chunk of streamResponse) {
      const chunkText = chunk.choices[0]?.delta?.content || "";

      if (chunkText) {
        fullResponse += chunkText;
        chunkCount++;

        // ✅ Send each chunk immediately to frontend
        sendChunk({
          chunk: chunkText,
          done: false,
          conversationId: conversation._id,
        });
      }

      // Stream finished
      if (chunk.choices[0]?.finish_reason === "stop") {
        console.log(
          `✅ Stream complete: ${chunkCount} chunks, ${fullResponse.length} chars`,
        );
        break;
      }
    }

    // Save to MongoDB
    if (fullResponse) {
      conversation.messages.push({
        role: "assistant",
        content: fullResponse,
      });
      await conversation.save();
    }

    // ✅ Send DONE signal
    sendChunk({
      chunk: "",
      done: true,
      conversationId: conversation._id,
      totalChunks: chunkCount,
    });

    res.end();
  } catch (error) {
    console.error("❌ streamChat Error:", error.message);
    if (!res.headersSent) {
      res.status(500).json({ success: false, error: getErrorMessage(error) });
    } else {
      res.write(
        `data: ${JSON.stringify({ error: getErrorMessage(error), done: true })}\n\n`,
      );
      res.end();
    }
  }
};

export const getConversations = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 20 } = req.query;

    const conversations = await Conversation.find({ userId, isActive: true })
      .select("title createdAt updatedAt messages")
      .sort({ updatedAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const count = await Conversation.countDocuments({ userId, isActive: true });

    res.status(200).json({
      success: true,
      conversations: conversations.map((conv) => ({
        id: conv._id,
        title: conv.title,
        messageCount: conv.messages.length,
        lastMessage:
          conv.messages.length > 0
            ? conv.messages[conv.messages.length - 1]
            : null,
        createdAt: conv.createdAt,
        updatedAt: conv.updatedAt,
      })),
      totalPages: Math.ceil(count / limit),
      currentPage: page,
      total: count,
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, error: "Failed to get conversations" });
  }
};

export const getConversationById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const conversation = await Conversation.findOne({ _id: id, userId });
    if (!conversation) {
      return res.status(404).json({ success: false, error: "Not found" });
    }
    res.status(200).json({ success: true, conversation });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, error: "Failed to get conversation" });
  }
};

export const deleteConversation = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const conversation = await Conversation.findOneAndUpdate(
      { _id: id, userId },
      { isActive: false },
      { new: true },
    );
    if (!conversation) {
      return res.status(404).json({ success: false, error: "Not found" });
    }
    res.status(200).json({ success: true, message: "Deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, error: "Failed to delete" });
  }
};

export const updateConversationTitle = async (req, res) => {
  try {
    const { id } = req.params;
    const { title } = req.body;
    const userId = req.user.id;
    const conversation = await Conversation.findOneAndUpdate(
      { _id: id, userId },
      { title },
      { new: true },
    );
    if (!conversation) {
      return res.status(404).json({ success: false, error: "Not found" });
    }
    res
      .status(200)
      .json({ success: true, message: "Title updated", conversation });
  } catch (error) {
    res.status(500).json({ success: false, error: "Failed to update title" });
  }
};
