// src/ChargerMap.tsx
import React, { useEffect, useState, useCallback, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import 'react-leaflet-cluster/dist/assets/MarkerCluster.css'
import 'react-leaflet-cluster/dist/assets/MarkerCluster.Default.css'
import MarkerClusterGroup from "react-leaflet-cluster";
import { OpenChargeMapService, ChargingStationParams } from "../api/openchargemap.tsx";
import L from 'leaflet'
import * as Icons from "../Icons.tsx";

// Configure default marker icons
delete (L.Icon.Default as any).prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

// Interface pour typer les stations
interface ChargingStation {
  ID: number;
  AddressInfo?: {
    Latitude?: number;
    Longitude?: number;
    Title?: string;
    AddressLine1?: string;
    RelatedURL?: string;
  };
  UsageType?: {
    Title?: string;
  };
  Connections?: Array<{
    ConnectionType?: {
      Title?: string;
    };
    Quantity?: number;
    PowerKW?: number;
  }>;
}

// Composant simple pour gérer les événements de la carte
function MapEventHandler({ 
  onBoundsChange, 
  onZoomChange 
}: { 
  onBoundsChange: (bounds: L.LatLngBounds) => void;
  onZoomChange: (zoom: number) => void;
}) {
  const map = useMapEvents({
    moveend: () => {
      onBoundsChange(map.getBounds());
    },
    zoomend: () => {
      onBoundsChange(map.getBounds());
      onZoomChange(map.getZoom());
    },
  });

  return null;
}

// Fonction pour déterminer l'icône à utiliser basée sur la puissance
function getIconForPower(power: number): L.Icon {
  if (power < 25) {
    return Icons.BlueIcon;
  } else if (power < 150) {
    return Icons.RedIcon;
  } else {
    return Icons.PurpleIcon;
  }
}

// Fonction pour extraire la puissance maximale des connexions
function getMaxPowerFromConnections(connections?: Array<{PowerKW?: number}>): number {
  if (!connections || connections.length === 0) {
    return 0;
  }
  
  const powers = connections
    .map(c => c.PowerKW || 0)
    .filter(power => power > 0);
    
  return powers.length > 0 ? Math.max(...powers) : 22; // Valeur par défaut de 22kW
}

// Fonction pour créer un marqueur individuel
function createMarker(poi: ChargingStation, index: number): React.ReactElement | null {
  const lat = poi.AddressInfo?.Latitude;
  const lon = poi.AddressInfo?.Longitude;
  if (!lat || !lon) return null;
  
  const title = poi.AddressInfo?.Title || "Borne";
  const addr = poi.AddressInfo?.AddressLine1 || "";
  const usage = poi.UsageType?.Title || "";
  const connections = poi.Connections?.map(c => 
    `${c.ConnectionType?.Title || ""} (${c.Quantity || 1})${c.PowerKW ? ` - ${c.PowerKW}kW` : ""}`
  ).join(", ");

  // Déterminer l'icône basée sur la puissance maximale
  const maxPower = getMaxPowerFromConnections(poi.Connections);
  const icon = getIconForPower(maxPower);

  return (
    <Marker key={`${poi.ID}-${index}`} position={[lat, lon]} icon={icon}>
      <Popup>
        <strong>{title}</strong><br/>
        {addr}<br/>
        {usage && <em>{usage}</em>}<br/>
        {maxPower > 0 && (
          <div>
            <strong>Puissance max:</strong> {maxPower} kW<br/>
          </div>
        )}
        {connections && (
          <div>
            <strong>Connexions:</strong><br/>
            {connections}
          </div>
        )}
        <div style={{marginTop: 8}}>
          <a 
            href={poi.AddressInfo?.RelatedURL || "#"} 
            target="_blank" 
            rel="noreferrer"
          >
            Détails
          </a>
        </div>
      </Popup>
    </Marker>
  );
}

export default function ChargerMap() {
  const [stations, setStations] = useState<ChargingStation[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [currentZoom, setCurrentZoom] = useState<number>(6);
  const timeoutRef = useRef<number | null>(null);
  const isInitialLoadRef = useRef<boolean>(true);

  // Seuil de zoom pour désactiver le clustering
  const ZOOM_THRESHOLD = 12;

  // Fonction simple pour récupérer les stations
  const fetchStations = useCallback(async (bounds?: L.LatLngBounds) => {
    // Ne pas montrer le loading après le chargement initial pour éviter les re-renders
    if (isInitialLoadRef.current) {
      setLoading(true);
    }
    
    try {
      let data;
      
      if (bounds) {
        const southWest = bounds.getSouthWest();
        const northEast = bounds.getNorthEast();
        data = await OpenChargeMapService.getStationsInBoundingBox(
          { lat: southWest.lat, lng: southWest.lng },
          { lat: northEast.lat, lng: northEast.lng },
          500
        );
      } else {
        data = await OpenChargeMapService.getChargingStations({
          countrycode: "FR",
          maxresults: 500,
        });
      }
      
      // Déduplication simple
      const uniqueStations = data.filter((station, index, self) => 
        index === self.findIndex(s => 
          s.ID === station.ID && 
          s.AddressInfo?.Latitude === station.AddressInfo?.Latitude &&
          s.AddressInfo?.Longitude === station.AddressInfo?.Longitude
        )
      );
      
      setStations(uniqueStations);
      setError(null);
    } catch (err: any) {
      setError(err.message || "Erreur lors du chargement des stations");
    } finally {
      if (isInitialLoadRef.current) {
        setLoading(false);
        isInitialLoadRef.current = false;
      }
    }
  }, []);

  // Gestionnaire simple avec debounce
  const handleBoundsChange = useCallback((bounds: L.LatLngBounds) => {
    // Ignorer pendant le chargement initial
    if (isInitialLoadRef.current) {
      return;
    }

    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    timeoutRef.current = setTimeout(() => {
      fetchStations(bounds);
    }, 1000); // Debounce de 1 seconde
  }, [fetchStations]);

  // Gestionnaire pour les changements de zoom
  const handleZoomChange = useCallback((zoom: number) => {
    setCurrentZoom(zoom);
  }, []);

  // Chargement initial simplifié
  useEffect(() => {
    fetchStations();
    
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, [fetchStations]);

  if (loading && stations.length === 0) return <p>Chargement des bornes…</p>;
  if (error && stations.length === 0) return <p>Erreur : {error}</p>;

  // Centre la carte approximativement sur la France métropolitaine
  const center: [number, number] = [46.6, 2.4];
  const zoom = 6;

  return (
    <MapContainer center={center} zoom={zoom} style={{ height: "80vh", width: "100%" }}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      
      <MapEventHandler 
        onBoundsChange={handleBoundsChange} 
        onZoomChange={handleZoomChange} 
      />

      {/* Rendu conditionnel : clustering ou marqueurs directs selon le niveau de zoom */}
      {currentZoom < ZOOM_THRESHOLD ? (
        <MarkerClusterGroup>
          {stations.map((poi, index) => createMarker(poi, index))}
        </MarkerClusterGroup>
      ) : (
        <>
          {stations.map((poi, index) => createMarker(poi, index))}
        </>
      )}
    </MapContainer>
  );
}
