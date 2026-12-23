import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { reportClientError } from '../utils/reportClientError';

const AuthContext = createContext();

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};


export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  // true une fois la vérification initiale du token terminée (ne repasse JAMAIS à false : contrairement à `loading`,
  // qui bascule à chaque action). Sert aux routes protégées pour ne pas se démonter pendant les chargements.
  const [initialized, setInitialized] = useState(false);
  const [error, setError] = useState(null);

 // En production on passe toujours par le même domaine (rewrite Vercel /api -> fly.dev) :
 // les filtres réseau (NetFree...) laissent passer allsherut.com mais bloquent souvent d'autres domaines.
 const IS_PROD_HOST = ['allsherut.com', 'www.allsherut.com', 'homesherut-frontend.vercel.app'].includes(window.location.hostname);
 const API_BASE = IS_PROD_HOST ? '/api' : (import.meta.env.VITE_API_URL || '/api');

  const checkSubscriptionExpired = (user) => {
  if (user?.role === 'provider' && user?.premium_until) {
    return new Date(user.premium_until) < new Date();
  }
  return false;
};

  // Headers avec authentification
  const getHeaders = (isMultipart = false) => {
    const headers = {};
    
    // Ne pas définir Content-Type pour FormData (le navigateur le fait automatiquement)
    if (!isMultipart) {
      headers['Content-Type'] = 'application/json';
    }
    
    const token = localStorage.getItem('homesherut_token');
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    return headers;
  };

  // Vérifier l'authentification au démarrage
  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('homesherut_token');
      if (token) {
        try {
          const response = await fetch(`${API_BASE}/auth/me`, {
            headers: getHeaders()
          });
          
          if (response.ok) {
            const data = await response.json();
         if (data.success) {
setUser({ 
  ...data.data.user, 
  services: data.data.user.services || [data.data.user.service_type], 
  token 
});
            } else {
              // Token invalide
              localStorage.removeItem('homesherut_token');
            }
          } else {
            // Token invalide
            localStorage.removeItem('homesherut_token');
          }
        } catch (error) {
          console.error('שגיאה בבדיקת אימות:', error);
          localStorage.removeItem('homesherut_token');
        }
      }
      setLoading(false);
      setInitialized(true);
    };

    initAuth();
  }, []);

  // Connexion
  const login = async (email, password) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(`${API_BASE}/auth/login`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ email, password })
      });

      const rawText = await response.text();
      let data;
      try {
        data = JSON.parse(rawText);
      } catch {
        // Réponse non-JSON : page de blocage d'un filtre réseau (NetFree, Etrog...) ou erreur proxy
        reportClientError(new Error(`Login: non-JSON response (HTTP ${response.status}): ${rawText.slice(0, 200)}`));
        const blockedMsg = 'החיבור לשרת נחסם, ייתכן שהסינון ברשת שלך חוסם את האתר. נסו רשת אחרת או פנו אלינו.';
        setError(blockedMsg);
        return { success: false, message: blockedMsg };
      }

      if (data.success) {
        const userData = { ...data.data.user, token: data.data.token };
        localStorage.setItem('homesherut_token', data.data.token);
        setUser({ ...userData, services: userData.services || [userData.service_type] });
        return { success: true };
      } else {
        setError(data.message || 'שגיאה בהתחברות');
        return { success: false, message: data.message };
      }
    } catch (error) {
      console.error('שגיאה בהתחברות:', error);
      reportClientError(new Error(`Login: fetch failed (${error?.message || error})`));
      const errorMessage = 'שגיאה בחיבור לשרת';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // Inscription - CORRIGÉE pour supporter FormData
  const register = async (userData, isMultipart = false) => {
    try {
      setLoading(true);
      setError(null);
      
      const config = {
        method: 'POST',
        headers: getHeaders(isMultipart)
      };

      // Si c'est FormData (pour upload d'images), on l'envoie directement
      // Sinon on convertit en JSON
      if (isMultipart) {
        config.body = userData; // FormData
      } else {
        config.body = JSON.stringify(userData); // JSON normal
      }
      
    const response = await fetch(`${API_BASE}/auth/register`, config);
      const data = await response.json();
      console.log(data)

      // ✅ CORRIGÉ - Gestion des erreurs améliorée
      if (response.ok && data.success) {
        const userDataWithToken = { ...data.data.user, token: data.data.token };
        localStorage.setItem('homesherut_token', data.data.token);
      setUser({ ...userDataWithToken, services: userDataWithToken.services || [userDataWithToken.service_type] });
        return { success: true, email: data.data.user?.email };
      } else {
        // Gestion des erreurs (409, 500, etc.)
        const errorMessage = data.message || 'שגיאה ברישום';
        setError(errorMessage);
        return { success: false, message: errorMessage, errors: data.errors, code: data.error, emailHint: data.emailHint };
      }
    } catch (error) {
      console.error('שגיאה ברישום:', error);
      const errorMessage = 'שגיאה בחיבור לשרת';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // ✅ CORRIGÉ - Complétion profil provider
  const completeProviderProfile = async (serviceDetails, workingAreas, profileImage = null) => {
    try {
      setLoading(true);
      setError(null);
      
      const formData = new FormData();
      formData.append('serviceDetails', JSON.stringify(serviceDetails));
      formData.append('workingAreas', JSON.stringify(workingAreas));
      
      if (profileImage) {
        formData.append('profileImage', profileImage);
      }
      
      const response = await fetch(`${API_BASE}/auth/complete-provider-profile`, {
        method: 'POST',
        headers: getHeaders(true), // isMultipart = true
        body: formData
      });

      const data = await response.json();

      if (response.ok && data.success) {
        // Mettre à jour l'utilisateur avec les nouvelles données
        const updatedUser = { ...user, ...data.data.user };
        setUser(updatedUser);
        return { success: true, data: data.data };
      } else {
        const errorMessage = data.message || 'שגיאה בהשלמת הפרופיל';
        setError(errorMessage);
        return { success: false, message: errorMessage, errors: data.errors };
      }

    } catch (error) {
      console.error('שגיאה בהשלמת פרופיל:', error);
      const errorMessage = 'שגיאה בהשלמת הפרופיל';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // ✅ NOUVEAU - Vérifier si le profil provider est complet
  const checkProviderProfileComplete = async () => {
    try {
      const response = await fetch(`${API_BASE}/auth/provider-profile-complete`, {
        headers: getHeaders()
      });

      const data = await response.json();
      
      if (data.success) {
        return { success: true, isComplete: data.data.isComplete, profile: data.data.profile };
      } else {
        return { success: false, message: data.message };
      }
    } catch (error) {
      console.error('שגיאה בבדיקת פרופיל:', error);
      return { success: false, message: 'שגיאה בבדיקת הפרופיל' };
    }
  };

  // ✅ NOUVEAU - Vérifier si téléphone déjà utilisé pour ce service
const checkPhoneExists = async (phone, serviceType) => {
  try {
    const response = await fetch(`${API_BASE}/auth/check-phone`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ phone, serviceType })
    });

    const data = await response.json();
    
    if (data.success) {
      return data.phoneExists;
    }
    return false;
  } catch (error) {
    console.error('שגיאה בבדיקת טלפון:', error);
    return false;
  }
};

  // Déconnexion
  const logout = async () => {
    try {
      if (user?.token) {
        await fetch(`${API_BASE}/auth/logout`, {
          method: 'POST',
          headers: getHeaders()
        });
      }
    } catch (error) {
      console.error('שגיאה בהתנתקות:', error);
    } finally {
      setUser(null);
      localStorage.removeItem('homesherut_token');
      setError(null);
    }
  };

// ✅ AMÉLIORATION - Mise à jour du profil complet
const updateProfile = async (profileData) => {
  try {
    setLoading(true);
    setError(null);
    
    const response = await fetch(`${API_BASE}/auth/update-full-profile`, {
      method: 'PUT',
      headers: getHeaders(),
      body: JSON.stringify(profileData)
    });

    const data = await response.json();

    if (data.success) {
      // Mettre à jour l'utilisateur dans le state
      const updatedUser = { ...user, ...data.data.user };
      setUser(updatedUser);
      return { success: true, data: data.data };
    } else {
      setError(data.message || 'שגיאה בעדכון הפרופיל');
      return { success: false, message: data.message };
    }
  } catch (error) {
    console.error('שגיאה בעדכון פרופיל:', error);
    const errorMessage = 'שגיאה בעדכון הפרופיל';
    setError(errorMessage);
    return { success: false, message: errorMessage };
  } finally {
    setLoading(false);
  }
};

// Upload d'image de profil
const uploadProfileImage = async (imageFile, serviceType = null) => {
  try {
    setLoading(true);
    setError(null);
    
    const formData = new FormData();
    formData.append('profileImage', imageFile);
    // ✅ AJOUTER le service_type au FormData
    formData.append('serviceType', serviceType || user?.service_type);
    
    const response = await fetch(`${API_BASE}/upload/profile-image`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${localStorage.getItem('homesherut_token')}`
      },
      body: formData
    });

    const data = await response.json();

    if (data.success) {

 // ✅ Le backend renvoie déjà l'URL complète, ne rien rajouter si elle commence par http
const imageFullUrl = data.data.imageUrl.startsWith('http') 
  ? data.data.imageUrl 
  : `https://homesherut-backend.fly.dev${data.data.imageUrl.startsWith('/') ? '' : '/'}${data.data.imageUrl}`;

const updatedUser = {
  ...user,
  profileImage: imageFullUrl,
  profile_image: imageFullUrl,
        providerProfile: user.providerProfile ? {
          ...user.providerProfile,
          profile_image: imageFullUrl,
          ...(data.data.verificationStatus ? { verification_status: data.data.verificationStatus } : {})
        } : null
      };
      setUser(updatedUser);
      return { success: true, imageUrl: data.data.imageUrl };
    } else {
      setError(data.message || 'שגיאה בהעלאת התמונה');
      return { success: false, message: data.message };
    }
  } catch (error) {
    console.error('שגיאה בהעלאת תמונה:', error);
    const errorMessage = 'שגיאה בהעלאת התמונה';
    setError(errorMessage);
    return { success: false, message: errorMessage };
  } finally {
    setLoading(false);
  }
};

// Supprimer l'image de profil
const deleteProfileImage = async (serviceType = null) => {
  try {
    setLoading(true);
    setError(null);
    
    const response = await apiCall('/upload/profile-image', 'DELETE', {
      serviceType: serviceType || user?.service_type
    });

    if (response.success) {
      const updatedUser = { 
        ...user, 
        profileImage: null,
        providerProfile: user.providerProfile ? {
          ...user.providerProfile,
          profile_image: null
        } : null
      };
      setUser(updatedUser);
      return { success: true };
    } else {
      setError(response.message || 'שגיאה במחיקת התמונה');
      return { success: false, message: response.message };
    }
  } catch (error) {
    console.error('שגיאה במחיקת תמונה:', error);
    const errorMessage = 'שגיאה במחיקת התמונה';
    setError(errorMessage);
    return { success: false, message: errorMessage };
  } finally {
    setLoading(false);
  }
};

// Upload image galerie
// Upload direct navigateur → Cloudinary pour la galerie (contourne le multipart
// vers fly.dev, parfois bloqué par des filtres réseau côté client type
// Netspark/Etrog — même contournement que la photo de profil à l'inscription).
// Retourne l'URL secure_url, ou null si ça échoue (on retombe alors sur le
// vieil upload multipart via notre backend).
const uploadGalleryDirectToCloudinary = async (file) => {
  try {
    const sigResponse = await fetch(`${API_BASE}/upload/cloudinary-signature`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ folder: 'gallery' })
    });
    const sigData = await sigResponse.json();
    if (!sigData.success) return null;

    const { signature, timestamp, folder, apiKey, cloudName } = sigData.data;

    const cloudinaryFormData = new FormData();
    cloudinaryFormData.append('file', file);
    cloudinaryFormData.append('api_key', apiKey);
    cloudinaryFormData.append('timestamp', timestamp);
    cloudinaryFormData.append('signature', signature);
    cloudinaryFormData.append('folder', folder);

    const uploadResponse = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: 'POST',
      body: cloudinaryFormData
    });
    const uploadData = await uploadResponse.json();
    return uploadData.secure_url || null;
  } catch (err) {
    console.warn('⚠️ Upload galerie direct Cloudinary échoué, fallback backend:', err);
    return null;
  }
};

