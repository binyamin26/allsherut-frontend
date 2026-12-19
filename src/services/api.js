class ApiService {
  constructor() {
    // Base URL components split to avoid Vite minifier optimization
    this.protocol = "https://";
    this.domain = "homesherut-backend.fly.dev";
    this.basePath = "/api";
  }

  getAuthToken() {
    return localStorage.getItem('homesherut_token');
  }

  // Sur les domaines de production, on passe par le même domaine (rewrite Vercel /api -> fly.dev).
  // Les filtres réseau (NetFree, Etrog/Netspark) bloquent souvent fly.dev mais laissent passer allsherut.com.
  // Les envois de fichiers (FormData) et le dev local gardent l'appel direct vers fly.dev.
  isSameOriginProxy() {
    try {
      return ['allsherut.com', 'www.allsherut.com', 'homesherut-frontend.vercel.app'].includes(window.location.hostname);
    } catch {
      return false;
    }
  }

  buildURL(endpoint, { direct = false } = {}) {
    if (!direct && this.isSameOriginProxy()) {
      return this.basePath + endpoint;
    }
    return this.protocol + this.domain + this.basePath + endpoint;
  }

  async request(endpoint, options = {}) {
    const fullURL = this.buildURL(endpoint, { direct: options.body instanceof FormData });

    const token = this.getAuthToken();
    const headers = {
      'Accept': 'application/json',
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(token && { 'Authorization': `Bearer ${token}` }),
      ...options.headers
    };

    try {
      const response = await fetch(fullURL, { ...options, headers });
      const contentType = response.headers.get("content-type");
      
      if (contentType && contentType.includes("text/html")) {
        console.error("❌ Erreur: Reçu HTML au lieu de JSON");
        return { success: false, message: 'Erreur serveur' };
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        return {
          success: false,
          message: errorData.message || 'Erreur de connexion',
          ...errorData
        };
      }

      const data = await response.json();
      return {
        success: true,
        ...data
      };
    } catch (error) {
      console.error("❌ Erreur réseau:", error);
      return { 
        success: false, 
        message: 'Erreur de connexion au serveur'
      };
    }
  }

  async searchProviders(filters) {
    const queryParams = new URLSearchParams(filters).toString();
    const endpoint = "/search/providers?" + queryParams;
    const fullURL = this.buildURL(endpoint);

    try {
      // Le token (si connecté) permet à l'admin de voir aussi les profils en attente
      const token = this.getAuthToken();
      const response = await fetch(fullURL, token ? { headers: { Authorization: `Bearer ${token}` } } : undefined);

      if (!response.ok) {
        return { success: false, providers: [] };
      }

      const data = await response.json();
      return {
        success: true,
        providers: data.providers || [],
        ...data
      };
    } catch (error) {
      console.error("❌ Erreur recherche providers:", error);
      return { success: false, providers: [] };
    }
  }

  async getProvider(id) {
    return this.request("/providers/" + id);
  }

  async getProviderReviews(id) {
    return this.request("/reviews/provider/" + id + "?sortBy=newest&limit=100");
}

  async submitReview(providerId, reviewData) {
    return this.request("/providers/" + providerId + "/reviews", {
      method: 'POST',
      body: JSON.stringify(reviewData)
    });
  }

  async respondToReview(reviewId, responseText) {
    return this.request("/reviews/" + reviewId + "/response", {
      method: 'POST',
      body: JSON.stringify({ response: responseText })
    });
  }

  async login(email, password) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
  }

  async register(userData) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  }

  async forgotPassword(email) {
    return this.request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email })
    });
  }

  async resetPassword(token, newPassword) {
    return this.request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword })
    });
  }

  async getProfile() {
    return this.request('/auth/me');
  }

  async updateProfile(profileData) {
    return this.request('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData)
    });
  }

  async deleteAccount() {
    return this.request('/auth/delete-account', {
      method: 'DELETE'
    });
  }

  async uploadImage(file) {
    const formData = new FormData();
    formData.append('profileImage', file);
    return this.request('/upload', {
      method: 'POST',
      body: formData
    });
  }

  async createService(serviceData) {
    return this.request('/services', {
      method: 'POST',
      body: JSON.stringify(serviceData)
    });
  }

  async updateService(serviceId, serviceData) {
    return this.request('/services/' + serviceId, {
      method: 'PUT',
      body: JSON.stringify(serviceData)
    });
  }

  async deleteService(serviceId) {
    return this.request('/services/' + serviceId, {
      method: 'DELETE'
    });
  }

  async getSubscriptionStatus() {
    return this.request('/subscription/status');
  }

  async cancelSubscription() {
    return this.request('/subscription/cancel', {
      method: 'POST'
    });
  }

  async notifyWhatsApp(providerPhone, providerName, serviceName) {
    return this.request('/whatsapp/notify', {
      method: 'POST',
      body: JSON.stringify({ providerPhone, providerName, serviceName })
    });
  }

  async followupWhatsApp(clientPhone, clientName, providerName, serviceName, action, providerPhone) {
    return this.request('/whatsapp/followup', {
      method: 'POST',
      body: JSON.stringify({ clientPhone, clientName, providerName, serviceName, action, providerPhone })
    });
  }

  async sendOtp(phone) {
    return this.request('/whatsapp/send-otp', {
      method: 'POST',
      body: JSON.stringify({ phone })
    });
  }

  async verifyOtp(phone, code) {
    return this.request('/whatsapp/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ phone, code })
    });
  }

  async logContactClick(providerId, clickType, source = 'service', clientPhone = null) {
    return this.request('/contact-clicks', {
      method: 'POST',
      body: JSON.stringify({ provider_id: providerId, click_type: clickType, source, client_phone: clientPhone })
    });
  }

  async getMyContactClicks(period = 'month', page = 1) {
    return this.request(`/contact-clicks/my-clicks?period=${period}&page=${page}`);
  }

  async getAdminStats(days = 30) {
    return this.request(`/admin-stats?days=${days}`);
  }

  async getAdminTraffic(days = 30, refresh = false) {
    return this.request(`/admin-traffic?days=${days}${refresh ? '&refresh=1' : ''}`);
  }

  async getAdminSocial(refresh = false) {
    return this.request(`/admin-social${refresh ? '?refresh=1' : ''}`);
  }

  async getAdminKpiDetails(kind, days = 30) {
    return this.request(`/admin-stats/kpi-details?kind=${kind}&days=${days}`);
  }

  async testConnection() {
    return this.request('/health');
  }
}

const apiService = new ApiService();
export default apiService;