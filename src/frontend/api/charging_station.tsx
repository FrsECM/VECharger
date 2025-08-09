import L from 'leaflet';
import { apiCall } from './base';



export type ChargingStationQuery = {
    coordinates: L.LatLng[];
};

export type ChargingStationResponse = {
    stations: ChargingStation[];
};

export type ChargingStation = {
    id:string,
    name: string;
    address: string;
    tarification: string;
    power: number;
    latitude: number;
    longitude: number;
}



export async function get_charging_stations(coordinates:L.LatLng[]):Promise<ChargingStation[]>{
    // This function would typically make an API call to fetch charging stations
    // based on the provided coordinates. For now, we return an empty array.

    const route = 'api/charging-stations/';
    const content: ChargingStationQuery = { coordinates:coordinates.flat()};
    try {
        const response: ChargingStationResponse = await apiCall(route, content);
        return response.stations;
    } catch (error) {
        console.error("Error fetching charging stations:", error);
        return [];
    }
}