const uploadGalleryImage = async (imageFile, serviceType = null, sectionTitle = '') => {
  try {
    setLoading(true);
    const svcType = serviceType || user?.service_type;

    const applyGalleryUpdate = (data) => {
      const updatedUser = {
        ...user,
        providerProfile: user.providerProfile ? {
          ...user.providerProfile,
          profile_images: data.data.gallery,
          gallery_sections: data.data.gallerySections,
          ...(data.data.verificationStatus ? { verification_status: data.data.verificationStatus } : {})
        } : null
      };
      setUser(updatedUser);
    };

    // 1) Tentative upload direct navigateur → Cloudinary (bypass fly.dev)
    const directUrl = await uploadGalleryDirectToCloudinary(imageFile);
    if (directUrl) {
      const saveResponse = await fetch(`${API_BASE}/upload/gallery-image-url`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('homesherut_token')}`
        },
        body: JSON.stringify({ imageUrl: directUrl, serviceType: svcType, sectionTitle })
      });
      const saveData = await saveResponse.json();
      if (saveData.success) {
        applyGalleryUpdate(saveData);
        return { success: true, gallery: saveData.data.gallery };
      }
      // sinon, on tente quand même le fallback multipart ci-dessous
    }

    // 2) Fallback : ancien upload multipart via notre backend
    const formData = new FormData();
    formData.append('galleryImage', imageFile);
    formData.append('serviceType', svcType);
    formData.append('sectionTitle', sectionTitle || '');

    const response = await fetch(`${API_BASE}/upload/gallery-image`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${localStorage.getItem('homesherut_token')}` },
      body: formData
    });

    const data = await response.json();

    if (data.success) {
      applyGalleryUpdate(data);
      return { success: true, gallery: data.data.gallery };
    } else {
      return { success: false, message: data.message };
    }
  } catch (error) {
    return { success: false, message: 'שגיאה בהעלאת התמונה' };
  } finally {
    setLoading(false);
  }
};

