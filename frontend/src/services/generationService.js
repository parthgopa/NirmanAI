// API server URL - try localhost instead of 127.0.0.1 for Windows
const API_URL = "http://127.0.0.1:8000";

class GenerationService {
  constructor() {
    this.pollingInterval = null;
  }

  async startGeneration(prompt) {
    try {
      const response = await fetch(`${API_URL}/api/v1/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Failed to start generation");
      }

      const { task_id } = await response.json();
      return task_id;
    } catch (error) {
      console.error("Generation error:", error);
      throw error;
    }
  }

  async checkStatus(taskId) {
    try {
      const response = await fetch(`${API_URL}/api/v1/status/${taskId}`);
      if (!response.ok) {
        throw new Error("Failed to fetch status");
      }
      return await response.json();
    } catch (error) {
      console.error("Status check error:", error);
      throw error;
    }
  }

  startPolling(taskId, onStatusUpdate, onComplete, onError) {
    // Clear any existing polling
    this.stopPolling();

    const poll = async () => {
      try {
        const data = await this.checkStatus(taskId);
        
        onStatusUpdate(data);

        if (data.status === "SUCCEEDED") {
          // Use proxy endpoint to avoid CORS issues
          const proxiedUrl = `${API_URL}/api/v1/proxy-model?url=${encodeURIComponent(data.model_url)}`;
          onComplete(proxiedUrl);
          this.stopPolling();
        } else if (data.status === "FAILED") {
          onError(`Failed: ${data.error || "Unknown error"}`);
          this.stopPolling();
        }
      } catch (error) {
        console.error("Polling error:", error);
        onError("Error checking status.");
        this.stopPolling();
      }
    };

    // Start polling every 5 seconds
    this.pollingInterval = setInterval(poll, 5000);
    
    // Also poll immediately
    poll();
  }

  stopPolling() {
    if (this.pollingInterval) {
      clearInterval(this.pollingInterval);
      this.pollingInterval = null;
    }
  }

  // Helper method to format status for display
  formatStatus(statusData) {
    const { status, progress } = statusData;
    
    switch (status) {
      case "PREVIEWING":
        return `Previewing (${progress || 0}%)`;
      case "REFINING":
        return `Refining (${progress || 0}%)`;
      case "SUCCEEDED":
        return "Completed";
      case "FAILED":
        return "Failed";
      default:
        return status || "Processing";
    }
  }
}

export default new GenerationService();
