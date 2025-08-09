// Service pour communiquer avec l'API OpenChargeMap via le proxy Django

const API_BASE_URL = 'http://localhost:8000/api';

export interface ChargingStationParams {
  countrycode?: string;
  maxresults?: number;
  latitude?: number;
  longitude?: number;
  distance?: number;
  distanceunit?: 'KM' | 'Miles';
  operatorid?: number;
  connectiontypeid?: number;
  levelid?: number;
  minpowerkw?: number;
  includecomments?: boolean;
  modifiedsince?: string;
  // Bounding box parameters
  boundingbox?: string; // Format: (latitude,longitude,latitude,longitude)
}

export class OpenChargeMapService {
  /**
   * Récupère la liste des stations de recharge via le proxy Django
   */
  static async getChargingStations(params: ChargingStationParams = {}): Promise<any[]> {
    try {
      const searchParams = new URLSearchParams();
      
      // Paramètres par défaut
      searchParams.set('countrycode', params.countrycode || 'FR');
      searchParams.set('maxresults', String(params.maxresults || 500));
      searchParams.set('compact', 'true');
      searchParams.set('verbose', 'false');
      
      // Ajouter les paramètres optionnels
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          searchParams.set(key, String(value));
        }
      });
      
      const response = await fetch(`${API_BASE_URL}/openchargemap/?${searchParams.toString()}`);
      
      if (!response.ok) {
        throw new Error(`Erreur API: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      
      // Vérifier s'il y a une erreur dans la réponse
      if (data.error) {
        throw new Error(data.message || data.error);
      }
      
      return data;
    } catch (error) {
      console.error('Erreur lors de la récupération des stations:', error);
      throw error;
    }
  }

  /**
   * Récupère les détails d'une station spécifique
   */
  static async getStationDetails(stationId: number): Promise<any> {
    try {
      const response = await fetch(`${API_BASE_URL}/openchargemap/${stationId}/`);
      
      if (!response.ok) {
        throw new Error(`Erreur API: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.message || data.error);
      }
      
      return data;
    } catch (error) {
      console.error('Erreur lors de la récupération des détails de la station:', error);
      throw error;
    }
  }

  /**
   * Recherche des stations dans un rayon autour d'une position
   */
  static async getNearbyStations(
    latitude: number, 
    longitude: number, 
    distance: number = 25,
    maxResults: number = 100
  ): Promise<any[]> {
    return this.getChargingStations({
      latitude,
      longitude,
      distance,
      distanceunit: 'KM',
      maxresults: maxResults
    });
  }

  /**
   * Recherche des stations dans une bounding box
   */
  static async getStationsInBoundingBox(
    southWest: { lat: number; lng: number },
    northEast: { lat: number; lng: number },
    maxResults: number = 500
  ): Promise<any[]> {
    // Format de la bounding box pour OpenChargeMap: (lat1,lng1,lat2,lng2)
    const boundingbox = `(${southWest.lat},${southWest.lng},${northEast.lat},${northEast.lng})`;

    return this.getChargingStations({
      boundingbox,
      maxresults: maxResults
    });
  }
}
