import L from "leaflet";
import React from "react";
import { createRoot } from "react-dom/client";
import "./Update.css";
import {v4 as uuid4} from "uuid";
import UpdateIcon from "@mui/icons-material/Update";
import {updatePending} from "../../components/InteractiveMap.tsx"; // Importing for types

/**
 * HotelWidget is a React component that provides a UI for configuring hotel-related settings.
 * It includes sliders for adjusting distance and number of edges, and displays the current values.
 * The component can be expanded or collapsed to show or hide the settings.
 */


export const UpdateControl = L.Control.extend({
    options: {
        position: "topleft",
    },

    initialize: function (options) {
        L.setOptions(this, options);
        this._uid = uuid4();
        this.onClick = (options?.onClick) || null;
    },
    onAdd: function (map) {
        this._map = map;
        var container = L.DomUtil.create("div", "leaflet-hotel-control");
        L.DomEvent.disableClickPropagation(container).disableScrollPropagation(container);
        container.setAttribute("id", this._uid);
        this._reactRoot = createRoot(container);

        this._reactRoot.render(
            <>
            <div
                className='update-icon-container'
                onClick={()=>updatePending.value = true}
            >
                <UpdateIcon className="update-icon" />
            </div>
            </>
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


