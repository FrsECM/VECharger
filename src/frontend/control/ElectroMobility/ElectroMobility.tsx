import L from "leaflet";
import { createRoot } from "react-dom/client";
import "./ElectroMobility.css";
import { v4 as uuid4 } from "uuid";
import React from "react";
import ElectricCarIcon from "@mui/icons-material/ElectricCar";
import Slider from "@mui/material/Slider";
import CloseIcon from "@mui/icons-material/Close";
import {rteDistance,rteNumEdges,borneMinPower,localDistance} from "../../components/InteractiveMap.tsx"; // Importing for types
import { useLiveSignal } from "@preact/signals-react/utils";
// Controleur pour les bornes électriques...




const ElectroMobilityWidget = () => {
    // Create local values from signals
    const distance = useLiveSignal(rteDistance);
    const numEdges = useLiveSignal(rteNumEdges);
    const minPower = useLiveSignal(borneMinPower);
    const ldistance = useLiveSignal(localDistance);
    const [showDetails, setShowDetails] = React.useState(false);

    const toggleDetails = () => {
        setShowDetails(!showDetails);
    };

    return (
        <div
            className={`electromobility-icon-container ${showDetails ? "expanded" : "collapsed"}`}
            onClick={() => {
                if (!showDetails) toggleDetails();
            }}
        >
            <ElectricCarIcon className="electromobility-icon" />
            {showDetails && (
                <div className="electromobility-form">
                    <div className="electromobility-banner">Recherche autour de la route</div>
                    <CloseIcon
                        className="electromobility-close-icon"
                        onClick={(e) => {
                            e.stopPropagation();
                            toggleDetails();
                        }}
                    />
                    <div className="electromobility-sliders-container">
                        <div className="electromobility-slider">
                            <label htmlFor="electromobility-distance-slider">Distance (km): {distance}</label>
                            <Slider
                                id="electromobility-distance-slider"
                                name="electromobility-distance"
                                value={distance}
                                onChange={(e,value) => {
                                    rteDistance.value = value as number;
                                }}
                                min={1}
                                max={50}
                                step={1}
                                classes={{
                                    thumb: "electromobility-slider-thumb",
                                    track: "electromobility-slider-track",
                                    rail: "electromobility-slider-rail",
                                }}
                            />
                        </div>
                        <div className="electromobility-slider">
                            <label htmlFor="electromobility-num-edges">Precision: {numEdges}</label>
                            <Slider
                                id="electromobility-num-edges"
                                name="electromobility-edge"
                                value={numEdges}
                                onChange={(e,value) => { 
                                    rteNumEdges.value = value as number;
                                }}
                                min={1}
                                max={128}
                                step={2}
                                classes={{
                                    thumb: "electromobility-slider-thumb",
                                    track: "electromobility-slider-track",
                                    rail: "electromobility-slider-rail",
                                }}
                            />
                        </div>
                    </div>
                    <div className="electromobility-banner">Paramètres Locaux</div>
                    <div className="electromobility-local-container">
                        <div className="electromobility-local">
                            <label htmlFor="electromobility-power">Puissance Min (kW): {minPower || "N/A"}</label>
                            <input
                                type="number"
                                className="electromobility-power-input"
                                id="electromobility-power"
                                name="electromobility-power"
                                value={minPower}
                                onChange={(e) => {
                                    const power = e.target.value ? parseInt(e.target.value, 10) : 22;
                                    borneMinPower.value = power;

                                }}
                                placeholder="Puissance (kW)"
                            />
                        </div>
                        <div className="electromobility-slider">
                            <label htmlFor="electromobility-num-edges">Local Distance: {ldistance}</label>
                            <Slider
                                id="electromobility-num-edges"
                                name="electromobility-edge"
                                value={ldistance}
                                onChange={(e,value) => { 
                                    localDistance.value = value as number;
                                }}
                                min={0.2}
                                max={5}
                                step={0.1}
                                classes={{
                                    thumb: "electromobility-slider-thumb",
                                    track: "electromobility-slider-track",
                                    rail: "electromobility-slider-rail",
                                }}
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

// Création du contrôle Leaflet pour les bornes électriques

export const ElectroMobilityControl = L.Control.extend({
    options: {
        position: "topleft",
    },
    initialize: function (options) {
        L.setOptions(this, options);
        this._uid = uuid4();
    },

    onAdd: function (map) {
        this._map = map;
        var container = L.DomUtil.create("div", "leaflet-bornes-elec-control");
        L.DomEvent.disableClickPropagation(container).disableScrollPropagation(container);
        container.setAttribute("id", this._uid);
        this._reactRoot = createRoot(container);

        this._reactRoot.render(
            <ElectroMobilityWidget />
        );

        return container;
    },
    onRemove: function (map) {
        if (this._reactRoot) {
            setTimeout(() => {
                this._reactRoot.unmount();
            }, 0);
        }
    },
});