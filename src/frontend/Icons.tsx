import L from 'leaflet';
import evSmall from './assets/ev_white_small.svg';
import evBig from './assets/ev_white_big.svg';
import "./Icons.css";

export const BlueIcon = L.icon({
    iconUrl: evSmall,
    iconSize: [16, 16], // size of the icon
    className: 'borne-blue-icon',
    
});

export const PurpleIcon = L.icon({
    iconUrl: evBig,
    iconSize: [24, 24],
    className: 'borne-purple-icon',
    
});

export const RedIcon = L.icon({
    iconUrl: evBig,
    iconSize: [20, 20],
    className: 'borne-red-icon',
});
