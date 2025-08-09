import React from "react";
import { MapContainer, TileLayer, useMap} from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import './InteractiveMap.css';
import {Services} from 'geoportal-extensions-leaflet';
import {UpdateControl} from "../control/Update/Update.tsx";
import {ElectroMobilityControl} from "../control/ElectroMobility/ElectroMobility.tsx";"../control/BorneElec/BorneElec.jsx";
import GeometryUtils from '../utils/geometry.tsx';
import { get_charging_stations } from "../api/charging_station.tsx";
import * as Icons from "../Icons.tsx";
import {signal,useSignalEffect,untracked} from "@preact/signals-react"
import ReactDOM from "react-dom/client";

// On utilise l'extension Geoservice pour Leaflet : 
// https://geoservices.ign.fr/documentation/services/utilisation-web/extension-pour-leaflet
Services.getConfig({
    apiKey: "cartes",
    onSuccess: () => {
        console.log("Geoportal services configured successfully");
    },
    onabort: () => {
        console.error("Failed to configure Geoportal services");
    }
});

const route = signal<L.LatLng[]>([]); // Using signal for reactivity
export const updatePending = signal<boolean>(false); // Signal to track if an update is pending
export const rteDistance = signal<number>(10); // Distance arround the route
export const rteNumEdges = signal<number>(64); // Number of edges for the polygon
export const borneMinPower = signal<number>(22); // Minimum power for borne search
export const localDistance = signal<number>(1); // Local distance for assets search...

