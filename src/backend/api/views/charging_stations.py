from django.shortcuts import render
from django.http import JsonResponse
from django.contrib.gis.geos import Polygon,LinearRing
from ..models.chargingstation import ChargingStationModel
from pydantic import BaseModel, ValidationError
from typing import List
from django.views.decorators.csrf import csrf_exempt
import json
from django.core.handlers.wsgi import WSGIRequest

class Coordinate(BaseModel):
    lng: float
    lat: float

class CoordinatesQuery(BaseModel):
    coordinates: List[Coordinate]

class ChargingStation(BaseModel):
    id: str
    name: str
    address: str
    power: float
    tarification: str = None
    latitude: float
    longitude: float
    

class ChargingStationResponse(BaseModel):
    stations: List[ChargingStation]


@csrf_exempt
# Create your views here.
def get_charging_stations(request:WSGIRequest):
    try:
        if request.method != 'POST':
            return JsonResponse({'error': 'Seules les requêtes POST sont autorisées.'}, status=405)

        # Valider les coordonnées avec Pydantic
        try:
            body = json.loads(request.body)
            query_data = CoordinatesQuery(**body)
        except (ValidationError, json.JSONDecodeError) as e:
            return JsonResponse({'error': str(e)}, status=400)

        # Convertir les coordonnées en objet Polygon
        if query_data.coordinates[-1] != query_data.coordinates[0]:
            query_data.coordinates.append(query_data.coordinates[0])

        # Create a shell where to query the data...
        shell = LinearRing(
            [(coord.lng, coord.lat) for coord in query_data.coordinates]
        )
        polygon = Polygon(shell)

        # Filtrer les stations de recharge dans le polygone
        stations = ChargingStationModel.objects.filter(coordonnees__within=polygon)

        # Retourner les données des stations
        response = ChargingStationResponse(stations=[
                ChargingStation(
                    id=station.id_station,
                    name=station.nom_station,
                    address=station.adresse_station,
                    power=station.puissance_nominale,
                    latitude=station.latitude,
                    longitude=station.longitude,
                    tarification=station.tarification
                )
                for station in stations
            ]
        )
        return JsonResponse(response.model_dump(), status=200)
    
    except Exception as e:
        return JsonResponse({'error': str(e)}, status=500)