// Supprimer image galerie
const deleteGalleryImage = async (imageUrl, serviceType = null) => {
  try {
    setLoading(true);
    const response = await apiCall('/upload/gallery-image', 'DELETE', {
      imageUrl,
      serviceType: serviceType || user?.service_type
    });

    if (response.success) {
      const updatedUser = {
        ...user,
        providerProfile: user.providerProfile ? {
          ...user.providerProfile,
          profile_images: response.data.gallery,
          gallery_sections: response.data.gallerySections
        } : null
      };
      setUser(updatedUser);
      return { success: true, gallery: response.data.gallery };
    }
    return { success: false, message: response.message };
  } catch (error) {
    return { success: false, message: 'שגיאה במחיקת התמונה' };
  } finally {
    setLoading(false);
  }
};

  // Changement de mot de passe
  const changePassword = async (currentPassword, newPassword) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await fetch(`${API_BASE}/auth/change-password`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ currentPassword, newPassword })
      });

      const data = await response.json();

      if (data.success) {
        return { success: true };
      } else {
        setError(data.message || 'שגיאה בשינוי הסיסמה');
        return { success: false, message: data.message };
      }
    } catch (error) {
      console.error('שגיאה בשינוי סיסמה:', error);
      const errorMessage = 'שגיאה בשינוי הסיסמה';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // ✅ CORRIGÉ - Appel API générique avec gestion des vrais messages d'erreur
  const apiCall = async (endpoint, method = 'GET', data = null, isMultipart = false) => {
    try {
      const config = {
        method,
        headers: getHeaders(isMultipart)
      };
if (data && (method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE')) {
        if (isMultipart) {
          config.body = data; // FormData
        } else {
          config.body = JSON.stringify(data); // JSON
        }
      }

      const response = await fetch(`${API_BASE}${endpoint}`, config);
      
      if (response.status === 401) {
        // Session expirée
        await logout();
        throw new Error('Session expirée');
      }

      if (!response.ok) {
        // ✅ NOUVEAU : Récupérer le vrai message d'erreur du serveur
        let errorMessage = 'שגיאה בחיבור לשרת'; // Message par défaut
        
        try {
          const errorData = await response.json();
          if (errorData && errorData.message) {
            errorMessage = errorData.message; // Utiliser le message du serveur
          }
        } catch (parseError) {
          // Si on ne peut pas parser la réponse, utiliser le message par défaut
          console.error('Erreur parsing response:', parseError);
        }
        
        throw new Error(errorMessage);
      }

      return await response.json();
    } catch (error) {
      console.error(`שגיאת API ${endpoint}:`, error);
      throw error;
    }
  };

  // ✅ NOUVEAU - Rafraîchir les données utilisateur
  const refreshUser = async () => {
    try {
      const token = localStorage.getItem('homesherut_token');
      if (!token) return false;

      const response = await fetch(`${API_BASE}/auth/me`, {
        headers: getHeaders()
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setUser({ ...data.data.user, token });
          return true;
        }
      }
      return false;
    } catch (error) {
      console.error('שגיאה ברענון משתמש:', error);
      return false;
    }
  };

  // ✅ NOUVEAU - Vérifier si token valide
  const validateToken = async () => {
    try {
      const response = await fetch(`${API_BASE}/auth/check`, {
        headers: getHeaders()
      });

      return response.ok;
    } catch (error) {
      return false;
    }
  };

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // ==========================================
  // 🆕 NOUVELLES MÉTHODES - SYSTÈME D'ABONNEMENTS
  // ==========================================

  // Obtenir le statut d'abonnement du prestataire connecté
  const getSubscriptionStatus = async () => {
    try {
      setError(null);
      
      const response = await apiCall('/subscriptions/status', 'GET');
      return response;
    } catch (error) {
      console.error('שגיאה בקבלת סטטוס מנוי:', error);
      return { success: false, message: error.message };
    }
  };

  // Obtenir les tarifs disponibles
  const getSubscriptionPricing = async () => {
    try {
      setError(null);
      
      const response = await apiCall('/subscriptions/pricing', 'GET');
      return response;
    } catch (error) {
      console.error('שגיאה בקבלת מחירי מנויים:', error);
      return { success: false, message: error.message };
    }
  };

  // Passer du trial au plan payant
  const upgradeSubscription = async (planType, paymentMethodId, stripeSubscriptionId) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiCall('/subscriptions/upgrade', 'POST', {
        planType,
        paymentMethodId,
        stripeSubscriptionId
      });

      if (response.success) {
        // Rafraîchir les données utilisateur pour inclure le nouvel abonnement
        await refreshUser();
      }

      return response;
    } catch (error) {
      console.error('שגיאה בשדרוג מנוי:', error);
      const errorMessage = error.message || 'שגיאה בשדרוג המנוי';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // Annuler l'abonnement
  const cancelSubscription = async (reason = 'user_request') => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiCall('/subscriptions/cancel', 'POST', {
        reason
      });

      if (response.success) {
        // Rafraîchir les données utilisateur
        await refreshUser();
      }

      return response;
    } catch (error) {
      console.error('שגיאה בביטול מנוי:', error);
      const errorMessage = error.message || 'שגיאה בביטול המנוי';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // Réactiver un abonnement annulé
  const reactivateSubscription = async (paymentMethodId) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiCall('/subscriptions/reactivate', 'POST', {
        paymentMethodId
      });

      if (response.success) {
        // Rafraîchir les données utilisateur
        await refreshUser();
      }

      return response;
    } catch (error) {
      console.error('שגיאה בהפעלה מחדש של מנוי:', error);
      const errorMessage = error.message || 'שגיאה בהפעלה מחדש של המנוי';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // Obtenir l'historique de facturation
  const getBillingHistory = async () => {
    try {
      setError(null);
      
      const response = await apiCall('/subscriptions/billing-history', 'GET');
      return response;
    } catch (error) {
      console.error('שגיאה בקבלת היסטוריית תשלומים:', error);
      return { success: false, message: error.message };
    }
  };

  // =============================================
  // SYSTÈME RÉPONSES PRESTATAIRES (existant)
  // =============================================

  // Créer une réponse prestataire à un avis (AUTHENTIFICATION REQUISE)
  const createProviderResponse = async (reviewId, responseText) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiCall(`/reviews/${reviewId}/respond`, 'POST', {
        responseText: responseText.trim()
      });

      if (response.success) {
        return { success: true, data: response.data };
      } else {
        const errorMessage = response.message || 'שגיאה ביצירת התגובה';
        setError(errorMessage);
        return { success: false, message: errorMessage };
      }
    } catch (error) {
      console.error('שגיאה ביצירת מענה:', error);
      const errorMessage = 'שגיאה בחיבור לשרת';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setLoading(false);
    }
  };

  // Dashboard prestataire - Récupérer mes avis avec statuts réponse (AUTHENTIFICATION REQUISE)
  const getMyReviews = async (options = {}) => {
    try {
      setLoading(true);
      setError(null);
      
      // Construire query string si options fournis
      const queryParams = new URLSearchParams(options);
      const endpoint = `/reviews/my-reviews${queryParams.toString() ? `?${queryParams}` : ''}`;
      
      const response = await apiCall(endpoint, 'GET');
      
      console.log('📥 API Response brute:', response); // ← AJOUTER

      if (response.success) {
        // ✅ CORRIGÉ - La réponse peut avoir reviews directement ou dans data
        const reviews = response.data?.reviews || response.reviews || [];
        return { success: true, data: { reviews } };
      } else {
        const errorMessage = response.message || 'שגיאה בטעינת חוות הדעת';
        setError(errorMessage);
        return { success: false, message: errorMessage, data: { reviews: [] } };
      }
    } catch (error) {
      console.error('שגיאה בטעינת חוות דעת:', error);
      const errorMessage = 'שגיאה בחיבור לשרת';
      setError(errorMessage);
      return { success: false, message: errorMessage, data: { reviews: [] } };
    } finally {
      setLoading(false);
    }
  };

  // Récupérer un avis spécifique avec réponse (AUTHENTIFICATION REQUISE)
  const getSingleReview = async (reviewId) => {
    try {
      setLoading(true);
      setError(null);
      
      const response = await apiCall(`/reviews/${reviewId}`, 'GET');

      if (response.success) {
        return { success: true, data: response.data };
      } else {
        const errorMessage = response.message || 'שגיאה בטעינת הביקורת';
        setError(errorMessage);
        return { success: false, message: errorMessage };
      }
    } catch (error) {
      console.error('שגיאה בטעינת ביקורת:', error);
      const errorMessage = 'שגיאה בחיבור לשרת';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setLoading(false);
    }
  };

    // 🆕 Changer de service actif
