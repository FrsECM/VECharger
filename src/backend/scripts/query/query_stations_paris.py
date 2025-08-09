import typer
import requests
import math
from pydantic import BaseModel
from typing import List

class Coordinate(BaseModel):
    lng: float
    lat: float

class CoordinatesQuery(BaseModel):
    coordinates: List[Coordinate]

def main(
    latitude: float = typer.Option(48.8566, help="Latitude de la position centrale"),
    longitude: float = typer.Option(2.3522, help="Longitude de la position centrale"),
    radius_km: float = typer.Option(20, help="Rayon en kilomètres autour de la position centrale")
):
    # Nombre de points pour approximer le cercle
    num_points = 36

    # Calcul des coordonnées du polygone
    coordinates = []
    for i in range(num_points):
        angle = 2 * math.pi * i / num_points
        lat = latitude + (radius_km / 111) * math.cos(angle)
        lon = longitude + (radius_km / (111 * math.cos(math.radians(latitude)))) * math.sin(angle)
        coordinates.append(Coordinate(lng=lon, lat=lat))

    # URL de l'API
    url = "http://localhost:8000/api/charging-stations/"

    # Envoi de la requête POST
    response = requests.post(url, json=CoordinatesQuery(coordinates=coordinates).model_dump())

    # Affichage des résultats
    if response.status_code == 200:
        stations = response.json().get("stations", [])
        for station in stations:
            print('--- Station Information ---')
            print(f"ID: {station['id']}")
            print(f"Station: {station['name']}, Adresse: {station['address']}")
            print(f"Puissance: {station['power']} kW")
            print(f"Latitude: {station['latitude']}, Longitude: {station['longitude']}")
        print(f"Total stations found: {len(stations)}")
    else:
        print(f"Erreur: {response.status_code}, {response.text}")

if __name__ == "__main__":
    typer.run(main)