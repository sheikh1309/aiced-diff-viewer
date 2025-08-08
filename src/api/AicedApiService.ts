// API service for communicating with AICED CLI backend
export class AicedApiService {
  private baseUrl: string;

  constructor(baseUrl: string = 'http://127.0.0.1:9090') {
    this.baseUrl = baseUrl;
  }

  // Get session data from the backend
  async getSession(sessionId: string): Promise<any> {
    try {
      const response = await fetch(`${this.baseUrl}/api/session/${sessionId}`);
      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error);
      }
      
      return data;
    } catch (error) {
      console.error('Failed to fetch session:', error);
      throw error;
    }
  }

  // Apply a change
  async applyChange(sessionId: string, changeId: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/session/${sessionId}/apply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ change_id: changeId }),
      });
      
      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error);
      }
      
      return data.success;
    } catch (error) {
      console.error('Failed to apply change:', error);
      throw error;
    }
  }

  // Unapply a change
  async unapplyChange(sessionId: string, changeId: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/session/${sessionId}/unapply`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ change_id: changeId }),
      });
      
      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error);
      }
      
      return data.success;
    } catch (error) {
      console.error('Failed to unapply change:', error);
      throw error;
    }
  }

  // Complete the session
  async completeSession(sessionId: string): Promise<string[]> {
    try {
      const response = await fetch(`${this.baseUrl}/api/session/${sessionId}/complete`, {
        method: 'POST',
      });
      
      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error);
      }
      
      return data.applied_changes || [];
    } catch (error) {
      console.error('Failed to complete session:', error);
      throw error;
    }
  }

  // Cancel the session
  async cancelSession(sessionId: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.baseUrl}/api/session/${sessionId}/cancel`, {
        method: 'POST',
      });
      
      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error);
      }
      
      return data.success;
    } catch (error) {
      console.error('Failed to cancel session:', error);
      throw error;
    }
  }

  // Helper method to detect available port by trying different ports
  static async detectApiPort(): Promise<string> {
    const ports = [9090, 9091, 9092, 9093, 9094, 9095];
    
    for (const port of ports) {
      try {
        await fetch(`http://127.0.0.1:${port}/api/session/test`, {
          method: 'GET',
        });
        // If we don't get a network error, the server is running on this port
        return `http://127.0.0.1:${port}`;
      } catch (error) {
        // Continue to next port
        continue;
      }
    }
    
    // Default fallback
    return 'http://127.0.0.1:9090';
  }
}

export default AicedApiService;