const switchService = async (serviceType) => {
  try {
    setLoading(true);
    const response = await fetch(`${API_BASE}/auth/me?service_type=${serviceType}`, {
      headers: getHeaders()
    });
    
    if (response.ok) {
      const data = await response.json();
      if (data.success) {
        setUser({ 
          ...data.data.user, 
          services: data.data.user.services || [data.data.user.service_type], 
          token: localStorage.getItem('homesherut_token') 
        });
        return { success: true };
      }
    }
    return { success: false, message: 'שגיאה בהחלפת שירות' };
  } catch (error) {
    console.error('שגיאה בהחלפת שירות:', error);
    return { success: false, message: 'שגיאה בהחלפת שירות' };
  } finally {
    setLoading(false);
  }
};

// 🆕 NOUVEAU - Supprimer un service spécifique
  const deleteService = async (serviceType) => {
    try {
      const response = await apiCall(`/services/${serviceType}`, 'DELETE');
      
      if (response.success) {
        // Si le compte entier a été supprimé
        if (response.accountDeleted) {
          localStorage.removeItem('homesherut_token');
          localStorage.removeItem('user');
          localStorage.removeItem('activeService');
          setUser(null);
          
          return {
            success: true,
            accountDeleted: true,
            message: 'החשבון נמחק לצמיתות'
          };
        }
        
        // Sinon, mettre à jour l'utilisateur avec les services restants
        setUser(response.data.user);
        localStorage.setItem('user', JSON.stringify(response.data.user));
        localStorage.setItem('activeService', response.data.newActiveService);
        
        return {
          success: true,
          accountDeleted: false,
          remainingServices: response.data.remainingServices,
          newActiveService: response.data.newActiveService,
          message: 'השירות נמחק בהצלחה'
        };
      } else {
        throw new Error(response.message || 'שגיאה במחיקת השירות');
      }
    } catch (error) {
      console.error('שגיאה במחיקת שירות:', error);
      throw error;
    }
  };

  // ✅ MODIFIÉ - Modifier le const value pour inclure les nouvelles méthodes d'abonnements :
  const value = {
    // État
    user,
    loading,
    initialized,
    error,
    isAuthenticated: !!user,
    isSubscriptionExpired: checkSubscriptionExpired(user),
    
    // Authentification
    login,
    register,
    logout,
    
    // Profil
    updateProfile,
    changePassword,
    refreshUser,
    uploadProfileImage,     // ← AJOUTER
  deleteProfileImage,

  uploadGalleryImage,
deleteGalleryImage,
    
    // Provider spécifique
    completeProviderProfile,
    checkProviderProfileComplete,
      checkPhoneExists,
    
    // Réponses prestataires (existant)
    createProviderResponse,
    getMyReviews,
    getSingleReview,
    
    // 🆕 NOUVEAU - Système d'abonnements
    getSubscriptionStatus,
    getSubscriptionPricing,
    upgradeSubscription,
    cancelSubscription,
    reactivateSubscription,
    getBillingHistory,
    
    // Utilitaires
    apiCall,
    clearError,
    validateToken,
    switchService,
    deleteService,
    setUser
  };


  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};