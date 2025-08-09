// Copyright 2001, softSurfer (www.softsurfer.com)
// This code may be freely used and modified for any purpose
// providing that this copyright notice is included with it.
// SoftSurfer makes no warranty for this code, and cannot be held
// liable for any real or imagined damage resulting from its use.
// Users of this code must verify correctness for their application.
// http://softsurfer.com/Archive/algorithm_0203/algorithm_0203.htm
// Assume that a class is already given for the object:
//    Point with coordinates {float x, y;}
//===================================================================

// isLeft(): tests if a point is Left|On|Right of an infinite line.
//    Input:  three points P0, P1, and P2
//    Return: >0 for P2 left of the line through P0 and P1
//            =0 for P2 on the line
//            <0 for P2 right of the line
import L from 'leaflet';
import * as turf from '@turf/turf';
import { Feature, FeatureCollection, Point,Polygon } from 'geojson';

class Point2D implements Point {
    type: "Point";
    coordinates: [number, number];

    constructor(lat: number, lng: number) {
        this.type = "Point";
        this.coordinates = [lng, lat];
    }

    static fromLatLng(latlng:L.LatLng) {
        return new Point2D(latlng.lat, latlng.lng);
    }
    lat(){
        // Return latitude
        return this.coordinates[1];
    }
    lng(){
        // Return longitude
        return this.coordinates[0];
    }
    moveDirection(distance_km: number, direction: Vector2D): Point2D {
        // Move the point in the direction of the vector by a distance in km
        var unit = direction.unit(); // Ensure the direction is a unit vector
        const distance_lat = distance_km / 111.320; // 1 degree latitude ~ 111.32 km
        const newLat = this.lat() + distance_lat * unit.x; // Adjust latitude
        const newLng = this.lng() + (distance_km / (111.320 * Math.cos(this.lat() * Math.PI / 180))) * unit.y; // Adjust longitude
        return new Point2D(newLat, newLng);
    }
    distanceTo(other: Point2D): number {
        // Calculate the distance to another Point2D using the Haversine formula
        const R = 6371; // Radius of the Earth in km
        const dLat = (other.lat() - this.lat()) * Math.PI / 180;
        const dLng = (other.lng() - this.lng()) * Math.PI / 180;
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                  Math.cos(this.lat() * Math.PI / 180) * Math.cos(other.lat() * Math.PI / 180) *
                  Math.sin(dLng / 2) * Math.sin(dLng / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c; // Distance in km
    }
    circleAround(distance_km: number, numberOfPoints: number, close: boolean = true): Feature<Polygon> {
        // Create a circle around the point with a given distance and number of points
        const points: Point2D[] = [];
        const angleStep = (2 * Math.PI) / numberOfPoints;
        for (let i = 0; i < numberOfPoints; i++) {
            const angle = i * angleStep;
            const newLat = this.lat() + (distance_km / 111.320) * Math.cos(angle); // 1 degree latitude ~ 111.32 km
            const newLng = this.lng() + (distance_km / (111.320 * Math.cos(this.lat() * Math.PI / 180))) * Math.sin(angle); // Adjust for longitude
            points.push(new Point2D(newLat, newLng));
        }
        if (close) {
            points.push(points[0]); // Close the circle
        }
        return turf.polygon([points.map(point => [point.coordinates[0], point.coordinates[1]])]); // Convert to GeoJSON Polygon
    }
}

class Vector2D {
    x: number;
    y: number;

    constructor(x: number, y: number) {
        this.x = x;
        this.y = y;
    }
    static from_points(p1: Point2D, p2: Point2D): Vector2D {
        // Create a vector from two points
        return new Vector2D(p2.lat() - p1.lat(), p2.lng() - p1.lng());
    }
    norm(): number {
        // Calculate the length of the vector
        return Math.sqrt(this.x * this.x + this.y * this.y);
    }
    unit(): Vector2D {
        // Return a unit vector in the same direction
        const len = this.norm();
        return new Vector2D(this.x / len, this.y / len);
    }
    normal(): Vector2D {
        // Return a vector that is perpendicular to this one
        return new Vector2D(-this.y, this.x).unit();
    }
}

class Tube {
    start: Point2D;
    end: Point2D;
    distance_km: number;