const ItineraryComponent = () => {
    const map = useMap();
    // Initialize controls
    var routeCtrl:L.Control | null = null; // Initialize route control variable
    var borneElecCtrl:L.Control | null = null; // Initialize borne elec control variable
    var updateCtrl:L.Control | null = null; // Initialize update control variable
    const _currentSearchAreaRef = React.useRef<L.Polygon<L.LatLng> | null>(null); // Variable to hold the current search area polygon
    const _currentBorneElecRef = React.useRef<L.LayerGroup | null>(null); // Variable to hold the current borne elec data

    /* ********************************************************************************************
     *                      Route / Itineraire Management
     * ********************************************************************************************
     * ********************************************************************************************/

    function routeChanged(route_value) {
        console.log("Route changed:", route_value);
        const layers = routeCtrl?._geojsonSections?._layers || [];
        // Add Event to handle click on return
        // If the route exists, we listen to the click that could remove it.
        // When it happens, we set the route value to an empty array to remove the search area.
        const paneID = `GProuteResultsNew-${routeCtrl?._uid}`;
        const routeResultsLayer = document.querySelector(`#${paneID}`);
        if (routeResultsLayer) {
            routeResultsLayer.addEventListener('click', (event) => {
                // The route have been deleted...
                console.log('Route have been removed...', event);
                route.value = []; // Clear the route
                // Handle the click event here
            });
        } 
        else {
            console.warn(`${paneID} pane not found`);
        }
        // Here you can handle the route change, e.g., update the map or fetch new data
        var all_latlngs:L.LatLng[] = [];

        const num_layers = Object.keys(layers).length;
        for (var layer_id in layers) {
            var layer = layers[layer_id];
            if (layer instanceof L.Polyline) {
                // Get the latlngs of the polyline
                let latlngs = layer.getLatLngs();
                if (parseInt(layer_id) !== num_layers - 1) {
                    // Remove the last point for each layer except the last one
                    latlngs = latlngs.slice(0, -1);
                }
                all_latlngs = all_latlngs.concat(latlngs as L.LatLng[]);
            }
        }
        // Log all coordinates
        route.value = all_latlngs; // Update the route with all coordinates
        console.log("Waypoints updated:", route.value.length);
    }

    /* ********************************************************************************************
     *                      SEARCH AREA MANAGEMENT
     * ********************************************************************************************
     * Update the search area polygon based on the current route and borne data
     * This function is called whenever the route or borne data changes.
     * It will remove the previous search area and display a new one based on the current route
     * ********************************************************************************************/

    function removeSearchArea() {
        // Remove the search area polygon if it exists
        if (_currentSearchAreaRef.current) {
            map.removeLayer(_currentSearchAreaRef.current);
            _currentSearchAreaRef.current = null;
        }
    }

    function displaySearchArea(route, borneDistance: number, borneNumEdges: number) {
        // Displays the search area polygon based on the route and distance
        removeSearchArea();
        const poly = GeometryUtils.PolygonFromRoute  (route, borneDistance, borneNumEdges);
        _currentSearchAreaRef.current = L.polygon(poly, {
            color: 'transparent', // Make edge transparent
            fillColor: 'blue',    // Fill with blue
            fillOpacity: 0.1      // Set alpha for fill
        }).addTo(map);
        map.fitBounds(_currentSearchAreaRef.current.getBounds());
    }

    /* ********************************************************************************************
     *                      Bornes Electriques Management
     * ********************************************************************************************
     * ********************************************************************************************/

    function removeBorneElec() {
        if (_currentBorneElecRef.current) {
            map.removeLayer(_currentBorneElecRef.current);
            _currentBorneElecRef.current = null;
        }
    }
    function displayBorneElec() {
        // Will gather the bornes in the search area and display them on the map
        if (_currentSearchAreaRef?.current) {
            removeBorneElec();
            let searcharea = _currentSearchAreaRef.current;
            get_charging_stations(searcharea.getLatLngs() as L.LatLng[])
                .then(charging_stations => {
                    console.log("Charging stations found:", charging_stations.length);
                    // Here you can add the logic to display the charging stations on the map
                    // For example, you could create markers for each station and add them to the map

                    const markers = charging_stations
                        .filter(station => station.power >= borneMinPower.value) // Filter stations based on min_power
                        .map(station => {
                        const popupContent = document.createElement('div');
                        // Render a React component into the popup using ReactDOM
                        const PopupContent = () => (
                            <div>
                                <h3>{station.name}</h3>
                                <p>{station.address}</p>
                                <p>Power: {station.power} kW</p>
                                <p>{station.tarification}</p>
                            </div>
                        );
                        const root = ReactDOM.createRoot(popupContent);
                        root.render(<PopupContent />);
                        const marker = L.marker([station.latitude, station.longitude],
                            {
                                icon: station.power < 25 ? Icons.BlueIcon : station.power < 150 ? Icons.RedIcon : Icons.PurpleIcon,
                            }
                            )
                        marker.bindPopup(popupContent);
                        return marker;                    
                    });
                    // Create a layer group to hold the markers
                    _currentBorneElecRef.current = L.layerGroup(markers).addTo(map);
                    console.log("Markers added to the map");

                })
                .catch(error => {
                    console.error("Error fetching charging stations:", error);
                });

        }
    }

    /* ********************************************************************************************
     *                      React Effects Hooks
     * ********************************************************************************************
     * ********************************************************************************************/

    useSignalEffect(() => {
        // Route Change 
        // rteDistance or rteNumEdges changed
        if (route.value.length==0) {
            // No longer route displayed we remove the search Area
            removeSearchArea();
            removeBorneElec();
            console.log("No route to display, search area removed");
        } else 
        {
            // If route is not empty, we display the search area
            displaySearchArea(route.value, rteDistance.value, rteNumEdges.value);
            console.log("Search area updated with route data");
        } 
    });

    useSignalEffect(() => {
        // UpdatePending Change
        // Display Bornes in the search area
        // API call to get the borne -> on_demand modification...
        if (updatePending.value) {
            // If update is pending, we display Borne Elec...
            displayBorneElec();
            updatePending.value = false; // Reset the update pending state  
            console.log("Search area displayed with route and borne data")
        }
    });

    // We add an effect to add contraol after the map is ready
    React.useEffect(() => {
        // We Initialize the route control...
        routeCtrl = L.geoportalControl.Route({
            routeOptions: {
                onSuccess: routeChanged
            },
        });
        map.addControl(routeCtrl);
        
        borneElecCtrl = new ElectroMobilityControl();
        map.addControl(borneElecCtrl);

        updateCtrl = new UpdateControl();
        map.addControl(updateCtrl);

        return () => {
            map.removeControl(routeCtrl);
            map.removeControl(borneElecCtrl);
            map.removeControl(updateCtrl);
        };
    }, [map]);

    return null; // This component does not render anything directly
};



class InteractiveMap extends React.Component {
    constructor(center=[48.8588443, 2.2943506], zoom=13, props) {
        super(props);
        this.state = {
            center: center,
            zoom: zoom
        };
    }

    render() {
        return (
            <>
                <MapContainer
                    className="map-control"
                    center={[48.8588443, 2.2943506]} // Paris
                    zoom={13}
                >
                    <TileLayer
                            url="https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png"
                            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                        />
                    <ItineraryComponent />
                </MapContainer>
            </>
        );
    }
}

export default InteractiveMap;