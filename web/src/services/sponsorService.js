// Servicio para manejo de patrocinadores
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export const sponsorService = {
  // Obtener todos los patrocinadores
  async getSponsors() {
    try {
      const response = await fetch(`${API_URL}/sponsors`);
      const data = await response.json();
      
      if (data.success) {
        return data.data;
      } else {
        console.warn('Error fetching sponsors:', data.error);
        return [];
      }
    } catch (error) {
      console.error('Error fetching sponsors:', error);
      return [];
    }
  },

  // Crear patrocinador (admin)
  async createSponsor(sponsorData, token) {
    try {
      const response = await fetch(`${API_URL}/sponsors`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(sponsorData)
      });
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error creating sponsor:', error);
      throw error;
    }
  },

  // Actualizar patrocinador (admin)
  async updateSponsor(id, sponsorData, token) {
    try {
      const response = await fetch(`${API_URL}/sponsors/${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(sponsorData)
      });
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error updating sponsor:', error);
      throw error;
    }
  },

  // Eliminar patrocinador (admin)
  async deleteSponsor(id, token) {
    try {
      const response = await fetch(`${API_URL}/sponsors/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      
      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error deleting sponsor:', error);
      throw error;
    }
  }
};