    constructor(start: Point2D, end: Point2D,distance_km: number) {
        this.start = start;
        this.end = end;
        this.distance_km = distance_km;
    }

    _start_half_circle(): Point2D[] {
        // Returns the polygon starting at start + distance_km in the oposite direction from end
        const direction = Vector2D.from_points(this.start,this.end).unit();
        const points: Point2D[] = [];
        const angleStep = Math.PI / 4; // Divide the semicircle into 5 points (4 intervals)
        // Generate points in a semicircle around the start point
        for (let i = 0; i <= 4; i++) {
            const angle = Math.PI / 2 + i * angleStep; // Start at -90 degrees and increment
            const offset = new Vector2D(
                direction.x * Math.cos(angle) - direction.y * Math.sin(angle),
                direction.x * Math.sin(angle) + direction.y * Math.cos(angle)
            ).unit();
            points.push(this.start.moveDirection(this.distance_km, offset));
        }

        return points;
    }
    _end_half_circle(): Point2D[] {
        // Returns the polygon starting at end + distance_km in the oposite direction from start
        const direction = Vector2D.from_points(this.start,this.end).unit();
        const points: Point2D[] = [];
        const angleStep = Math.PI / 4; // Divide the semicircle into 5 points (4 intervals)
        // Generate points in a semicircle around the end point
        for (let i = 0; i <= 4; i++) {
            const angle = -Math.PI / 2 + i * angleStep; // Start at 90 degrees and increment
            const offset = new Vector2D(
                direction.x * Math.cos(angle) - direction.y * Math.sin(angle),
                direction.x * Math.sin(angle) + direction.y * Math.cos(angle)
            ).unit();
            points.push(this.end.moveDirection(this.distance_km, offset));
        }
        return points;
    }
    points(): Point2D[] {
        // returns _start_half_circle() + _end_half_circle()
        const startPoints = this._start_half_circle();
        const endPoints = this._end_half_circle();
        // Combine the two halves and ensure the first and last points are equivalent to close the polygon
        if (startPoints.length === 0 || endPoints.length === 0) {
            throw new Error("Impossible de calculer le polygone");
        }
        return startPoints.concat(endPoints);
    }
    polygon(): Feature<Polygon> {
        // Returns a GeoJSON Polygon feature representing the tube
        const points = this.points();
        points.push(points[0]); // Ensure the first and last points are equivalent to close the polygon
        return turf.polygon([points.map(point => [point.lng(), point.lat()])]); // Convert to GeoJSON Polygon
    }
}

function PolygonFromRoute(route_latlngs: L.LatLng[], distance_km: number,num_edges:number=16) {
    const segmentLength = Math.floor(route_latlngs.length / num_edges);
    const tubes: Tube[] = [];

    for (let i = 0; i < num_edges; i++) {
        const startIdx = i * segmentLength;
        const endIdx = Math.min((i + 1) * segmentLength, route_latlngs.length - 1);

        const tube = new Tube(
            Point2D.fromLatLng(route_latlngs[startIdx]),
            Point2D.fromLatLng(route_latlngs[endIdx]),
            distance_km
        );
        tubes.push(tube);
    }
    let unionPolygon: Feature<Polygon> | null = null;
    // Calculate the union of all tube polygons
    unionPolygon = tubes[0].polygon();

    for (let i = 1; i < tubes.length; i++) {
        const tube = tubes[i];
        const currentPolygon = tube.polygon();
        // Calculate the union with the previous polygon
        const unionResult = turf.union(turf.featureCollection([unionPolygon,currentPolygon]));
        if (unionResult) {
            unionPolygon = unionResult as Feature<Polygon>;
        } else {
            throw new Error("Union resulted in a null geometry");
        }
    }
    const coords = unionPolygon.geometry.coordinates[0];
    return coords.map(coord => new L.LatLng(coord[1], coord[0])); // Convert to L.LatLng
}




export default {PolygonFromRoute};