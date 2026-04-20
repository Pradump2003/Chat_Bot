const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

class ChatAPI {
  getAuthHeaders() {
    const token = localStorage.getItem("token");
    return token ? { Authorization: `Bearer ${token}` } : {};
  }

  // ✅ STREAMING: Send message and receive chunks in real-time
  async sendMessage(message, conversationId, onChunk) {
    try {
      const response = await fetch(`${API_BASE_URL}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...this.getAuthHeaders(),
        },
        body: JSON.stringify({
          message,
          conversationId: conversationId || null,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      // ✅ Read the stream
      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");

      let fullResponse = "";
      let finalConversationId = conversationId;
      let buffer = "";

      console.log("📡 Stream started...");

      while (true) {
        const { done, value } = await reader.read();

        if (done) {
          console.log("📡 Stream ended");
          break;
        }

        // Decode chunk
        buffer += decoder.decode(value, { stream: true });

        // Split by SSE format (data: ...\n\n)
        const lines = buffer.split("\n");
        buffer = lines.pop() || ""; // Keep incomplete line in buffer

        for (const line of lines) {
          const trimmedLine = line.trim();

          // Skip empty lines or non-data lines
          if (!trimmedLine || !trimmedLine.startsWith("data: ")) continue;

          try {
            // Parse JSON from SSE data
            const jsonStr = trimmedLine.substring(6); // Remove "data: "
            if (!jsonStr.trim()) continue;

            const data = JSON.parse(jsonStr);

            // Handle error from server
            if (data.error) {
              throw new Error(data.error);
            }

            // Save conversation ID
            if (data.conversationId) {
              finalConversationId = data.conversationId;
            }

            // ✅ Send chunk to UI in real-time
            if (data.chunk && !data.done) {
              fullResponse += data.chunk;
              onChunk(data.chunk); // This updates UI immediately
            }

            // Stream is done
            if (data.done) {
              console.log(`✅ Stream complete: ${fullResponse.length} chars`);
              return {
                response: fullResponse,
                conversationId: finalConversationId,
              };
            }
          } catch (parseError) {
            if (parseError.message !== "Unexpected end of JSON input") {
              console.warn("Parse error:", parseError.message);
            }
          }
        }
      }

      return {
        response: fullResponse,
        conversationId: finalConversationId,
      };
    } catch (error) {
      console.error("❌ sendMessage error:", error);
      throw error;
    }
  }

  async getConversations(page = 1, limit = 20) {
    try {
      const response = await fetch(
        `${API_BASE_URL}/conversations?page=${page}&limit=${limit}`,
        { headers: this.getAuthHeaders() },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed");
      return data;
    } catch (error) {
      throw error;
    }
  }

  async getConversation(id) {
    try {
      const response = await fetch(`${API_BASE_URL}/conversations/${id}`, {
        headers: this.getAuthHeaders(),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed");
      return data.conversation;
    } catch (error) {
      throw error;
    }
  }

  async deleteConversation(id) {
    try {
      const response = await fetch(`${API_BASE_URL}/conversations/${id}`, {
        method: "DELETE",
        headers: this.getAuthHeaders(),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed");
      return data;
    } catch (error) {
      throw error;
    }
  }

  async updateConversationTitle(id, title) {
    try {
      const response = await fetch(
        `${API_BASE_URL}/conversations/${id}/title`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            ...this.getAuthHeaders(),
          },
          body: JSON.stringify({ title }),
        },
      );
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed");
      return data;
    } catch (error) {
      throw error;
    }
  }
}

export default new ChatAPI();
