import json
import typer
import django
from django.db import transaction
import os
import re
import sys
sys.path.append('/Users/fponchon/code/react/vecharger/src/backend')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'vecharger.settings')  # Remplacez 'vecharger.settings' par le chemin de vos paramètres
django.setup()
from django.contrib.gis.geos import Point
from utils.converters import (
    string_as_bool,
    coordinates_to_id
)
from tqdm.auto import tqdm
from api.models.chargingstation import ChargingStationModel  # Remplacez `your_app` par le nom de votre application Django

app = typer.Typer(pretty_exceptions_enable=False)

@app.command()
def insert_charging_stations(
    file_path: str=typer.Option(
        help="Chemin vers le fichier GeoJSON contenant les données des stations de recharge")
    ):
    """
    Remplit la base de données Django avec les données du fichier GeoJSON.
    :param file_path: Chemin vers le fichier GeoJSON.
    """
    try:
        # Charger le fichier GeoJSON
        with open(file_path, 'r', encoding='utf-8') as f:
            data = json.load(f)

        # Vérifier que le fichier contient des données
        features = data.get("features", [])
        if not features:
            typer.echo("Aucune donnée trouvée dans le fichier GeoJSON.")
            return
        
        previous_id_station = None

        # Insérer les données dans la base de données
        for feature in tqdm(features):
            # On extrait les propriétés et la géométrie
            properties = feature.get("properties", {})
            coordinates = feature.get("geometry", {}).get("coordinates", [])            
            id_station = coordinates_to_id(coordinates)
            # We only keep one station per geographical point
            # The number of pdc will take in account when there is multiple pdc...
            if id_station == previous_id_station:
                continue
            else:
                previous_id_station = id_station

            station = ChargingStationModel(
                id_station=id_station,
                # Informations sur la source des données
                nom_amenageur=properties["nom_amenageur"],
                contact_amenageur=properties["contact_amenageur"],
                siren_amenageur=properties["siren_amenageur"],
                contact_operateur=properties["contact_operateur"],
                nom_operateur=properties["nom_operateur"],
                telephone_operateur=properties["telephone_operateur"],
                nom_enseigne=properties["nom_enseigne"],
                # Identifications Station
                nom_station=properties["nom_station"],
                implantation_station=properties["implantation_station"],
                adresse_station=properties["adresse_station"],
                code_insee_commune=properties["code_insee_commune"],
                nbre_pdc=properties["nbre_pdc"],
                puissance_nominale=properties["puissance_nominale"],
                # Types de prises
                prise_type_ef=string_as_bool(properties["prise_type_ef"]),
                prise_type_2=string_as_bool(properties["prise_type_2"]),
                prise_type_combo_ccs=string_as_bool(properties["prise_type_combo_ccs"]),
                prise_type_chademo=string_as_bool(properties["prise_type_chademo"]),
                prise_type_autre=string_as_bool(properties["prise_type_autre"]),
                cable_t2_attache=string_as_bool(properties["cable_t2_attache"]),
                # Mode de paiements
                gratuit=string_as_bool(properties["gratuit"]),
                paiement_acte=string_as_bool(properties["paiement_acte"]),
                paiement_cb=string_as_bool(properties["paiement_cb"]),
                reservation=string_as_bool(properties["reservation"]),
                paiement_autre=properties["paiement_autre"],
                tarification=properties["tarification"],
                condition_acces=properties["condition_acces"],
                # Horaires / Accessibilité
                horaires=properties["horaires"],
                date_mise_en_service=properties["date_mise_en_service"],
                # Position
                coordonnees=Point(*coordinates),
                latitude=coordinates[1],
                longitude=coordinates[0],
                code_postal=properties["code_postal"],
                commune=properties["commune"],
            )
            try:
                station.save()
            except Exception as e:
                typer.echo (f"Erreur lors de l'insertion de la station {station.nom_station}: {e}")
                typer.echo(f"id_station_latlng: {station.id_station}")
                continue
        typer.echo(f"{len(features)} stations de recharge ajoutées à la base de données.")
    except Exception as e:
        typer.echo(f"Erreur lors de l'importation des données : {e}")

if __name__ == "__main__":
    app()